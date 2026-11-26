import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "@/lib/s3/client";
import { imageResponseHeaders } from "@/utils/media/imageResponseHeaders";

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.app_metadata?.authenticated !== true) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isAdmin = user.app_metadata?.role === "admin";

    let uploadsQuery = supabase
      .from("homepage_image_uploads")
      .select("id, site_id, user_id, date, photographer, identifier, caption, storage_key, filename, content_type, file_size_bytes");

    // The gallery is personal: an Admin sees every upload, a steward only their own (issue #369).
    if (!isAdmin) {
      uploadsQuery = uploadsQuery.eq("user_id", user.id);
    }

    const { data: uploads, error } = await uploadsQuery.order("date", { ascending: false });

    if (error) { console.error(error); return NextResponse.json({ error: "Failed to load images" }, { status: 500 }); }

    const siteIds = [...new Set((uploads ?? []).map((u) => u.site_id).filter(Boolean))];
    const { data: sites } = await supabase
      .from("sites_pa")
      .select("id, namesite")
      .in("id", siteIds);
    const siteMap = new Map((sites ?? []).map((s) => [s.id, s.namesite]));

    const items = await Promise.all(
      (uploads ?? []).map(async (upload) => {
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
          imageUrl,
        };
      })
    );

    return NextResponse.json({ items: items.filter((i) => i.imageUrl) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to load images" }, { status: 500 });
  }
}