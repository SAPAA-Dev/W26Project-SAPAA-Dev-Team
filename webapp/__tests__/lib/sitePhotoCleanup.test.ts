import { processSitePhotoCleanup } from '@/lib/sites/photoCleanup';
import type { createServerSupabase } from '@/utils/supabase/server';

describe('site photo cleanup (US 2.0.4)', () => {
  const remove = jest.fn();
  const rpc = jest.fn();
  const limit = jest.fn();
  const finish = jest.fn();
  const count = jest.fn();
  const finishPaths = jest.fn(() => ({ is: finish }));
  const update = jest.fn(() => ({ in: finishPaths }));
  const select = jest.fn((_columns: string, options?: unknown) => options
    ? { is: count }
    : { is: jest.fn(() => ({ order: jest.fn(() => ({ limit })) })) });
  const client = {
    from: jest.fn(() => ({ select, update })), rpc,
    storage: { from: jest.fn(() => ({ remove })) },
  } as unknown as ReturnType<typeof createServerSupabase>;

  beforeEach(() => {
    jest.clearAllMocks();
    limit.mockReset().mockResolvedValue({ data: [{ photo_path: '418/photo.jpg' }], error: null });
    rpc.mockReset().mockResolvedValue({ data: false, error: null });
    remove.mockReset().mockResolvedValue({ data: [], error: null });
    finish.mockReset().mockResolvedValue({ error: null });
    count.mockReset().mockResolvedValue({ count: 0, error: null });
  });

  it('removes queued photos from the condition bucket after checking links (2.0.4 AT3)', async () => {
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(rpc).toHaveBeenCalledWith('is_site_delete_photo_referenced', { p_photo_path: '418/photo.jpg' });
    expect(client.storage.from).toHaveBeenCalledWith('site-condition-photos');
    expect(remove).toHaveBeenCalledWith(['418/photo.jpg']);
    expect(update).toHaveBeenCalledWith({ completed_at: expect.any(String) });
    expect(limit).toHaveBeenCalledWith(100);
  });

  it('preserves a referenced photo and finishes its cleanup job (2.0.4 AT3)', async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 0 });
    expect(remove).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith({ completed_at: expect.any(String) });
    expect(finishPaths).toHaveBeenCalledWith('photo_path', ['418/photo.jpg']);
  });

  it('finishes retained and removed jobs together without deleting a shared photo (2.0.4 AT3)', async () => {
    limit.mockResolvedValue({ data: [{ photo_path: '418/shared.jpg' }, { photo_path: '418/orphan.jpg' }], error: null });
    rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: false, error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(remove).toHaveBeenCalledWith(['418/orphan.jpg']);
    expect(finishPaths).toHaveBeenCalledWith('photo_path', ['418/shared.jpg', '418/orphan.jpg']);
  });

  it('can retry a retained job when its completion write fails (2.0.4 AT4)', async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    finish.mockResolvedValueOnce({ error: { message: 'Save failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not save photo cleanup progress.');
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 0 });
    expect(remove).not.toHaveBeenCalled();
  });

  it.each([
    { data: null, error: null }, { data: false, error: { message: 'RPC failed' } },
  ])('does not remove a photo when its links cannot be checked (2.0.4 AT4)', async (response) => {
    rpc.mockResolvedValue(response);
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not check photo links.');
    expect(remove).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it('retains pending jobs after a storage failure and can retry them (2.0.4 AT4)', async () => {
    remove.mockResolvedValueOnce({ error: { message: 'Offline' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Photo cleanup is pending.');
    expect(update).not.toHaveBeenCalled();
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('can retry when the object is gone but progress was not saved (2.0.4 AT4)', async () => {
    finish.mockResolvedValueOnce({ error: { message: 'Save failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not save photo cleanup progress.');
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 1, pending: 0 });
  });

  it('does not access storage when there are no jobs (2.0.4 AT3)', async () => {
    limit.mockResolvedValue({ data: [], error: null });
    await expect(processSitePhotoCleanup(client)).resolves.toEqual({ removed: 0, pending: 0 });
    expect(remove).not.toHaveBeenCalled();
  });

  it('stops when the queue cannot be read (2.0.4 AT4)', async () => {
    limit.mockResolvedValue({ data: null, error: { message: 'Queue failed' } });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not load pending photo cleanup.');
    expect(remove).not.toHaveBeenCalled();
  });

  it('does not report completion when the pending count is unknown (2.0.4 AT4)', async () => {
    count.mockResolvedValue({ count: null, error: null });
    await expect(processSitePhotoCleanup(client)).rejects.toThrow('Could not check pending photo cleanup.');
  });
});
