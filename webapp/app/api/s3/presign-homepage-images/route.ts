import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { generateFilename } from "@/utils/media/generateFilename";
import { PHOTO_UPLOAD_TYPES } from "@/utils/media/photoUploadTypes";
import { s3Client } from "@/lib/s3/client";
import { isAllowedStorageKey } from "@/utils/media/storageKeys";


const BUCKET = process.env.AWS_S3_BUCKET_NAME!;

const MAX_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.app_metadata?.authenticated !== true) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid file data" }, { status: 400 });
    }
    const {
      contentType,
      fileSize,
      checksumCRC32,
      siteId,
      siteName,
      date,
      photographer,
      identifier,
    } = body;

    if (!contentType) {
      return NextResponse.json({ error: "Invalid file data" }, { status: 400 });
    }
    if (!siteId) {
      return NextResponse.json({ error: "Missing siteId" }, { status: 400 });
    }
    if (!Number.isSafeInteger(siteId) || siteId <= 0) {
      return NextResponse.json({ error: "Invalid siteId" }, { status: 400 });
    }
    if (![siteName, date, photographer, identifier].every(
      (value) => typeof value === "string" && value.trim().length > 0
    )) {
      return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
    }
    if (!PHOTO_UPLOAD_TYPES.includes(contentType)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }
    if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
      return NextResponse.json({ error: "Invalid file data" }, { status: 400 });
    }
    if (fileSize > MAX_SIZE) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }
    if (checksumCRC32 !== undefined && (typeof checksumCRC32 !== 'string' || !/^[A-Za-z0-9+/]{5}[AQgw]==$/.test(checksumCRC32))) {
      return NextResponse.json({ error: 'Invalid photo checksum' }, { status: 400 });
    }

    const extension =
      contentType === "image/jpeg" ? "jpg" :
      contentType === "image/png" ? "png" :
      "webp";

    const generatedName = generateFilename({
      siteName,
      date,
      photographer,
      identifier,
      extension,
    });

    const key = `homepage-image-uploads/${siteId}/${user.id}/${generatedName}`;

    if (!isAllowedStorageKey(key, "homepage-image-uploads", siteId, user.id)) {
      return NextResponse.json({ error: "Invalid image metadata" }, { status: 400 });
    }

    // S3 checks the signed length. The presigner leaves Content-Type unsigned,
    // so browser GET URLs must also override the stored response type.
    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
      ContentLength: fileSize,
      ChecksumCRC32: checksumCRC32,
    });
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 180 });

    return NextResponse.json({ uploadUrl, key });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to generate upload URL" }, { status: 500 });
  }
}
