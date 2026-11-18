function localOrigin(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname)) return null;
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function createLocalTaskClient<Client>(
  actualUrl: unknown,
  cypressUrl: unknown,
  createClient: () => Client,
): Client {
  const actualOrigin = localOrigin(actualUrl);
  // Browser settings do not determine the database used by the Node client.
  if (!actualOrigin || actualOrigin !== localOrigin(cypressUrl)) {
    throw new Error('Cypress database tasks require matching local NEXT_PUBLIC_SUPABASE_URL and Cypress SUPABASE_URL.');
  }
  return createClient();
}
