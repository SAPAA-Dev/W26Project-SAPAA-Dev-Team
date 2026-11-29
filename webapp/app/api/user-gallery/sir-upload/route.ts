import { NextResponse } from "next/server";
import pLimit from "p-limit";
import { createClient, createServerSupabase } from "@/utils/supabase/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "@/lib/s3/client";
import { imageResponseHeaders } from "@/utils/media/imageResponseHeaders";
import { fetchAllByIds } from "@/lib/api/v1/server/db";
import { isPhotoIdCursor, PHOTO_CURSOR_HEADER, PHOTO_PAGE_SIZE, PHOTO_PRESIGN_CONCURRENCY } from "@/lib/galleryPaging";


const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type ReportVisibility = {
  user_id: string | null;
  answers?: Array<{ question_id: number; is_hidden: boolean | null }> | null;
};

function getReportVisibility(value: ReportVisibility | ReportVisibility[] | null): ReportVisibility | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.app_metadata?.authenticated !== true) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const cursor = new URL(request.url).searchParams.get("cursor");
    if (cursor !== null && !isPhotoIdCursor(cursor)) {
      return NextResponse.json({ error: "Invalid photo cursor" }, { status: 400 });
    }

    const isAdmin = user.app_metadata?.role === "admin";
    const admin = createServerSupabase();
    // Archived and deactivated reports keep their images for restore, but user galleries must hide them.
    // The route reads with the service role, so an Admin sees every report and a steward sees only
    // the reports that they submitted (issue #369).
    let query = admin
        .from("attachments")
        .select(`
          id,
          cursor_id:id::text,
          response_id,
          question_id,
          caption,
          identifier,
          date,
          storage_key,
          content_type,
          file_size_bytes,
          filename,
          site_id,
          form_responses!inner (archived_at, is_active, user_id, answers(question_id, is_hidden))
        `)
        .is("form_responses.archived_at", null)
        .eq("form_responses.is_active", true)
        .in("content_type", ALLOWED_IMAGE_TYPES)
        .order("id", { ascending: false });
    if (!isAdmin) query = query.eq("form_responses.user_id", user.id);
    if (cursor !== null) query = query.lt("id", cursor);
    const { data, error } = await query.range(0, PHOTO_PAGE_SIZE);
    if (error) throw new Error(error.message);
    const attachments = (data ?? []).slice(0, PHOTO_PAGE_SIZE);
    const last = (data?.length ?? 0) > PHOTO_PAGE_SIZE ? attachments.at(-1) : undefined;
    const siteIds = [
      ...new Set(attachments.map((attachment) => attachment.site_id).filter(Boolean)),
    ];

    const sites = await fetchAllByIds<{ id: number; namesite: string }>(siteIds, (ids, from, to) =>
      admin.from("sites_pa").select("id, namesite").in("id", ids).order("id").range(from, to)
    );
    const siteMap = new Map(sites.map((site) => [site.id, site.namesite]));
    
    const visibleAttachments = attachments.flatMap((attachment) => {
      const report = getReportVisibility(attachment.form_responses);
      const isHidden = report?.answers?.some(
        (answer) => answer.question_id === attachment.question_id && answer.is_hidden === true
      ) ?? false;
      const canReadHidden = isAdmin || report?.user_id === user.id;
      return isHidden && !canReadHidden ? [] : [{ attachment, isHidden }];
    });

    const sign = pLimit(PHOTO_PRESIGN_CONCURRENCY);
    const items = await Promise.all(
      visibleAttachments.map(({ attachment, isHidden }) => sign(async () => {
        let imageUrl: string | null = null;

        try {
          const command = new GetObjectCommand({
            Bucket: BUCKET,
            Key: attachment.storage_key,
            ...imageResponseHeaders(attachment.content_type),
          });

          imageUrl = await getSignedUrl(s3Client, command, {
            expiresIn: 3600,
          });

        } catch (s3Error) {
          console.error(
            `Failed to generate signed URL for ${attachment.storage_key}:`,
            s3Error
          );
        }

        return {
            id: attachment.id,
            response_id: attachment.response_id,
            question_id: attachment.question_id,
            caption: attachment.caption,
            identifier: attachment.identifier,
            date: attachment.date,
            content_type: attachment.content_type,
            file_size_bytes: attachment.file_size_bytes,
            filename: attachment.filename,
            site_id: attachment.site_id,
            site_name: siteMap.get(attachment.site_id) ?? null,
            ...(isHidden ? { is_hidden: true } : {}),
            imageUrl,
          };
      }))
    );
    const validItems = items.filter((item) => item.imageUrl);

    return NextResponse.json({
      items: validItems,
    }, { headers: last ? { [PHOTO_CURSOR_HEADER]: last.cursor_id } : undefined });
  } catch (err) {
    console.error("Gallery route error:", err);
    return NextResponse.json(
      { error: "Failed to load gallery" },
      { status: 500 }
    );
  }
}

