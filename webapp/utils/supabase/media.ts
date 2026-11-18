'use server';

import { createServerSupabase } from './server';
import { requireApprovedCaller } from '../auth-checks';
import { isAllowedStorageKey } from '../media/storageKeys';
import { requireReportWriter } from './reports';
import { REPORT_WRITE_DENIED } from './queryErrors';

export async function insertInspectionAttachments(rows: Array<{
  response_id: number | null;
  question_id: number;
  site_id?: number | null;
  storage_key: string; 
  filename?: string | null;
  content_type?: string | null;
  file_size_bytes?: number | null;
  caption?: string | null;
  description?: string | null;
  photographer?: string | null;
  identifier?: string | null;
  date?: string | null;
  
}>) {
  const siteIds = new Map<number, number>();
  for (const responseId of new Set(rows.map((row) => row.response_id))) {
    if (responseId === null) throw new Error(REPORT_WRITE_DENIED);
    siteIds.set(responseId, (await requireReportWriter(responseId)).siteId);
  }
  // Each photo must sit in its own report's folder, the one the presign route made.
  for (const row of rows) {
    const siteId = siteIds.get(row.response_id!);
    const keyMatches = isAllowedStorageKey(row.storage_key, 'inspections', siteId!, row.response_id!, row.question_id);
    if (!keyMatches || (row.site_id != null && row.site_id !== siteId)) {
      throw new Error('The photo storage key is not valid.');
    }
  }
  const supabase = createServerSupabase();  

  const { data, error } = await supabase
    .from('attachments')
    .insert(rows);

  if (error) {
    throw new Error(error.message || 'Failed to insert attachments');
  }

  return data;
}

export async function insertHomepageImageUpload(rows: Array<{
  storage_key: string; 
  filename?: string | null;
  content_type?: string | null;
  file_size_bytes?: number | null;
  site_id: number;
  date: Date;
  photographer: string | null;
  identifier: string | null;
  caption: string | null;
  created_at: string | null;
}>) {
  // The uploader is the signed-in user, never an id the browser sends.
  const caller = await requireApprovedCaller('Only approved users can upload images.');
  if (!rows.every((row) => isAllowedStorageKey(row.storage_key, 'homepage-image-uploads', row.site_id, caller.userId))) {
    throw new Error('The photo storage key is not valid.');
  }
  const supabase = createServerSupabase();  

  const { data, error } = await supabase
    .from('homepage_image_uploads')
    .insert(rows.map((row) => ({ ...row, user_id: caller.userId })));

  if (error) {
    throw new Error(error.message || 'Failed to insert homepage attachments');
  }

  return data;
}

// Updates caption and identifier for an existing attachments row
export async function updateAttachmentMetadata(
  attachmentId: number,
  fields: { caption?: string | null; identifier?: string | null }
) {
  // Check the caller before the service-role read below.
  await requireApprovedCaller(REPORT_WRITE_DENIED);
  const supabase = createServerSupabase();

  // Only the owner of the attachment's report, or an admin, may change it.
  const { data: attachment, error: readError } = await supabase
    .from('attachments')
    .select('response_id')
    .eq('id', attachmentId)
    .maybeSingle();

  if (readError) throw new Error(readError.message || 'Failed to read attachment');
  if (!attachment?.response_id) throw new Error(REPORT_WRITE_DENIED);
  await requireReportWriter(attachment.response_id);

  const { error } = await supabase
    .from('attachments')
    .update({ caption: fields.caption, identifier: fields.identifier })
    .eq('id', attachmentId);

  if (error) throw new Error(error.message || 'Failed to update attachment metadata');
}
