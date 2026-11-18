import AdminNavBar from '@/app/admin/AdminNavBar';
import TermsEditor from './TermsEditor';
import { getAdminAccessTerms, saveAccessTerms } from '@/utils/access-terms-actions';
import { formatDate } from '@/lib/dates';

export const dynamic = 'force-dynamic';

export default async function AccessTermsPage() {
  let current;
  try {
    current = await getAdminAccessTerms();
  } catch {
    return (
      <div className="min-h-screen bg-page-cream">
        <AdminNavBar />
        <main className="mx-auto max-w-4xl px-6 py-10">
          <h1 className="mb-4 text-3xl font-bold text-brand-deep">Access terms</h1>
          <p role="alert" className="text-error">The access terms did not load. Try again later.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page-cream">
      <AdminNavBar />
      <main className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="mb-3 text-3xl font-bold text-brand-deep">Access terms</h1>
        <p className="mb-6 text-text-primary">Edit the two access terms below.</p>
        <dl className="mb-6 text-text-primary">
          <div><dt className="font-semibold">Updated by</dt><dd>{current.updatedBy ?? 'Not recorded'}</dd></div>
          <div><dt className="font-semibold">Updated at</dt><dd><time dateTime={current.updatedAt}>{formatDate(current.updatedAt, 'long', { includeTime: true })}</time></dd></div>
        </dl>
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <TermsEditor initialTerms={current.terms} initialVersion={current.version} onSave={saveAccessTerms} />
        </div>
      </main>
    </div>
  );
}
