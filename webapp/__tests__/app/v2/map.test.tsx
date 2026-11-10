import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { SiteSummary } from '@/lib/api/v1/types';
import type { BoundaryProperties } from '@/lib/map/boundaries';

const mockUpdate = jest.fn();
const mockRefetchTracks = jest.fn();
let mockTrackError: Error | null = null;
let mockSelected: string | null = null;
let mockSearch = '';
const mockSiteArrays: unknown[] = [];
let mockRole: 'steward' | 'admin' = 'steward';
jest.mock('@/app/v2/_components/admin/lazy', () => ({ KmlImportSheet: () => <div role="dialog" aria-label="Upload site data" /> }));
jest.mock('next/dynamic', () => () => function Canvas(props: { sites: { name: string }[]; boundaries?: { features: unknown[] } }) {
  mockSiteArrays.push(props.sites);
  return <div data-testid="canvas">{props.sites.map((site) => site.name).join(',')}:{props.boundaries?.features.length}</div>;
});
jest.mock('motion/react', () => ({ AnimatePresence: ({ children }: React.PropsWithChildren) => children, useReducedMotion: () => true }));
jest.mock('motion/react-m', () => ({ div: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
jest.mock('@/app/v2/_lib/MotionProvider', () => ({ __esModule: true, default: ({ children }: React.PropsWithChildren) => children }));
jest.mock('@/app/v2/_components/sites/useSites', () => ({
  prefetchSite: jest.fn(),
  useSites: () => ({ sites: mockSites, me: null, meSettled: true }),
}));
jest.mock('@/app/v2/_components/map/MapControls', () => ({
  ...jest.requireActual('@/app/v2/_components/map/MapControls'),
  MapButtons: () => null,
}));
jest.mock('@/app/v2/_components/map/MapSheet', () => ({ __esModule: true, default: ({ children, preview, mode }: React.PropsWithChildren<{ preview: React.ReactNode; mode: string }>) => <>{mode === 'card' && preview}{children}</>, useHeight: () => 0 }));
jest.mock('@/components/map/OfflineSavePanel', () => ({ __esModule: true, default: () => null }));
jest.mock('@/app/v2/_lib/siteQuery', () => ({
  ...jest.requireActual('@/app/v2/_lib/siteQuery'),
  useSiteQuery: () => ({ query: { mode: 'map', view: 'all', status: [], county: [], sort: 'name', q: mockSearch, selected: mockSelected }, update: mockUpdate }),
}));

const mappedSites: SiteSummary[] = ['Natural', 'Reserve', 'Inactive'].map((name, index) => ({
  id: index + 1, slug: name, name, status: 'due', isActive: index !== 2, center: [-113, 53],
  county: null, lastInspection: null, daysSince: null, reportCount: 0,
  avgNaturalness: null, steward: null, areaType: null, hectares: null,
}));
const siteWithoutBoundary: SiteSummary = { ...mappedSites[0], id: 4, slug: 'Aspen Meadow', name: 'Aspen Meadow', center: null };
let mockSites = mappedSites;
const mockAreas = mappedSites.map((site, index) => ({
  type: 'Feature', id: site.id,
  properties: {
    name: site.name, siteSlug: site.slug, status: site.status,
    areaType: index === 0 ? 'Natural Area' : 'Ecological Reserve', color: index === 0 ? '#3a8d54' : '#2d6f9f',
    details: { name: site.name, site_name: site.name, area_type: index === 0 ? 'Natural Area' : 'Ecological Reserve', subtype: null, oc_name: null, county: null, is_active: site.isActive } as BoundaryProperties,
  },
  geometry: { type: 'MultiPolygon', coordinates: [] },
}));
let mockBoundaries = mockAreas;
jest.mock('@/app/v2/_lib/useApi', () => ({
  useApi: (key: string) => ({ error: key === 'tracks' ? mockTrackError : null, refetch: mockRefetchTracks, data: key === 'sites:map' ? mockSites : key === 'boundaries' ? { type: 'FeatureCollection', features: mockBoundaries } : key === 'me' ? { role: mockRole } : undefined }),
}));

import SitesMap from '@/app/v2/_components/map/SitesMap';

const originalResizeObserver = global.ResizeObserver;
beforeAll(() => {
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});
afterAll(() => { global.ResizeObserver = originalResizeObserver; });

beforeEach(() => {
  mockTrackError = null; mockRefetchTracks.mockClear();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  jest.clearAllMocks();
  mockRole = 'steward';
  mockSelected = null;
  mockSearch = '';
  mockSites = mappedSites;
  mockSiteArrays.length = 0;
  mockBoundaries = mockAreas;
  window.matchMedia = jest.fn().mockReturnValue({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() });
});

it('filters polygons, pins and list rows together, then clears the area filter', () => {
  render(<SitesMap />);
  expect(screen.getByTestId('canvas')).toHaveTextContent('Natural,Reserve:2');
  fireEvent.click(within(screen.getByLabelText('Protected area search and filters')).getByRole('button', { name: 'Filter' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Natural Area' }));
  expect(screen.getByTestId('canvas')).toHaveTextContent('Reserve:1');
  expect(screen.queryByText('Natural', { selector: 'span' })).not.toBeInTheDocument();
  expect(screen.getByText('Reserve', { selector: 'span' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  expect(screen.getByTestId('canvas')).toHaveTextContent('Natural,Reserve:2');
});

it('shows all fills in use for a visible type, with a text label (#330, 2.0.14 AT1)', () => {
  const [natural, reserve, inactive] = mockAreas;
  mockBoundaries = [
    natural,
    {
      ...reserve,
      properties: {
        ...reserve.properties,
        areaType: 'Natural Area',
        color: '#FFFFFF',
        details: { ...reserve.properties.details, area_type: 'Natural Area' },
      },
    },
    {
      ...natural,
      id: 4,
      properties: { ...natural.properties, color: '', siteSlug: 'Natural' },
    },
    { ...inactive, properties: { ...inactive.properties, color: '#0000ff' } },
  ];
  render(<SitesMap />);

  fireEvent.click(screen.getByRole('button', { name: 'Map key' }));
  const legend = screen.getByRole('list', { name: 'Site type colors' });
  const rows = within(legend).getAllByRole('listitem');
  expect(rows).toHaveLength(1);
  expect(rows[0]).toHaveTextContent('Natural Area');
  expect([...rows[0].querySelectorAll<HTMLElement>('span[style]')].map((swatch) => swatch.style.backgroundColor)).toEqual([
    'rgb(58, 141, 84)', // saved on the first site
    'rgb(233, 180, 76)', // default Due fill
    'rgb(255, 255, 255)', // saved on the second site
  ]);
});

it('removes a hidden type from the map key when the area filter changes (#330, 2.0.14 AT1)', () => {
  render(<SitesMap />);
  fireEvent.click(within(screen.getByLabelText('Protected area search and filters')).getByRole('button', { name: 'Filter' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Natural Area' }));
  fireEvent.click(screen.getByRole('button', { name: 'Map key' }));

  const legend = screen.getByRole('list', { name: 'Site type colors' });
  expect(legend).toHaveTextContent('Ecological Reserve');
  expect(legend).not.toHaveTextContent('Natural Area');
});

it('clears protected-area search from an empty result', () => {
  render(<SitesMap />);
  fireEvent.change(screen.getByPlaceholderText('Search protected areas'), { target: { value: 'missing' } });
  expect(screen.getByTestId('canvas')).toHaveTextContent(':0');
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByPlaceholderText('Search protected areas')).toHaveValue('');
  expect(screen.getByTestId('canvas')).toHaveTextContent('Natural,Reserve:2');
});

it('shows inactive boundaries and site pins when their status is selected', () => {
  render(<SitesMap />);
  fireEvent.click(within(screen.getByLabelText('Protected area search and filters')).getByRole('button', { name: 'Filter' }));
  for (const name of ['Active', 'No status', 'Inactive']) fireEvent.click(screen.getByRole('checkbox', { name }));
  expect(screen.getByTestId('canvas')).toHaveTextContent('Inactive:1');
  expect(screen.getByText('Inactive', { selector: 'span' })).toBeInTheDocument();
});

it('opens the shared KML/KMZ uploader from the admin map', () => {
  mockRole = 'admin';
  render(<SitesMap />);
  fireEvent.click(screen.getByRole('button', { name: 'Upload KML/KMZ' }));
  expect(screen.getByRole('dialog', { name: 'Upload site data' })).toBeInTheDocument();
});

it('does not show boundary upload to stewards', () => {
  render(<SitesMap />);
  expect(screen.queryByRole('button', { name: 'Upload KML/KMZ' })).not.toBeInTheDocument();
});

it('(2.0.1 AT1) groups a site without a boundary, finds it in site search, and opens its normal card', () => {
  mockSites = [...mappedSites, siteWithoutBoundary];
  const view = render(<SitesMap />);

  const group = screen.getByRole('region', { name: 'No boundary yet' });
  expect(within(group).getByRole('button', { name: /Aspen Meadow/ })).toBeVisible();
  expect(within(group).queryByRole('button', { name: /Natural/ })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Natural/ })).toBeVisible();
  expect(screen.getByTestId('canvas')).toHaveTextContent(':2');

  const search = screen.getByRole('searchbox', { name: 'Search sites' });
  fireEvent.change(search, { target: { value: 'Aspen' } });
  fireEvent.keyDown(search, { key: 'Enter' });
  expect(mockUpdate).toHaveBeenCalledWith({ q: 'Aspen' });
  mockSearch = 'Aspen';
  view.rerender(<SitesMap />);
  expect(screen.queryByRole('button', { name: /Natural/ })).not.toBeInTheDocument();

  fireEvent.click(within(group).getByRole('button', { name: /Aspen Meadow/ }));
  expect(mockUpdate).toHaveBeenLastCalledWith({ selected: 'Aspen Meadow' });
  mockSelected = 'Aspen Meadow';
  view.rerender(<SitesMap />);

  expect(screen.getByRole('heading', { name: 'Aspen Meadow' })).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '/v2/sites/Aspen%20Meadow');
  expect(screen.getByText('No boundary yet')).toBeVisible();
  expect(screen.queryByRole('link', { name: /Directions/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add boundary' })).not.toBeInTheDocument();
});

it('(2.0.1 AT1) opens KML import for an admin from a card without a boundary on mobile', () => {
  mockSites = [...mappedSites, siteWithoutBoundary];
  mockRole = 'admin';
  mockSelected = 'Natural';
  window.matchMedia = jest.fn().mockReturnValue({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() });
  const view = render(<SitesMap />);
  expect(screen.queryByRole('button', { name: 'Add boundary' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Directions/ })).toBeVisible();

  mockSelected = 'Aspen Meadow';
  view.rerender(<SitesMap />);
  fireEvent.click(screen.getByRole('button', { name: 'Add boundary' }));
  expect(screen.getByRole('dialog', { name: 'Upload site data' })).toBeVisible();
});


it('keeps map pin data stable when only the selected site changes', () => {
  const view = render(<SitesMap />);
  const initial = mockSiteArrays.at(-1);
  mockSelected = 'Natural';
  view.rerender(<SitesMap />);
  expect(mockSiteArrays.at(-1)).toBe(initial);
});

it('keeps area tools collapsed on mobile and can expand the unobstructed map', () => {
  mockRole = 'admin';
  window.matchMedia = jest.fn().mockReturnValue({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() });
  render(<SitesMap />);
  expect(screen.queryByRole('button', { name: 'Upload KML/KMZ' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  expect(screen.getByRole('button', { name: 'Upload KML/KMZ' })).toBeVisible();
  const canvas = screen.getByTestId('canvas');
  fireEvent.click(screen.getByRole('button', { name: 'Expand map' }));
  expect(screen.getByTestId('canvas')).toBe(canvas);
  expect(screen.getByRole('button', { name: 'Restore map controls' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Upload KML/KMZ' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Restore map controls' }));
  expect(screen.getByRole('button', { name: 'Expand map' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Upload KML/KMZ' })).toBeVisible();
});


it('focuses the compact site preview for keyboard users', () => {
  mockSelected = 'Natural';
  window.matchMedia = jest.fn().mockReturnValue({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() });
  render(<SitesMap />);
  expect(screen.getByRole('link', { name: 'Natural' })).toHaveFocus();
  fireEvent.keyDown(screen.getByRole('link', { name: 'Natural' }), { key: 'ArrowRight' });
  expect(mockUpdate).toHaveBeenCalledWith({ selected: 'Reserve' });
});


it('(2.0.1 AT2) shows a failed track read and offers a retry without hiding the map', () => {
  mockTrackError = new Error('Network down');
  const view = render(<SitesMap />);
  expect(screen.getByText('Visit tracks didn’t load.')).toBeInTheDocument();
  expect(screen.getByTestId('canvas')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry tracks' })); expect(mockRefetchTracks).toHaveBeenCalledTimes(1);
  mockTrackError = null; view.rerender(<SitesMap />);
  expect(screen.queryByText('Visit tracks didn’t load.')).not.toBeInTheDocument();
});
