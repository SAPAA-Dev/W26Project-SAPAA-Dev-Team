export const REPORT_WRITE_DENIED = 'You are not allowed to change this report.';

export const READ_DENIED = 'Only approved users can view this data.';

export const REPORT_VIEW_DENIED = 'You are not allowed to view this report.';

export function siteWriteError(error: { code?: string; message?: string }, fallback: string): Error {
  if (error.code === '23505') {
    const message = error.message ?? '';
    if (message.includes('namesite')) return new Error('A site with this name already exists.');
    if (message.includes('protected_area')) return new Error('That protected area is already linked to a site.');
    // #553: a bulk import left the site ID counter behind, so a new name collided on the primary key.
    return new Error('The site could not be saved because of a database ID conflict. Ask a developer to resync the site ID counter.');
  }
  if (error.code === '23503') {
    if (/ab_county|ab_counties/i.test(error.message ?? '')) {
      return new Error('The selected county does not exist. Choose another county.');
    }
    return new Error('The selected protected area does not exist.');
  }
  return new Error(error.message || fallback);
}
