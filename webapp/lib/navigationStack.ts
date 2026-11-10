const STORAGE_KEY = 'navStack';

function readPaths(): string[] {
  try {
    const paths: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    if (Array.isArray(paths) && paths.every((path) =>
      typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !/[\\\r\n\t]/.test(path),
    )) return paths;
  } catch {
    // Storage can be blocked or contain an old, invalid value.
  }
  return [];
}

function writePaths(paths: string[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(paths));
  } catch {
    // Back can still use the page's fallback when session storage is blocked.
  }
}

export function rememberNavigationPath(pathname: string, reset = false) {
  const paths = reset ? [] : readPaths();
  if (paths.at(-1) !== pathname) writePaths([...paths, pathname]);
}

export function takeBackDestination(fallback = '/sites') {
  const paths = readPaths();
  const destination = paths.at(-2) ?? fallback;
  // The tracker will record the destination when the router opens it.
  writePaths(paths.slice(0, -2));
  return destination;
}
