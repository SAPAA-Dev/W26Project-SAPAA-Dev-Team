'use client';




import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { formatDate } from '@/lib/dates';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSitesOnline, getProtectedAreaBoundaries, SiteSummary } from '@/utils/supabase/sites';
import { getTotalInspectionCount } from '@/utils/supabase/statistics';
import { getGpxTracksForMap } from '@/utils/supabase/tracks';
import { gpxTracksToLineFeatureCollection } from '@/lib/map/gpxTrack';
import type { GpxTrackLineFeatureCollection } from '@/lib/map/gpxTrack';
import { Search, MapPin, Calendar, ArrowUpDown, AlertCircle, ChevronRight, ClipboardList, TrendingUp, Clock, LayoutGrid, Map as MapIcon } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import Image from 'next/image';
import { Suspense } from "react";
import { SubmissionToast } from "./SubmissionToast";
import ProtectedRoute from "@/components/ProtectedRoute";
import UploadImages from "@/components/UploadImages";
import dynamic from 'next/dynamic';
import { sitesDashboardSteps } from '@/components/TutorialOverlay';
import UserNavBar from "@/components/HeaderDropdown";
import type { BoundaryFeature, BoundaryFeatureCollection } from '@/lib/map/boundaries';
import { boundaryFilterOptions, countyFilterOptions, defaultMapStatuses, filterBoundaryCollection, matchesCountyFilter } from '@/lib/map/boundaryFilters';
import MapAreaFilters from '@/components/map/MapAreaFilters';
import MapSearchInput from '@/components/map/MapSearchInput';

const TutorialOverlay = dynamic(() => import('@/components/TutorialOverlay'), { ssr: false });

// MapLibre needs the browser, so the map must never render on the server.
const SiteMap = dynamic(() => import('@/components/map/SiteMap'), { ssr: false });

type UnifiedSite = SiteSummary;

type ViewMode = 'cards' | 'map';

const MSEC_PER_DAY = 24 * 60 * 60 * 1000;

export function daysSince(date: string): number {
  return Math.floor((Date.now() - new Date(date).getTime()) / MSEC_PER_DAY);
}

// Check if date is missing or set to the "never inspected" placeholder
function formatAgeBadge(days: number, inspectDate: string | null): string | null {
  if (!inspectDate || inspectDate === '1900-01-01') return null;
  
  if (days <= 0) return 'New';
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  
  const years = Math.floor(days / 365);
  return `${years}yr${years > 1 ? 's' : ''} ago`;
}

function getInspectionStatus(days: number, inspectDate: string | null): { label: string; color: string; bgColor: string } {
  if (!inspectDate || inspectDate === '1900-01-01') {
    return { label: 'Never Inspected', color: 'var(--never-ink)', bgColor: 'var(--never-surface)' };
  }
  if (days < 180) {
    return { label: 'Recent', color: 'var(--success-ink)', bgColor: 'var(--success-surface)' };
  }
  if (days <= 365) {
    return { label: 'Past Year', color: 'var(--warning-ink)', bgColor: 'var(--warning-surface)' };
  }
  if (days <= 730) {
    return { label: 'Over 1 Year', color: 'var(--overdue-ink)', bgColor: 'var(--overdue-surface)' };
  }
  return { label: 'Needs Review', color: 'var(--error-strong)', bgColor: 'var(--error-surface)' };
}

async function getCurrentUser(): Promise<{ email: string; role: string; name: string; avatar: string} | null> {
  try {
    const supabase = createClient();
    
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !session?.user) {
      return null;
    }
    
    const email = session.user.email ?? '';
    const role = session.user.app_metadata?.role ?? 'steward';
    const name  = session.user.user_metadata?.full_name ?? '';
    const avatar = session.user.user_metadata?.avatar_url ?? '';
    
    return {
      email,
      role,
      name,
      avatar
    };
  } catch {
    return null;
  }
}

// The site page links here as /sites?site=<name>. Reading the param in a child
// under a Suspense boundary keeps the page prerenderable, because useSearchParams
// opts the reader out of the static shell.
function SiteParamListener({ onSelectSite }: { onSelectSite: (siteName: string) => void }) {
  const siteParam = useSearchParams().get('site');

  // The callback reaches the effect through a ref, so a new callback identity
  // cannot re-select a site the user has moved away from.
  const onSelectSiteRef = useRef(onSelectSite);
  useEffect(() => {
    onSelectSiteRef.current = onSelectSite;
  }, [onSelectSite]);

  useEffect(() => {
    if (siteParam) onSelectSiteRef.current(siteParam);
  }, [siteParam]);

  return null;
}

export default function HomeClient() {
  const router = useRouter();
  const [sites, setSites] = useState<UnifiedSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<{ field: 'name' | 'date'; direction: 'asc' | 'desc' }>({
    field: 'name',
    direction: 'asc',
  });
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ email: string; role: string; name:string; avatar:string } | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [totalReports, setTotalReports] = useState<number>(0);
  const [activeTooltip, setActiveTooltip] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedAreaTypes, setSelectedAreaTypes] = useState<ReadonlySet<string> | null>(null);
  const [selectedSubtypes, setSelectedSubtypes] = useState<ReadonlySet<string> | null>(null);
  const [selectedCounties, setSelectedCounties] = useState<ReadonlySet<string> | null>(null);

  // The boundaries are large, so they load the first time the map view opens and stay
  // loaded for the visit. A failed load clears the flag, so the next entry retries it.
  const [boundaries, setBoundaries] = useState<BoundaryFeatureCollection | null>(null);
  const [boundariesLoading, setBoundariesLoading] = useState(false);
  const [boundariesError, setBoundariesError] = useState<string | null>(null);
  const boundariesRequested = useRef(false);
  const [focusedArea, setFocusedArea] = useState<BoundaryFeature | null>(null);
  // The protected area id of the selected site. The map highlights only this area.
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  // A ?site= link that arrived before the boundaries. The boundary load consumes it.
  const pendingSiteNameRef = useRef<string | null>(null);
  // Every uploaded track, loaded once per visit. A failure clears the lines and
  // shows a note, because an empty map and a failed load look the same otherwise.
  const [gpxTracks, setGpxTracks] = useState<GpxTrackLineFeatureCollection | null>(null);
  const [gpxTracksError, setGpxTracksError] = useState<string | null>(null);
  const gpxTracksRequested = useRef(false);

  // A new object, so selecting the same area again centres the map again.
  const selectArea = useCallback((area: BoundaryFeature) => {
    setFocusedArea({ ...area });
    setSelectedAreaId(area.id);
  }, []);

  // Focuses and selects the boundary of the linked site. A site without a linked
  // protected area has no boundary, so the map opens without a selection.
  const selectSiteByName = useCallback((collection: BoundaryFeatureCollection, siteName: string) => {
    const area = collection.features.find(
      (feature) => feature.properties.site_name?.toLowerCase() === siteName.toLowerCase()
    );
    if (area === undefined) return;
    selectArea(area);
  }, [selectArea]);

  const loadBoundaries = useCallback(() => {
    if (boundariesRequested.current) return;
    boundariesRequested.current = true;

    setBoundariesLoading(true);
    getProtectedAreaBoundaries()
      .then((collection) => {
        setBoundaries(collection);
        setBoundariesError(null);
        // A ?site=<name> link opened the map before the boundaries existed, so the
        // site is centred and selected as soon as its boundary arrives.
        const pendingSiteName = pendingSiteNameRef.current;
        pendingSiteNameRef.current = null;
        if (pendingSiteName !== null) selectSiteByName(collection, pendingSiteName);
      })
      .catch(() => {
        // The pending ?site= name must not survive a failed load, so a retry
        // cannot auto-select a site the user has moved away from.
        pendingSiteNameRef.current = null;
        boundariesRequested.current = false;
        setBoundariesError('Site boundaries could not load.');
      })
      .finally(() => setBoundariesLoading(false));
  }, [selectSiteByName]);

  useEffect(() => {
    if (viewMode === 'map') loadBoundaries();
  }, [viewMode, loadBoundaries]);

  const handleMapEntry = useCallback((siteName: string) => {
    setViewMode('map');
    if (boundaries === null) {
      pendingSiteNameRef.current = siteName;
      // The load may have failed before, so this entry is also the retry.
      loadBoundaries();
      return;
    }
    selectSiteByName(boundaries, siteName);
  }, [boundaries, selectSiteByName, loadBoundaries]);

  useEffect(() => {
    if (viewMode !== 'map' || gpxTracksRequested.current) return;
    gpxTracksRequested.current = true;

    getGpxTracksForMap()
      .then((tracks) => {
        setGpxTracks(gpxTracksToLineFeatureCollection(tracks));
        setGpxTracksError(null);
      })
      .catch(() => {
        setGpxTracks(null);
        setGpxTracksError('Visit tracks could not load.');
      });
  }, [viewMode]);

  const areaFilterOptions = useMemo(() => boundaryFilterOptions(boundaries), [boundaries]);
  const cardCountyOptions = useMemo(
    () => countyFilterOptions(sites.map((site) => site.county)),
    [sites]
  );
  const mapBoundaries = useMemo(
    () =>
      filterBoundaryCollection(boundaries, search, {
        types: selectedAreaTypes,
        subtypes: selectedSubtypes,
        counties: selectedCounties,
        statuses: defaultMapStatuses(),
      }),
    [boundaries, search, selectedAreaTypes, selectedSubtypes, selectedCounties]
  );

  const [forceTutorial, setForceTutorial] = useState(false);

  const handleStartTutorial = useCallback(() => {
    setForceTutorial(false);
    setTimeout(() => setForceTutorial(true), 50);
  }, []);

  const handleTutorialFinish = useCallback(() => {
    setForceTutorial(false);
  }, []);


  useEffect(() => {
    getTotalInspectionCount().then(setTotalReports).catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showSortMenu && !target.closest('.sort-menu-container')) {
        setShowSortMenu(false);
      }
    };
  
    if (showSortMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showSortMenu]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (activeTooltip !== null && !target.closest('.stat-card')) {
        setActiveTooltip(null);
      }
    };
  
    if (activeTooltip !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [activeTooltip]);
  
  useEffect(() => {
    const fetchUser = async () => {
      setUserLoading(true);
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch {
        setCurrentUser(null);
      } finally {
        setUserLoading(false);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    const loadSites = async () => {
      setLoading(true);
      try {
        const onlineSites = await getSitesOnline();
        setSites(onlineSites);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error loading sites';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    loadSites();
  }, []);

  const filteredSites = useMemo(() => {
    const lower = search.toLowerCase();
    const filtered = sites.filter(
      (s) =>
        (s.is_active !== false) &&
        (s.namesite.toLowerCase().includes(lower) ||
          (s.county && s.county.toLowerCase().includes(lower))) &&
        matchesCountyFilter(s.county, selectedCounties)
    );

    return filtered.sort((a, b) => {
      let comparison = 0;
      if (sortBy.field === 'name') comparison = a.namesite.localeCompare(b.namesite);
      else {
        const da = a.inspectdate ?? '1900-01-01';
        const db = b.inspectdate ?? '1900-01-01';
        comparison = new Date(db).getTime() - new Date(da).getTime();
      }
      return sortBy.direction === 'asc' ? comparison : -comparison;
    });
  }, [sites, search, sortBy, selectedCounties]);

  const stats = useMemo(() => {
    const totalSites = sites.length;
    
    // Count total inspections (sites with inspection dates)
    const totalInspections = sites.filter(s => s.inspectdate && s.inspectdate !== '1900-01-01').length;
    
    // Active this year (< 365 days)
    const activeThisYear = sites.filter(s => daysSince(s.inspectdate ?? '1900-01-01') <= 365).length;
    
    // Needs attention (> 730 days / 2 years)
    const needsAttention = sites.filter(s => 
      s.inspectdate && 
      s.inspectdate !== '1900-01-01' && 
      daysSince(s.inspectdate) > 730
    ).length;
    
    return { totalSites, totalInspections, totalReports, activeThisYear, needsAttention };
  }, [sites, totalReports]);

  // Middleware answers an unapproved user's data requests with 403, so the load fails for
  // them. ProtectedRoute wraps the error too, so they see "Awaiting Admin Approval" instead.
  if (error) {
    return (
      <ProtectedRoute>
      <div className="min-h-screen classic-page-gradient flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-error-surface rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h2 className="text-2xl font-bold text-brand-deep mb-2">Unable to Load Sites</h2>
          <p className="text-text-muted mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="classic-action-gradient text-white font-semibold px-6 py-3 rounded-xl hover:shadow-lg transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
      </ProtectedRoute>
    );
  }

  if (loading || userLoading) {
    return (
      <div className="min-h-screen classic-page-gradient flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 border-4 border-border-soft border-t-brand-primary rounded-full animate-spin"></div>
        <p className="text-text-muted font-medium">Loading protected areas...</p>
      </div>
    );
  }

  return (
    <ProtectedRoute>

      <div className="min-h-screen classic-page-gradient">
      {/* Tutorial Overlay - auto-starts on first visit, re-runs on forceRun */}
      {!loading && !userLoading && (
        <TutorialOverlay
          key={forceTutorial ? 'force' : 'auto'}
          steps={sitesDashboardSteps}
          tutorialKey="sites"
          userId={currentUser?.email ?? null}
          forceRun={forceTutorial}
          onFinish={handleTutorialFinish}
        />
      )}

      <Suspense fallback={null}>
        <SiteParamListener onSelectSite={handleMapEntry} />
      </Suspense>
      
        <div id="tutorial-header" className="classic-header-gradient text-white px-6 py-4 shadow-lg">
        <Suspense fallback={null}>
          <SubmissionToast />
        </Suspense>
      
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo + title */}
          <div className="flex items-center gap-4">
            <Image
              src="/images/sapaa-icon-white.png"
              alt="SAPAA"
              width={140}
              height={140}
              priority
              className="h-16 w-auto flex-shrink-0 opacity-100 mt-1"
            />
            <div>
              <h1 className="text-3xl font-bold mt-3">Protected Areas</h1>
              <p className="text-border-soft text-base mt-0.5">
                Monitor and track site inspections across Alberta
              </p>
            </div>
          </div>

          <UserNavBar onStartTutorial={handleStartTutorial} />
      

        </div>
      </div>
        
    {/* Stats Cards */}
    <div id="tutorial-stats" className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 mt-2">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {[
        {
          icon: <MapPin className="w-5 h-5 text-brand-primary" />,
          label: 'Total Sites',
          value: stats.totalSites,
          tooltip: 'Total number of protected area sites in the system.',
          bg: 'bg-white', border: 'border-border-soft',
          textColor: 'text-brand-deep', labelColor: 'text-text-muted',
          tooltipBg: 'bg-white', tooltipText: 'text-brand-deep', tooltipBorder: 'border-border-soft', arrowColor: 'border-t-white',
        },
        {
          icon: <ClipboardList className="w-5 h-5 text-brand-primary" />,
          label: 'Total Inspected Sites',
          value: stats.totalInspections,
          tooltip: 'Sites that have had at least one inspection recorded.',
          bg: 'bg-white', border: 'border-border-soft',
          textColor: 'text-brand-deep', labelColor: 'text-text-muted',
          tooltipBg: 'bg-white', tooltipText: 'text-brand-deep', tooltipBorder: 'border-border-soft', arrowColor: 'border-t-white',
        },
        {
          icon: <ClipboardList className="w-5 h-5 text-brand-primary" />,
          label: 'Total Reports',
          value: stats.totalReports,
          scope: 'All non-archived reports',
          tooltip: 'Includes inactive reports and reports without a site. Excludes archived reports.',
          bg: 'bg-white', border: 'border-border-soft',
          textColor: 'text-brand-deep', labelColor: 'text-text-muted',
          tooltipBg: 'bg-white', tooltipText: 'text-brand-deep', tooltipBorder: 'border-border-soft', arrowColor: 'border-t-white',
        },
        {
          icon: <TrendingUp className="w-5 h-5 text-success-ink" />,
          label: 'Active over 365 Days',
          value: stats.activeThisYear,
          tooltip: 'Sites inspected within the last 365 days, considered actively monitored.',
          bg: 'bg-success-surface', border: 'border-success-ink/20',
          textColor: 'text-success-ink', labelColor: 'text-success-ink',
          tooltipBg: 'bg-success-surface', tooltipText: 'text-success-ink', tooltipBorder: 'border-success-ink/20', arrowColor: 'border-t-success-surface',
        },
        {
          icon: <Clock className="w-5 h-5 text-error" />,
          label: 'Needs Attention',
          value: stats.needsAttention,
          tooltip: 'Sites last inspected over 2 years ago, requires a follow-up visit.',
          bg: 'bg-error-surface', border: 'border-error/20',
          textColor: 'text-error-strong', labelColor: 'text-error',
          tooltipBg: 'bg-error-surface', tooltipText: 'text-error-strong', tooltipBorder: 'border-error/20', arrowColor: 'border-t-error-surface',
        },
      ].map((card, i) => (
        <div
          key={i}
          className={`stat-card relative group ${card.bg} rounded-xl p-4 sm:p-5 border-2 ${card.border} shadow-sm cursor-pointer`}
          onClick={() => setActiveTooltip(activeTooltip === i ? null : i)}
        >
          {/* Tooltip */}
          <div className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 ${card.tooltipBg} ${card.tooltipText} border-2 ${card.tooltipBorder} text-xs rounded-xl px-3 py-2 text-center
            transition-opacity duration-200 pointer-events-none z-10 shadow-lg
            ${activeTooltip === i ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            {card.tooltip}
            <div className={`absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent ${card.arrowColor}`} />
          </div>

          <div className="flex items-center gap-2 mb-2">
            {card.icon}
            <div className={`text-xs ${card.labelColor} font-medium uppercase tracking-wide`}>{card.label}</div>
          </div>
          <div className={`text-2xl sm:text-3xl font-bold ${card.textColor}`}>{card.value}</div>
          {card.scope && <p className="mt-1 text-xs text-text-muted">{card.scope}</p>}
        </div>
      ))}
    </div>
    </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Search and Sort */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div id="tutorial-search" className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <MapSearchInput
              placeholder={
                viewMode === 'map'
                  ? 'Search by name, OC name or county...'
                  : 'Search by site name or county...'
              }
              value={search}
              onChange={setSearch}
              matches={viewMode === 'map' ? mapBoundaries.features : null}
              onPick={selectArea}
              className="w-full pl-12 pr-4 py-3 sm:py-4 bg-white border-2 border-border-soft rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-transparent transition-all shadow-sm"            />
          </div>

            <div className="flex gap-1.5 sm:shrink-0" role="group" aria-label="View mode">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-pressed={viewMode === 'cards'}
                className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-3 sm:py-4 rounded-xl font-semibold text-sm transition-all border-2 ${
                  viewMode === 'cards'
                    ? 'choice-selected shadow-md'
                    : 'bg-white text-text-muted hover:bg-page-cream border-border-soft'
                }`}
              >
                <LayoutGrid className="w-5 h-5" />
                Cards View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                aria-pressed={viewMode === 'map'}
                className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-3 sm:py-4 rounded-xl font-semibold text-sm transition-all border-2 ${
                  viewMode === 'map'
                    ? 'choice-selected shadow-md'
                    : 'bg-white text-text-muted hover:bg-page-cream border-border-soft'
                }`}
              >
                <MapIcon className="w-5 h-5" />
                Map View
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-text-muted font-medium">
              {viewMode === 'map'
                ? boundariesLoading
                  ? 'Loading map…'
                  : `${mapBoundaries.features.length} ${mapBoundaries.features.length === 1 ? 'protected area' : 'protected areas'} found`
                : `${filteredSites.length} ${filteredSites.length === 1 ? 'site' : 'sites'} found`}
            </p>
            {viewMode === 'map' ? (
              <MapAreaFilters
                types={areaFilterOptions.types}
                subtypes={areaFilterOptions.subtypes}
                counties={areaFilterOptions.counties}
                selectedTypes={selectedAreaTypes}
                selectedSubtypes={selectedSubtypes}
                selectedCounties={selectedCounties}
                onTypesChange={setSelectedAreaTypes}
                onSubtypesChange={setSelectedSubtypes}
                onCountiesChange={setSelectedCounties}
              />
            ) : (
              <div className="flex items-center gap-2">
              <MapAreaFilters
                counties={cardCountyOptions}
                selectedCounties={selectedCounties}
                onCountiesChange={setSelectedCounties}
              />
             <div id="tutorial-sort" className="relative sort-menu-container">
              <button
                onClick={() => setShowSortMenu(!showSortMenu)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-white border-2 border-border-soft rounded-xl text-brand-deep font-medium hover:bg-page-cream hover:border-brand-sage transition-all shadow-sm"
              >
                <ArrowUpDown className="w-4 h-4" />
                Sort
              </button>
              {showSortMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border-2 border-border-soft overflow-hidden z-10">
                  <button
                    onClick={() => {
                      setSortBy({ field: 'name', direction: 'asc' });
                      setShowSortMenu(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors border-b border-border-soft"
                  >
                    Name (A-Z)
                  </button>
                  <button
                    onClick={() => {
                      setSortBy({ field: 'name', direction: 'desc' });
                      setShowSortMenu(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors border-b border-border-soft"
                  >
                    Name (Z-A)
                  </button>
                  <button
                    onClick={() => {
                      setSortBy({ field: 'date', direction: 'asc' });
                      setShowSortMenu(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors border-b border-border-soft"
                  >
                    Most Recent
                  </button>
                  <button
                    onClick={() => {
                      setSortBy({ field: 'date', direction: 'desc' });
                      setShowSortMenu(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-page-cream text-text-primary transition-colors"
                  >
                    Oldest First
                  </button>
                </div>
              )}
            </div>
              </div>
            )}
          </div>
        </div>

        {/* Sites Grid */}
        {viewMode === 'map' ? (
          <SiteMap
            boundaries={mapBoundaries}
            boundariesLoading={boundariesLoading}
            boundariesError={boundariesError}
            focusedArea={focusedArea}
            selectedAreaId={selectedAreaId}
            onBoundarySelect={setSelectedAreaId}
            gpxTracks={gpxTracks}
            gpxTracksError={gpxTracksError}
          />
        ) : (
        <div id="tutorial-site-list">
        {filteredSites.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-border-soft rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10 text-text-muted" />
            </div>
            <h3 className="text-xl font-bold text-brand-deep mb-2">No sites found</h3>
            <p className="text-text-muted">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSites.map((item) => {
              const age = daysSince(item.inspectdate ?? '1900-01-01');
              const ageText = formatAgeBadge(age, item.inspectdate);
              const status = getInspectionStatus(age, item.inspectdate);
              const hasDate = item.inspectdate && item.inspectdate !== '1900-01-01';

              return (
                <button
                  key={item.id}
                  onClick={() => router.push(`/detail/${item.namesite}`)}
                  className="bg-white rounded-2xl p-4 sm:p-6 border-2 border-border-soft hover:border-brand-sage hover:shadow-lg transition-all text-left group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-base sm:text-lg font-bold text-brand-deep mb-1 group-hover:text-brand-primary transition-colors leading-snug">
                        {item.namesite}
                      </h3>
                      {item.county && (
                        <div className="flex items-center gap-1.5 text-text-muted">
                          <MapPin className="w-4 h-4" />
                          <span className="text-sm">{item.county}</span>
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-brand-primary group-hover:translate-x-1 transition-all" />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {formatDate(hasDate ? item.inspectdate : null, 'medium', { missingLabel: 'Never inspected' })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold"
                        style={{ color: status.color, backgroundColor: status.bgColor }}
                      >
                        {status.label}
                      </span>
                      
                      {ageText && (
                        <span className="text-xs font-medium text-text-muted">
                          {ageText}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
            <UploadImages />
          </div>
        )}
        </div>
        )}
      </div>
    </div>
    </ProtectedRoute>
  );
}
