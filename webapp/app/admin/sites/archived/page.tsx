'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate } from '@/lib/dates';
import { useRouter } from 'next/navigation';
import {
  getArchivedSites,
  restoreSite,
  permanentlyDeleteSite,
  getSiteDeleteImpact,
  SiteSummary,
  SiteDeleteImpact,
} from '@/utils/supabase/sites';
import {
  Search,
  MapPin,
  Calendar,
  Archive,
  ArrowLeft,
  AlertCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import AdminNavBar from '../../AdminNavBar';
import ProtectedRoute from '@/components/ProtectedRoute';
import SitePhotoCleanupButton from '@/components/admin/SitePhotoCleanupButton';
import PermanentDeleteSiteModal from '../components/PermanentDeleteSiteModal';

export default function ArchivedSitesPage() {
  const router = useRouter();
  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  //Permanent deletion states
  const [deleteTarget, setDeleteTarget] = useState<SiteSummary | null>(null);
  const [deleteImpact, setDeleteImpact] = useState<SiteDeleteImpact | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [loadingDeleteImpact, setLoadingDeleteImpact] = useState(false);
  const [deletingSite, setDeletingSite] = useState(false);
  const deleteImpactRequest = useRef(0);
  const deleteDialogOpener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const loadSites = async () => {
      setLoading(true);
      try {
        setSites(await getArchivedSites());
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error loading archived sites';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    loadSites();
  }, []);

  const filteredSites = useMemo(() => {
    const lower = search.toLowerCase();
    return sites.filter(
      (s) =>
        s.namesite.toLowerCase().includes(lower) ||
        (s.county && s.county.toLowerCase().includes(lower))
    );
  }, [sites, search]);

  const handleRestore = async (site: SiteSummary) => {
    setRestoringId(site.id);
    setActionError(null);

    try {
      await restoreSite(site.id);
      setSites((currentSites) =>
        currentSites.filter((currentSite) => currentSite.id !== site.id)
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to restore site'
      );
    } finally {
      setRestoringId(null);
    }
  };

  const handleOpenDelete = async (site: SiteSummary, opener: HTMLButtonElement) => {
    // A closed dialog can receive its response after another dialog opens.
    const request = ++deleteImpactRequest.current;
    deleteDialogOpener.current = opener;
    setDeleteTarget(site);
    setDeleteImpact(null);
    setDeleteError(null);
    setLoadingDeleteImpact(true);

    try {
      const impact = await getSiteDeleteImpact(site.id);
      if (request === deleteImpactRequest.current) setDeleteImpact(impact);
    } catch (error) {
      if (request === deleteImpactRequest.current) {
        setDeleteError(
          error instanceof Error
            ? error.message
            : 'Failed to load site details'
        );
      }
    } finally {
      if (request === deleteImpactRequest.current) setLoadingDeleteImpact(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setDeletingSite(true);
    setDeleteError(null);

    try {
      const result = await permanentlyDeleteSite(deleteTarget.id);
      setActionNotice(result.photoCleanupPending
        ? 'Site deleted. Photo cleanup is pending. Use Retry photo cleanup.'
        : 'Site deleted.');

      setSites((currentSites) =>
        currentSites.filter((site) => site.id !== deleteTarget.id)
      );

      setDeleteTarget(null);
      setDeleteImpact(null);
      deleteDialogOpener.current = null;
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Failed to permanently delete site'
      );
    } finally {
      setDeletingSite(false);
    }
  };

  const handleCloseDelete = () => {
    if (deletingSite) return;

    deleteImpactRequest.current += 1;
    setDeleteTarget(null);
    setDeleteImpact(null);
    setDeleteError(null);
    setLoadingDeleteImpact(false);
    const opener = deleteDialogOpener.current;
    deleteDialogOpener.current = null;
    requestAnimationFrame(() => {
      if (deleteDialogOpener.current === null && opener?.isConnected) opener.focus();
    });
  };

  if (error) {
    return (
      <div className="min-h-screen classic-page-gradient flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-error-surface rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h2 className="text-2xl font-bold text-brand-deep mb-2">Unable to Load Archived Sites</h2>
          <p className="text-text-muted mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="classic-action-gradient text-white font-semibold px-6 py-3 rounded-xl hover:shadow-lg transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen classic-page-gradient flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 border-4 border-border-soft border-t-brand-primary rounded-full animate-spin"></div>
        <p className="text-text-muted font-medium">Loading archived sites...</p>
      </div>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <div className="min-h-screen classic-page-gradient">
        <div className="classic-header-gradient text-white px-4 sm:px-6 py-4 shadow-lg">
          <div className="max-w-7xl mx-auto">
            {/* Back button */}
            <button
              onClick={() => router.push('/admin/sites')}
              className="flex items-center gap-1.5 text-on-brand hover:text-white transition-colors mb-4 group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="text-sm font-medium">Back</span>
            </button>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-3">
              {/* Left: icon + title + subtitle */}
              <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                <Image
                  src="/images/sapaa-icon-white.png"
                  alt="SAPAA"
                  width={140}
                  height={140}
                  priority
                  className="h-12 sm:h-16 w-auto flex-shrink-0 opacity-100 mt-1"
                />
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-3 leading-tight">Admin: Archived Sites</h1>
                  <p className="text-border-soft text-sm sm:text-base mt-0.5 max-w-md">
                    Restore archived sites or permanently delete them
                  </p>
                </div>
              </div>
              {/* Right: navbar - rendered inline, bg overridden to transparent */}
              <div className="w-full sm:w-auto [&>nav]:bg-none [&>nav]:bg-transparent [&>nav]:shadow-none [&>nav]:px-0 [&>nav]:py-0">
                <AdminNavBar />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {/* Search */}
          <div className="mb-6 space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                placeholder="Search by site name or county..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 sm:py-4 bg-white border-2 border-input-border-strong rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all shadow-sm"
              />
            </div>

            <p className="text-text-muted font-medium">
              {filteredSites.length} {filteredSites.length === 1 ? 'site' : 'sites'} archived
            </p>
          </div>

          {actionError && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {actionError}
            </p>
          )}

          {actionNotice && <p role="status" className="mb-4">{actionNotice}</p>}
          <SitePhotoCleanupButton onComplete={() => setActionNotice(null)} />
          {/* Archived Sites Grid */}
          {filteredSites.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-border-soft rounded-full flex items-center justify-center mx-auto mb-4">
                <Archive className="w-10 h-10 text-text-muted" />
              </div>
              <h3 className="text-xl font-bold text-brand-deep mb-2">No archived sites</h3>
              <p className="text-text-muted">Archived sites will show up here</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSites.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl p-4 sm:p-6 border-2 bg-white border-border-soft transition-all group relative"
                >
                  <span className="absolute top-3 right-3 text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                    Archived
                  </span>
                  <div className="mb-4">
                    <h3 className="text-base sm:text-lg font-bold mb-1 leading-snug text-brand-deep">
                      {item.namesite}
                    </h3>
                    {item.county && (
                      <div className="flex items-start sm:items-center gap-1.5 text-text-muted">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm">{item.county}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Archived{' '}
                        {formatDate(item.archived_at, 'medium', { missingLabel: 'unknown date' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {item.inspectdate
                          ? `Last inspection ${formatDate(item.inspectdate)}`
                          : 'No inspection date'}
                      </span>
                    </div>
                  </div>

                  {/* Admin Actions */}
                  <div className="mt-4 pt-4 border-t border-border-soft flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      type="button"
                      data-testid={`restore-site-button-${item.id}`}
                      onClick={() => void handleRestore(item)}
                      disabled={restoringId === item.id}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-page-cream hover:bg-border-soft text-brand-deep rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {restoringId === item.id ? 'Restoring...' : 'Restore'}
                    </button>
                    <button
                      type="button"
                      data-testid={`permanent-delete-site-button-${item.id}`}
                      onClick={(event) => void handleOpenDelete(item, event.currentTarget)}
                      className="flex items-center justify-center rounded-lg bg-red-50 p-2 text-red-700 transition-colors hover:bg-red-100"
                      title="Permanently delete site"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <PermanentDeleteSiteModal
        site={deleteTarget}
        impact={deleteImpact}
        loading={loadingDeleteImpact}
        deleting={deletingSite}
        error={deleteError}
        onCancel={handleCloseDelete}
        onConfirm={handleConfirmDelete}
      />
    </ProtectedRoute>
  );
}
