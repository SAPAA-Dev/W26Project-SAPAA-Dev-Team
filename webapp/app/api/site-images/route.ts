import { NextResponse } from "next/server";
import { createClient, createServerSupabase } from "@/utils/supabase/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "@/lib/s3/client";
import { imageResponseHeaders } from "@/utils/media/imageResponseHeaders";
import { deleteObjectsByKeys } from "@/utils/media/s3Delete";
import { isAllowedStorageKey } from "@/utils/media/storageKeys";

import { HttpError } from "@/lib/api/v1/server/auth";
import { ApprovalRequiredError } from "@/utils/auth-checks";
import { requireReportWriter } from "@/utils/supabase/reports";

const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

const IMAGE_TABLES = ["attachments", "homepage_image_uploads"] as const;
type ImageTable = (typeof IMAGE_TABLES)[number];

type ReportVisibility = {
  user_id: string | null;
  is_active: boolean;
  answers?: Array<{ question_id: number; is_hidden: boolean | null }> | null;
};

function getReportVisibility(value: ReportVisibility | ReportVisibility[] | null): ReportVisibility | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.app_metadata?.authenticated !== true) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const siteId = searchParams.get("siteid");
    const responseId = searchParams.get("responseid");

    // At least one filter is required
    if (!siteId && !responseId) {
      return NextResponse.json(
        { error: "Provide at least one of: siteid, responseid" },
        { status: 400 }
      );
    }

    // Archived reports keep their images for restore, but normal image lists must hide them.
    const admin = createServerSupabase();
    let query = admin
      .from("attachments")
      .select(
        "id, response_id, question_id, storage_key, filename, content_type, file_size_bytes, caption, identifier, site_id, form_responses!inner(archived_at, is_active, user_id, answers(question_id, is_hidden))"
      )
      .is("form_responses.archived_at", null);

    if (siteId)     query = query.eq("site_id", Number(siteId));
    if (responseId) query = query.eq("response_id", Number(responseId));

    const { data: attachments, error: dbError } = await query;

    if (dbError) {
      throw new Error(dbError.message || "Failed to fetch attachments");
    }

    if (!attachments || attachments.length === 0) {
      return NextResponse.json({ items: [] });
    }

    // Generate a presigned GET URL for each attachment (1 hour expiry)
    // A row whose key is outside the image folders is never signed.
    const visibleAttachments = attachments.filter((row) => {
      const report = getReportVisibility(row.form_responses);
      const isDeactivated = report?.is_active === false;
      const isHidden = report?.answers?.some(
        (answer) => answer.question_id === row.question_id && answer.is_hidden === true
      ) ?? false;
      const isAdminOrOwner = user.app_metadata?.role === "admin" || report?.user_id === user.id;
      return isAdminOrOwner || (!isDeactivated && !isHidden);
    });

    const items = await Promise.all(
      visibleAttachments.filter((row) => isAllowedStorageKey(row.storage_key)).map(async (row) => {
        const report = getReportVisibility(row.form_responses);
        const isHidden = report?.answers?.some(
          (answer) => answer.question_id === row.question_id && answer.is_hidden === true
        ) ?? false;
        const command = new GetObjectCommand({
          Bucket: BUCKET,
          Key: row.storage_key,
          ...imageResponseHeaders(row.content_type),
        });
        const imageUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

        return {
          id:              row.id,
          response_id:     row.response_id,
          question_id:     row.question_id,
          storage_key:     row.storage_key,
          filename:        row.filename,
          content_type:    row.content_type,
          file_size_bytes: row.file_size_bytes,
          caption:         row.caption,
          identifier:      row.identifier,
          site_id:         row.site_id,
          ...(isHidden ? { is_hidden: true } : {}),
          imageUrl,
        };
      })
    );

    return NextResponse.json({ items });
  } catch (err) {
    console.error("site-images error:", err);
    return NextResponse.json(
      { error: "Failed to fetch site images" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.app_metadata?.role !== "admin" || user.app_metadata?.authenticated !== true) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const imageId = Number(searchParams.get("id"));
    const kind = searchParams.get("kind") ?? "attachments";

    if (!(IMAGE_TABLES as readonly string[]).includes(kind)) {
      return NextResponse.json(
        { error: "Provide a valid image kind" },
        { status: 400 }
      );
    }
    const table: ImageTable = kind as ImageTable;

    if (!searchParams.get("id") || Number.isNaN(imageId)) {
      return NextResponse.json(
        { error: "Provide a numeric attachment id" },
        { status: 400 }
      );
    }

    const { data: imageRow, error: readError } = await supabase
      .from(table)
      .select("id, storage_key")
      .eq("id", imageId)
      .single();

    if (readError || !imageRow) {
      return NextResponse.json(
        { error: table === "attachments" ? "Attachment not found" : "Homepage image not found" },
        { status: 404 }
      );
    }

    // deleteObjectsByKeys refuses keys outside the image folders. Check first, so the row is
    // not deleted while its S3 object stays behind.
    if (!isAllowedStorageKey(imageRow.storage_key)) {
      return NextResponse.json(
        { error: "This image is stored outside the image folders and cannot be deleted here" },
        { status: 422 }
      );
    }

    const { data: deletedRows, error: deleteError } = await supabase
      .from(table)
      .delete()
      .eq("id", imageId)
      .select("id");

    if (deleteError) {
      throw new Error(deleteError.message || "Failed to delete image");
    }

    if (!deletedRows || deletedRows.length === 0) {
      throw new Error("Image row was not deleted");
    }

    let storageCleanupComplete = true;

    try {
      await deleteObjectsByKeys([imageRow.storage_key]);
    } catch (storageError) {
      // The row is already gone, so a retry would get 404. Report the cleanup problem separately.
      storageCleanupComplete = false;
      console.error("Image S3 cleanup failed after database deletion.", {
        table,
        imageId,
        storageKey: imageRow.storage_key,
        error: storageError,
      });
    }

    return NextResponse.json({ deleted: true, storageCleanupComplete });
  } catch (err) {
    console.error("site-images delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete site image" },
      { status: 500 }
    );
  }
}


export async function PATCH(request: Request) {
  try {
    const client = await createClient();
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.app_metadata?.authenticated !== true) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const isAdmin = user.app_metadata?.role === 'admin';
    const { searchParams } = new URL(request.url);
    const imageId = Number(searchParams.get('id'));
    const kind = searchParams.get('kind');
    if (!Number.isSafeInteger(imageId) || imageId < 1 || !IMAGE_TABLES.includes(kind as ImageTable)) {
      return NextResponse.json({ error: 'Provide a valid image id and kind.' }, { status: 400 });
    }
    const body = await request.json().catch(() => null);
    const limits = { caption: 10000, identifier: 200, photographer: 200, date: 10 } as const;
    if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length || Object.keys(body).some((field) => !Object.hasOwn(limits, field))) {
      return NextResponse.json({ error: 'Provide photo fields only.' }, { status: 400 });
    }
    const fields: Record<string, string | null> = {};
    for (const field of Object.keys(limits) as (keyof typeof limits)[]) {
      if (!(field in body)) continue;
      if (body[field] !== null && (typeof body[field] !== 'string' || body[field].length > limits[field])) {
        return NextResponse.json({ error: `Invalid ${field}.` }, { status: 400 });
      }
      fields[field] = body[field]?.trim() || null;
    }
    if (fields.date && (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date) || Number.isNaN(Date.parse(fields.date)) || new Date(fields.date).toISOString().slice(0, 10) !== fields.date)) {
      return NextResponse.json({ error: 'Enter a valid date.' }, { status: 400 });
    }
    const admin = createServerSupabase();
    const table = kind as ImageTable;
    const { data: photo, error: readError } = await admin.from(table).select(table === 'attachments' ? 'id, response_id' : 'id, user_id').eq('id', imageId).maybeSingle();
    if (readError) throw readError;
    if (!photo) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
    if (table === 'attachments') {
      const responseId = 'response_id' in photo ? photo.response_id : null;
      if (typeof responseId !== 'number' || !Number.isSafeInteger(responseId) || responseId < 1) {
        return isAdmin
          ? NextResponse.json({ error: 'Report not found.' }, { status: 404 })
          : NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      try {
        await requireReportWriter(responseId);
      } catch (error) {
        if (error instanceof HttpError && error.status === 404) {
          return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
        }
        if (error instanceof ApprovalRequiredError || (error instanceof HttpError && error.status === 403)) {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        throw error;
      }
    } else if (!isAdmin && (!('user_id' in photo) || photo.user_id !== user.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { data: updated, error } = await admin.from(table).update(fields).eq('id', imageId).select('id').single();
    if (error || !updated) throw error || new Error('Photo not saved');
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error('site-images metadata error:', error);
    return NextResponse.json({ error: 'Photo details were not saved. Try again.' }, { status: 500 });
  }
}
