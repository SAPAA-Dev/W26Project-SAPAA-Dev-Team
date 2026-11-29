import 'server-only';
import type { createServerSupabase } from '@/utils/supabase/server';

type AdminClient = ReturnType<typeof createServerSupabase>;

// Each cleanup bucket and the function that returns the given paths that a row still uses.
// #630: a site delete also queues its GPX files. Jobs of any other bucket stay pending.
// A GPX row of another site can use the same path, so GPX files are checked too.
const BUCKETS = {
  'site-condition-photos': 'site_delete_photos_referenced',
  'gpx-tracks': 'site_delete_gpx_referenced',
} as const;

export async function processSitePhotoCleanup(supabase: AdminClient) {
  // A failed bucket must not keep the jobs of another bucket pending, so each bucket loads and
  // saves its own batch, and the first error is reported after all buckets ran.
  let removed = 0;
  let firstError: unknown = null;
  for (const [bucket, referenceCheck] of Object.entries(BUCKETS)) {
    try {
      removed += await cleanBucket(supabase, bucket, referenceCheck);
    } catch (error) {
      firstError ??= error;
    }
  }
  if (firstError) throw firstError;

  const { count, error: countError } = await supabase.from('site_photo_cleanup')
    .select('photo_path', { count: 'exact', head: true }).is('completed_at', null);
  if (countError || count === null) throw new Error('Could not check pending photo cleanup.');
  return { removed, pending: count };
}

async function cleanBucket(supabase: AdminClient, bucket: string, referenceCheck: string) {
  const { data: jobs, error: loadError } = await supabase
    .from('site_photo_cleanup')
    .select('photo_path')
    .eq('bucket', bucket)
    .is('completed_at', null)
    .order('created_at')
    .limit(100);
  if (loadError) throw new Error('Could not load pending photo cleanup.');
  const paths = ((jobs ?? []) as { photo_path: string }[]).map((job) => job.photo_path);
  if (paths.length === 0) return 0;

  // #622: check the links of the whole batch in one call, with the paths in the request body.
  const { data, error } = await supabase.rpc(referenceCheck, { p_photo_paths: paths });
  // An unknown response must never authorize storage deletion.
  if (error || !Array.isArray(data) || data.some((path) => typeof path !== 'string')) {
    throw new Error('Could not check photo links.');
  }
  const referenced = new Set(data as string[]);
  const unreferenced = paths.filter((path) => !referenced.has(path));

  if (unreferenced.length > 0) {
    const { error: removeError } = await supabase.storage.from(bucket).remove(unreferenced);
    if (removeError) throw new Error('Photo cleanup is pending. Try again.');
  }

  // Retaining a referenced file is also a completed job, so it does not block later batches.
  // Removing an already absent object is safe if storage succeeded but this write failed.
  // #622: the paths go in the request body. 100 paths in a URL filter exceed the gateway limit.
  const { error: saveError } = await supabase.rpc('complete_site_photo_cleanup', {
    p_bucket: bucket, p_photo_paths: paths,
  });
  if (saveError) throw new Error('Could not save photo cleanup progress. Try again.');
  return unreferenced.length;
}
