import { processSitePhotoCleanup } from '@/lib/sites/photoCleanup';
import type { createServerSupabase } from '@/utils/supabase/server';

const photoJob = (photo_path: string) => ({ bucket: 'site-condition-photos', photo_path });

describe('site photo cleanup (US 2.0.4)', () => {
  const remove = jest.fn();
  const referenced = jest.fn();
  const gpxReferenced = jest.fn();
  const finish = jest.fn();
  const rpc = jest.fn((name: string, args: unknown) => {
    if (name === 'site_delete_photos_referenced') return referenced(args);
    if (name === 'site_delete_gpx_referenced') return gpxReferenced(args);
    return finish(args);
  });
  type Job = { bucket: string; photo_path: string };
  let queue: Job[] = [];
  // The worker loads each bucket on its own: select().eq('bucket', bucket).is().order().limit(size).
  const readQueue = async (bucket: string, size: number) =>
    ({ data: queue.filter((job) => job.bucket === bucket).slice(0, size), error: null as unknown });
  const limit = jest.fn(readQueue);
  const count = jest.fn();
  const select = jest.fn((_columns: string, options?: unknown) => options
    ? { is: count }
    : { eq: (_column: string, bucket: string) => ({
      is: () => ({ order: () => ({ limit: (size: number) => limit(bucket, size) }) }),
    }) });
  const storageFrom = jest.fn(() => ({ remove }));
  const client = {
    from: jest.fn(() => ({ select })), rpc,
    storage: { from: storageFrom },
  } as unknown as ReturnType<typeof createServerSupabase>;

  beforeEach(() => {
    jest.clearAllMocks();
    queue = [photoJob('418/photo.jpg')];
    limit.mockReset().mockImplementation(readQueue);
    referenced.mockReset().mockResolvedValue({ data: [], error: null });
    gpxReferenced.mockReset().mockResolvedValue({ data: [], error: null });
    remove.mockReset().mockResolvedValue({ data: [], error: null });
    finish.mockReset().mockResolvedValue({ data: null, error: null });
    count.mockReset().mockResolvedValue({ count: 0, error: null });
    storageFrom.mockImplementation(() => ({ remove }));
  });

  it('removes queued photos from the condition bucket after checking links (2.0.4 AT3)', async () => {
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(rpc).toHaveBeenCalledWith('site_delete_photos_referenced', { p_photo_paths: ['418/photo.jpg'] });
    expect(storageFrom).toHaveBeenCalledWith('site-condition-photos');
    expect(remove).toHaveBeenCalledWith(['418/photo.jpg']);
    expect(rpc).toHaveBeenCalledWith('complete_site_photo_cleanup', {
      p_bucket: 'site-condition-photos', p_photo_paths: ['418/photo.jpg'],
    });
    expect(limit).toHaveBeenCalledWith('site-condition-photos', 100);
  });

  it('preserves a referenced photo and finishes its cleanup job (2.0.4 AT3)', async () => {
    referenced.mockResolvedValue({ data: ['418/photo.jpg'], error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 0 });
    expect(remove).not.toHaveBeenCalled();
    expect(finish).toHaveBeenCalledWith({ p_bucket: 'site-condition-photos', p_photo_paths: ['418/photo.jpg'] });
  });

  it('finishes retained and removed jobs together without deleting a shared photo (2.0.4 AT3)', async () => {
    queue = [photoJob('418/shared.jpg'), photoJob('418/orphan.jpg')];
    referenced.mockResolvedValue({ data: ['418/shared.jpg'], error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(remove).toHaveBeenCalledWith(['418/orphan.jpg']);
    expect(finish).toHaveBeenCalledWith({
      p_bucket: 'site-condition-photos', p_photo_paths: ['418/shared.jpg', '418/orphan.jpg'],
    });
  });

  it('can retry a retained job when its completion write fails (2.0.4 AT4)', async () => {
    referenced.mockResolvedValue({ data: ['418/photo.jpg'], error: null });
    finish.mockResolvedValueOnce({ data: null, error: { message: 'Save failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not save photo cleanup progress.');
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 0 });
    expect(remove).not.toHaveBeenCalled();
  });

  it.each([
    { data: null, error: null }, { data: [], error: { message: 'RPC failed' } }, { data: [1], error: null },
  ])('does not remove a photo when its links cannot be checked (2.0.4 AT4)', async (response) => {
    referenced.mockResolvedValue(response);
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not check photo links.');
    expect(remove).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });

  it('retains pending jobs after a storage failure and can retry them (2.0.4 AT4)', async () => {
    remove.mockResolvedValueOnce({ error: { message: 'Offline' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Photo cleanup is pending.');
    expect(finish).not.toHaveBeenCalled();
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('can retry when the object is gone but progress was not saved (2.0.4 AT4)', async () => {
    finish.mockResolvedValueOnce({ data: null, error: { message: 'Save failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not save photo cleanup progress.');
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
  });

  it('does not access storage when there are no jobs (2.0.4 AT3)', async () => {
    queue = [];
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 0 });
    expect(remove).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('stops when the queue cannot be read (2.0.4 AT4)', async () => {
    limit.mockResolvedValue({ data: [], error: { message: 'Queue failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not load pending photo cleanup.');
    expect(remove).not.toHaveBeenCalled();
  });

  it('(#622) checks and finishes a full batch of 100 jobs with one call each', async () => {
    const paths = Array.from({ length: 100 }, (_, index) => `418/photo-${index}.jpg`);
    queue = paths.map(photoJob);
    referenced.mockResolvedValue({ data: ['418/photo-7.jpg', '418/photo-7.jpg'], error: null });
    count.mockResolvedValue({ count: 20, error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 99, pending: 20 });
    expect(referenced).toHaveBeenCalledTimes(1);
    expect(referenced).toHaveBeenCalledWith({ p_photo_paths: paths });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(paths.filter((path) => path !== '418/photo-7.jpg'));
    expect(finish).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledWith({ p_bucket: 'site-condition-photos', p_photo_paths: paths });
  });

  it('(#630) removes a deleted site\'s GPX files from the GPX bucket after one link check', async () => {
    queue = [photoJob('418/photo.jpg'), { bucket: 'gpx-tracks', photo_path: 'user/upload/track.gpx' }];
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 2, pending: 0 });
    expect(referenced).toHaveBeenCalledWith({ p_photo_paths: ['418/photo.jpg'] });
    expect(gpxReferenced).toHaveBeenCalledWith({ p_photo_paths: ['user/upload/track.gpx'] });
    expect(storageFrom).toHaveBeenCalledWith('gpx-tracks');
    expect(remove).toHaveBeenCalledWith(['user/upload/track.gpx']);
    expect(finish).toHaveBeenCalledWith({ p_bucket: 'gpx-tracks', p_photo_paths: ['user/upload/track.gpx'] });
  });

  it('(#630) keeps a GPX file that a track row still uses and finishes its job', async () => {
    queue = [
      { bucket: 'gpx-tracks', photo_path: 'user/upload/kept.gpx' },
      { bucket: 'gpx-tracks', photo_path: 'user/upload/orphan.gpx' },
    ];
    gpxReferenced.mockResolvedValue({ data: ['user/upload/kept.gpx'], error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(['user/upload/orphan.gpx']);
    expect(finish).toHaveBeenCalledWith({
      p_bucket: 'gpx-tracks', p_photo_paths: ['user/upload/kept.gpx', 'user/upload/orphan.gpx'],
    });
  });

  it('(#630) does not remove a GPX file when its links cannot be checked', async () => {
    queue = [{ bucket: 'gpx-tracks', photo_path: 'user/upload/track.gpx' }];
    gpxReferenced.mockResolvedValue({ data: null, error: { message: 'RPC failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not check photo links.');
    expect(remove).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });

  it('(#630) keeps GPX jobs pending when the GPX bucket refuses the removal', async () => {
    queue = [{ bucket: 'gpx-tracks', photo_path: 'user/upload/track.gpx' }];
    remove.mockResolvedValueOnce({ error: { message: 'Offline' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Photo cleanup is pending.');
    expect(referenced).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });

  const gpxJob = { bucket: 'gpx-tracks', photo_path: 'user/upload/track.gpx' };
  it.each([
    { order: 'GPX first', jobs: [gpxJob, photoJob('418/photo.jpg')], failing: 'gpx-tracks', saved: 'site-condition-photos' },
    { order: 'photos first', jobs: [photoJob('418/photo.jpg'), gpxJob], failing: 'gpx-tracks', saved: 'site-condition-photos' },
    { order: 'GPX first', jobs: [gpxJob, photoJob('418/photo.jpg')], failing: 'site-condition-photos', saved: 'gpx-tracks' },
    { order: 'photos first', jobs: [photoJob('418/photo.jpg'), gpxJob], failing: 'site-condition-photos', saved: 'gpx-tracks' },
  ])('(#630) saves the $saved jobs when $failing refuses the removal, $order', async ({ jobs, failing, saved }) => {
    queue = jobs;
    storageFrom.mockImplementation(((bucket: string) => ({
      remove: bucket === failing ? jest.fn().mockResolvedValue({ error: { message: 'Offline' } }) : remove,
    })) as never);
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Photo cleanup is pending.');
    expect(finish).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledWith(expect.objectContaining({ p_bucket: saved }));
  });

  it('(#630) loads each bucket on its own, so 100 failing GPX jobs do not hold back a photo job', async () => {
    queue = [
      ...Array.from({ length: 100 }, (_, index) => ({ bucket: 'gpx-tracks', photo_path: `user/upload/${index}.gpx` })),
      photoJob('418/photo.jpg'),
    ];
    storageFrom.mockImplementation(((bucket: string) => ({
      remove: bucket === 'gpx-tracks' ? jest.fn().mockResolvedValue({ error: { message: 'Offline' } }) : remove,
    })) as never);
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Photo cleanup is pending.');
    expect(limit).toHaveBeenCalledWith('site-condition-photos', 100);
    expect(limit).toHaveBeenCalledWith('gpx-tracks', 100);
    expect(remove).toHaveBeenCalledWith(['418/photo.jpg']);
    expect(finish).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledWith({ p_bucket: 'site-condition-photos', p_photo_paths: ['418/photo.jpg'] });
  });

  it('(#630) leaves a job of an unknown bucket pending and never removes it', async () => {
    queue = [{ bucket: 'old-bucket', photo_path: '418/unknown.jpg' }];
    count.mockResolvedValue({ count: 1, error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 1 });
    expect(limit).not.toHaveBeenCalledWith('old-bucket', expect.anything());
    expect(storageFrom).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });

  it('does not report completion when the pending count is unknown (2.0.4 AT4)', async () => {
    count.mockResolvedValue({ count: null, error: null });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not check pending photo cleanup.');
  });
});
