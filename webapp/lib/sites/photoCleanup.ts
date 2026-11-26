import 'server-only';
import type { createServerSupabase } from '@/utils/supabase/server';

type AdminClient = ReturnType<typeof createServerSupabase>;

export async function processSitePhotoCleanup(supabase: AdminClient) {
  const { data: jobs, error: loadError } = await supabase
    .from('site_photo_cleanup')
    .select('photo_path')
    .is('completed_at', null)
    .order('created_at')
    .limit(100);
  if (loadError) throw new Error('Could not load pending photo cleanup.');

  const paths: string[] = [];
  const completedPaths: string[] = [];
  for (const job of jobs ?? []) {
    const { data: referenced, error } = await supabase.rpc('is_site_delete_photo_referenced', {
      p_photo_path: job.photo_path,
    });
    // An unknown response must never authorize storage deletion.
    if (error || typeof referenced !== 'boolean') throw new Error('Could not check photo links.');
    if (!referenced) paths.push(job.photo_path);
    completedPaths.push(job.photo_path);
  }

  if (paths.length > 0) {
    const { error: removeError } = await supabase.storage.from('site-condition-photos').remove(paths);
    if (removeError) throw new Error('Photo cleanup is pending. Try again.');
  }

  if (completedPaths.length > 0) {
    // Retaining a referenced photo is also a completed job, so it does not block later batches.
    // Removing an already absent object is safe if storage succeeded but this write failed.
    const { error: saveError } = await supabase.from('site_photo_cleanup')
      .update({ completed_at: new Date().toISOString() })
      .in('photo_path', completedPaths)
      .is('completed_at', null);
    if (saveError) throw new Error('Could not save photo cleanup progress. Try again.');
  }

  const { count, error: countError } = await supabase.from('site_photo_cleanup')
    .select('photo_path', { count: 'exact', head: true }).is('completed_at', null);
  if (countError || count === null) throw new Error('Could not check pending photo cleanup.');
  return { removed: paths.length, pending: count };
}
