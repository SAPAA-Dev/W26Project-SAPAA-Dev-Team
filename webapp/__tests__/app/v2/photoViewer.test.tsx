import { Suspense } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import PhotosPage from '@/app/v2/photos/page';
import SitePage from '@/app/v2/sites/[slug]/page';
import { invalidate } from '@/app/v2/_lib/useApi';
import type { Photo, SiteDetail } from '@/lib/api/v1/types';

jest.mock('next/navigation', () => ({
  usePathname: () => '/v2/photos',
  useRouter: () => ({ back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock('@/app/v2/photos/AddPhotosSheet', () => ({ AddPhotosSheet: () => null }));
jest.mock('@/app/detail/[namesite]/SitePriority', () => () => null);
jest.mock('@/app/v2/_components/admin/lazy', () => ({
  AdminPhotoActions: jest.requireActual('@/app/v2/_components/admin/AdminPhotoActions').default,
  AdminSiteTools: () => null,
}));

const pond: Photo = {
  id: 1, kind: 'attachments', url: '/photos/pond.jpg', caption: 'Original pond caption',
  identifier: null, photographer: null, date: '2026-09-25', siteId: 7, siteName: 'Fixture Marsh',
  canEdit: true, isHidden: false,
};
const other: Photo = {
  ...pond, kind: 'homepage_image_uploads', url: '/photos/path.jpg', caption: 'Pond path',
  date: '2026-08-20', canEdit: false,
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function mockGallery() {
  let current = pond;
  const getPhotos = jest.fn(async () => json([current, other]));
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    if (url === '/api/v1/photos') return getPhotos();
    if (url === '/api/v1/me') return json({ role: 'steward' });
    if (url === '/api/site-images?id=1&kind=attachments' && init?.method === 'PATCH') {
      current = { ...pond, ...JSON.parse(String(init.body)), url: '/photos/updated-pond.jpg' };
      return json({ updated: true });
    }
    throw new Error('Unexpected photo request');
  });
  return getPhotos;
}

async function editPond(fields: { caption: string; date?: string }) {
  render(<PhotosPage />);
  fireEvent.click(await screen.findByRole('button', { name: /Open photo: Original pond caption/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit photo details' }));
  const editor = within(screen.getByRole('dialog', { name: 'Edit photo details' }));
  fireEvent.change(editor.getByLabelText('caption'), { target: { value: fields.caption } });
  if (fields.date) fireEvent.change(editor.getByLabelText('date'), { target: { value: fields.date } });
  fireEvent.click(editor.getByRole('button', { name: 'Save photo details' }));
}

beforeEach(() => {
  invalidate('');
  window.history.replaceState(null, '', '/v2/photos');
});
afterEach(() => jest.restoreAllMocks());

it('(V3-12 AT1) keeps the same photo open and reloads it when a saved date changes its order', async () => {
  const getPhotos = mockGallery();
  await editPond({ caption: 'Updated reeds', date: '2026-07-12' });

  const viewer = await screen.findByRole('dialog', { name: 'Photo 2 of 2' });
  expect(within(viewer).getByRole('img', { name: 'Updated reeds' })).toHaveAttribute('src', '/photos/updated-pond.jpg');
  expect(screen.queryByRole('dialog', { name: 'Edit photo details' })).not.toBeInTheDocument();
  expect(getPhotos).toHaveBeenCalledTimes(2);

  fireEvent.click(within(viewer).getByRole('button', { name: 'Previous photo' }));
  expect(within(viewer).getByRole('img', { name: 'Pond path' })).toBeVisible();
});

it('(V3-12 AT1) keeps the saved photo open if its new caption leaves the active search', async () => {
  window.history.replaceState(null, '', '/v2/photos?q=pond');
  mockGallery();
  await editPond({ caption: 'Reeds at dawn' });

  const viewer = await screen.findByRole('dialog', { name: 'Photo 1 of 1' });
  expect(within(viewer).getByRole('img', { name: 'Reeds at dawn' })).toHaveAttribute('src', '/photos/updated-pond.jpg');
  expect(within(viewer).getByRole('button', { name: 'Next photo' })).toBeDisabled();
  fireEvent.click(within(viewer).getByRole('button', { name: 'Close photo' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('(V3-12 AT1) keeps an open photo through a temporary global refresh failure', async () => {
  const getPhotos = mockGallery();
  getPhotos.mockResolvedValueOnce(json([pond, other]))
    .mockResolvedValueOnce(json({ error: 'The photos did not load.' }, 500));
  await editPond({ caption: 'Updated reeds' });

  expect(await screen.findByRole('alert')).toHaveTextContent('Photos did not load');
  const viewer = within(screen.getByRole('dialog', { name: 'Photo 1 of 2' }));
  expect(viewer.getByRole('img', { name: 'Original pond caption' })).toBeVisible();

  act(() => invalidate('photos'));
  expect(await viewer.findByRole('img', { name: 'Updated reeds' })).toBeVisible();
});

it.each([401, 403, 404])('(V3-12 AT2) keeps the global viewer closed after %i and a fresh read', async (status) => {
  const getPhotos = mockGallery();
  getPhotos.mockResolvedValueOnce(json([pond, other]))
    .mockResolvedValueOnce(json({ error: 'The photos did not load.' }, status));
  await editPond({ caption: 'Updated reeds' });

  const error = within(await screen.findByRole('alert'));
  expect(error.getByText('Photos did not load')).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Open photo:/ })).not.toBeInTheDocument();

  let finish!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => { finish = resolve; });
  getPhotos.mockImplementationOnce(() => pending);
  if (status === 401) {
    expect(error.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    act(() => invalidate('photos'));
  } else {
    fireEvent.click(error.getByRole('button', { name: 'Try again' }));
  }
  expect(getPhotos).toHaveBeenCalledTimes(3);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Open photo:/ })).not.toBeInTheDocument();

  await act(async () => {
    finish(json([{ ...pond, caption: 'Updated reeds' }, other]));
    await pending;
  });
  const tile = await screen.findByRole('button', { name: /Open photo: Updated reeds/ });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(tile);
  const viewer = within(await screen.findByRole('dialog', { name: 'Photo 1 of 2' }));
  expect(viewer.getByRole('img', { name: 'Updated reeds' })).toBeVisible();
});

it('(V3-12 AT2) clears the global selection when a fresh list no longer contains that photo', async () => {
  const getPhotos = mockGallery();
  getPhotos.mockResolvedValueOnce(json([pond, other])).mockResolvedValueOnce(json([other]));
  await editPond({ caption: 'Updated reeds' });

  expect(await screen.findByText('1 photo', { selector: 'p' })).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  act(() => invalidate('photos'));
  expect(await screen.findByRole('button', { name: /Open photo: Updated reeds/ })).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it.each([
  { status: 500, acceptance: 'AT1' },
  { status: 401, acceptance: 'AT2' },
  { status: 403, acceptance: 'AT2' },
  { status: 404, acceptance: 'AT2' },
])('(V3-12 $acceptance) handles a site photo read returning $status after saving details', async ({ status }) => {
  const site: SiteDetail = {
    id: 7, name: 'Fixture Marsh', slug: 'Fixture Marsh', county: null, isActive: true,
    lastInspection: null, daysSince: null, status: 'never', reportCount: 0, avgNaturalness: null,
    steward: null, areaType: null, hectares: null, center: null, links: [], aboutArea: null, naturalnessTrend: [],
  };
  const sitePath = `/api/v1/sites/${encodeURIComponent(site.slug)}`;
  const refreshed = { ...pond, caption: 'Refreshed site photo' };
  const sitePhotos = jest.fn(async () => json([refreshed]))
    .mockResolvedValueOnce(json([pond]))
    .mockResolvedValueOnce(json({ error: 'The photos did not load.' }, status));
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const { pathname } = new URL(String(input), 'https://app.test');
    if (pathname === `${sitePath}/photos`) return sitePhotos();
    if (pathname === sitePath) return json(site);
    if (pathname === '/api/v1/me') return json({ role: 'steward' });
    if (pathname === '/api/site-images' && init?.method === 'PATCH') return json({ updated: true });
    if (pathname === `${sitePath}/reports`) return json({ items: [], page: 1, pageSize: 20, total: 0 });
    return json([]);
  });
  const params = Promise.resolve({ slug: site.slug });
  await act(async () => {
    render(<Suspense fallback={null}><SitePage params={params} /></Suspense>);
  });
  fireEvent.click(screen.getByRole('tab', { name: 'Photos' }));
  fireEvent.click(await screen.findByRole('button', { name: /Open photo: Original pond caption/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit photo details' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save photo details' }));

  const error = await screen.findByRole('alert');
  expect(error).toHaveTextContent('Photos didn’t load.');
  expect(sitePhotos).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('dialog', { name: 'Edit photo details' })).not.toBeInTheDocument();
  const viewer = screen.queryByRole('dialog', { name: 'Photo 1 of 1' });
  if (status === 500) {
    expect(viewer).toBeVisible();
    act(() => invalidate(`site-photos:${site.slug}`));
    expect(await screen.findByRole('img', { name: refreshed.caption })).toBeVisible();
    return;
  }

  expect(viewer).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Open photo:/ })).not.toBeInTheDocument();

  let finish!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => { finish = resolve; });
  sitePhotos.mockImplementationOnce(() => pending);
  fireEvent.click(within(error).getByRole('button', { name: 'Try again' }));
  expect(sitePhotos).toHaveBeenCalledTimes(3);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Open photo:/ })).not.toBeInTheDocument();

  await act(async () => {
    finish(json([refreshed]));
    await pending;
  });
  const tile = await screen.findByRole('button', { name: `Open photo: ${refreshed.caption}` });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(tile);
  expect(await screen.findByRole('img', { name: refreshed.caption })).toBeVisible();
});
