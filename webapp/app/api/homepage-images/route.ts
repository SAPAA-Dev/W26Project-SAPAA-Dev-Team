import { NextResponse } from "next/server";
import pLimit from "p-limit";
import { createClient } from "@/utils/supabase/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "@/lib/s3/client";
import { imageResponseHeaders } from "@/utils/media/imageResponseHeaders";
import { fetchAllByIds } from "@/lib/api/v1/server/db";
import { isIsoDate } from "@/lib/dates";
import { isPhotoIdCursor, PHOTO_CURSOR_HEADER, PHOTO_PAGE_SIZE, PHOTO_PRESIGN_CONCURRENCY } from "@/lib/galleryPaging";

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.app_metadata?.role !== "admin" || user.app_metadata?.authenticated !== true) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const params = new URL(request.url).searchParams;
    if (params.get("count") === "1") {
      const { count, error } = await supabase
        .from("homepage_image_uploads")
        .select("id", { count: "exact", head: true });
      if (error || count === null) throw new Error("Homepage image count unavailable");
      return NextResponse.json({ count });
    }

    const cursor = params.get("cursor");
    let after: string | null = null;
    if (cursor !== null) {
      const [date, id, extra] = cursor.split(":");
      if (!isPhotoIdCursor(id) || extra !== undefined || (date !== "undated" && !isIsoDate(date))) {
        return NextResponse.json({ error: "Invalid photo cursor" }, { status: 400 });
      }
      after = date === "undated"
        ? `and(date.is.null,id.lt.${id}),date.not.is.null`
        : `date.lt.${date},and(date.eq.${date},id.lt.${id})`;
    }

    let query = supabase
      .from("homepage_image_uploads")
      .select("id, cursor_id:id::text, site_id, user_id, date, photographer, identifier, caption, storage_key, filename, content_type, file_size_bytes")
      .order("date", { ascending: false, nullsFirst: true })
      .order("id", { ascending: false });
    if (after !== null) query = query.or(after);
    const { data, error } = await query.range(0, PHOTO_PAGE_SIZE);
    if (error) throw new Error(error.message);
    const uploads = (data ?? []).slice(0, PHOTO_PAGE_SIZE);
    const last = (data?.length ?? 0) > PHOTO_PAGE_SIZE ? uploads.at(-1) : undefined;

    const siteIds = [...new Set(uploads.map((upload) => upload.site_id).filter(Boolean))];
    const sites = await fetchAllByIds<{ id: number; namesite: string }>(siteIds, (ids, from, to) =>
      supabase.from("sites_pa").select("id, namesite").in("id", ids).order("id").range(from, to)
    ).catch(() => []);
    const siteMap = new Map(sites.map((site) => [site.id, site.namesite]));

    const sign = pLimit(PHOTO_PRESIGN_CONCURRENCY);
    const items = await Promise.all(
      uploads.map((upload) => sign(async () => {
        let imageUrl: string | null = null;
        try {
          const command = new GetObjectCommand({ Bucket: BUCKET, Key: upload.storage_key, ...imageResponseHeaders(upload.content_type) });
          imageUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
        } catch (err) {
          console.error("Signed URL error:", err);
        }
        return {
          id: upload.id,
          site_id: upload.site_id,
          site_name: siteMap.get(upload.site_id) ?? null,
          date: upload.date,
          photographer: upload.photographer,
          caption: upload.caption,
          identifier: upload.identifier,
          filename: upload.filename,
          file_size_bytes: upload.file_size_bytes,
          storage_key: upload.storage_key,
          imageUrl,
        };
      }))
    );

    const headers = last ? { [PHOTO_CURSOR_HEADER]: `${last.date ?? "undated"}:${last.cursor_id}` } : undefined;
    return NextResponse.json({ items: items.filter((i) => i.imageUrl) }, { headers });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to load images" }, { status: 500 });
  }
}
