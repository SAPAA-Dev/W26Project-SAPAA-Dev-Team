import { api, ApiError } from '@/lib/api/v1/client';

afterEach(() => jest.restoreAllMocks());

it('(9.0.6 AT1) reads preview bytes without browser caching and passes the abort signal', async () => {
  const file = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
  const controller = new AbortController();
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(file, { headers: { 'Content-Type': 'application/pdf' } }));
  const preview = await api.previewCertificate(3, controller.signal);
  expect(preview.type).toBe('application/pdf');
  expect(fetch).toHaveBeenCalledWith('/api/v1/me/certificates/3/file?preview=1', { cache: 'no-store', signal: controller.signal });
});

it('(9.0.6 AT1) reports an expired session or denied access without treating it as a PDF', async () => {
  const redirected = new Response('Sign in', { headers: { 'Content-Type': 'text/html' } });
  Object.defineProperty(redirected, 'redirected', { value: true });
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(redirected)
    .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'You cannot read this certificate.' }), { status: 403, headers: { 'Content-Type': 'application/json' } }));
  await expect(api.previewCertificate(3)).rejects.toMatchObject({ status: 401 });
  await expect(api.previewCertificate(3)).rejects.toMatchObject({ status: 403, message: 'You cannot read this certificate.' });
});

it('(9.0.6 AT1) refuses HTML and reports a failed preview read', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('HTML', { headers: { 'Content-Type': 'text/html' } }))
    .mockResolvedValueOnce(new Response('Offline', { status: 502 }));
  await expect(api.previewCertificate(3)).rejects.toBeInstanceOf(ApiError);
  await expect(api.previewCertificate(3)).rejects.toMatchObject({ status: 502 });
});

it('(9.0.6 AT1 deletion) sends an explicit confirmation with the selected certificate id', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ id: 3 }), { headers: { 'Content-Type': 'application/json' } }));
  expect(await api.deleteCertificate(3)).toEqual({ id: 3 });
  expect(fetch).toHaveBeenCalledWith('/api/v1/me/certificates/3', expect.objectContaining({ method: 'DELETE', body: JSON.stringify({ confirmed: true }) }));
});

it('(9.0.7 AT1) reads the review list without caching and sends only the decision and notes', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('[]', { headers: { 'Content-Type': 'application/json' } }));
  await api.certificateReviews();
  expect(fetch).toHaveBeenLastCalledWith('/api/v1/org/certificates', expect.objectContaining({ cache: 'no-store' }));
  await api.reviewCertificate(3, { status: 'rejected', notes: 'Wrong level.' });
  expect(fetch).toHaveBeenLastCalledWith('/api/v1/org/certificates/3/review', expect.objectContaining({ method: 'POST', body: JSON.stringify({ status: 'rejected', notes: 'Wrong level.' }) }));
});
