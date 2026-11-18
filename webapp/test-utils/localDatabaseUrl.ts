type ConnectionEnvironment = Record<string, string | undefined>;

// libpq reads a '?' after '#' as the start of connection options. The URL parser treats it as
// part of the fragment. Reject both delimiters before passing the parsed URL to psql.
export function localDatabaseUrl(
  url: string | undefined,
  environment: ConnectionEnvironment = process.env,
): string {
  const target = url ? new URL(url) : null;
  if (
    !target || !['postgres:', 'postgresql:'].includes(target.protocol)
    || !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)
    || /[?#]/.test(target.href) || environment.PGHOSTADDR || environment.PGSERVICE
  ) {
    throw new Error('A local SUPABASE_LOCAL_DB_URL is required');
  }
  return target.href;
}
