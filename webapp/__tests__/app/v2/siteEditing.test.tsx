import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteSheet } from '@/app/v2/_components/admin/SiteSheet';
import SapaaAbout from '@/app/v2/_components/site/SapaaAbout';
import { useApi } from '@/app/v2/_lib/useApi';
import { EMPTY_SITE_ABOUT, getDefaultSiteAbout } from '@/lib/sapaa/siteInfo';
import { createSite, findSitesWithName, updateSite } from '@/utils/supabase/sites';

jest.mock('@/app/v2/_lib/useApi', () => ({ useApi: jest.fn() }));
jest.mock('@/lib/api/v1/client', () => ({ api: { site: jest.fn() } }));
jest.mock('@/utils/supabase/sites', () => ({
  createSite: jest.fn(), findSitesWithName: jest.fn().mockResolvedValue([]), updateSite: jest.fn(),
}));

const siteName = 'Riverlot 56 (NA)';
const siteWithoutBundledContent = 'F006 Test Site Without Bundled Content';
const bundled = getDefaultSiteAbout(siteName, true)!;
const onClose = jest.fn();
const onSaved = jest.fn();

function mockReads(aboutArea: ReturnType<typeof getDefaultSiteAbout> = null, name = siteName) {
  const reads: Record<string, unknown> = {
    'admin:all-sites': [{ id: 7, namesite: name, ab_county: 1, is_active: true }],
    'admin:archived-sites': [],
    'admin:counties': [{ id: 1, county: 'Old County' }, { id: 2, county: 'New County' }],
    'admin:areas': [],
    'admin:site-suggestions': [],
    [`site:${name}`]: { id: 7, hectares: 100, aboutArea },
  };
  jest.mocked(useApi).mockImplementation((key) => ({
    data: key ? reads[key] : undefined,
    error: null,
    loading: false,
    refreshing: false,
    refetch: jest.fn(),
  }) as ReturnType<typeof useApi>);
}

const originalResizeObserver = global.ResizeObserver;
beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterAll(() => {
  global.ResizeObserver = originalResizeObserver;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockReads();
});

it('(F006 AT3, F006 AT4) saves a county change without copying the bundled content', async () => {
  const user = userEvent.setup();
  jest.mocked(updateSite).mockResolvedValueOnce({ ok: true });
  render(<SiteSheet open siteId={7} onClose={onClose} onSaved={onSaved} />);
  const county = screen.getByRole('combobox', { name: 'County' });
  expect(county).toHaveDisplayValue('Old County');
  await user.selectOptions(county, 'New County');
  await user.click(screen.getByRole('button', { name: 'Save site' }));
  expect(updateSite).toHaveBeenCalledWith(7, siteName, 2, null, { isActive: undefined, aboutArea: undefined });
  expect(onSaved).toHaveBeenCalledWith({ name: siteName });
});

it('(F006 AT3, F006 AT4) shows a rejected save and keeps the draft available for retry', async () => {
  const user = userEvent.setup();
  jest.mocked(updateSite).mockResolvedValueOnce({ ok: false, error: 'The site was not saved.' });
  render(<SiteSheet open siteId={7} onClose={onClose} onSaved={onSaved} />);
  await user.selectOptions(screen.getByRole('combobox', { name: 'County' }), 'New County');
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'New description' } });
  await user.click(screen.getByRole('button', { name: 'Save site' }));
  expect(screen.getByRole('alert')).toHaveTextContent('The site was not saved.');
  expect(screen.getByLabelText('Description')).toHaveValue('New description');
  expect(onSaved).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});

it('(F006 AT4) starts with the bundled content and displays saved highlights and source after clearing the description', async () => {
  const user = userEvent.setup();
  jest.mocked(updateSite).mockResolvedValueOnce({ ok: true });
  const { unmount } = render(<SiteSheet open siteId={7} onClose={onClose} onSaved={onSaved} />);
  expect(screen.getByLabelText('Description')).toHaveValue(bundled.summary);
  expect(screen.getByLabelText('Source link')).toHaveValue(bundled.sourceUrl);
  await user.clear(screen.getByLabelText('Description'));
  fireEvent.change(screen.getByLabelText('Highlight 1', { exact: true }), { target: { value: 'Use the west gate.' } });
  fireEvent.change(screen.getByLabelText('Source link'), { target: { value: 'https://example.org/site' } });
  await user.click(screen.getByRole('button', { name: 'Save site' }));
  const saved = jest.mocked(updateSite).mock.calls[0][4]?.aboutArea;
  expect(saved).toMatchObject({ summary: '', sourceUrl: 'https://example.org/site' });
  unmount();
  render(<SapaaAbout siteName={siteName} aboutArea={saved ?? null} />);
  expect(screen.queryByText(bundled.summary)).not.toBeInTheDocument();
  expect(screen.getByText('Use the west gate.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Read more on example.org/ })).toHaveAttribute('href', 'https://example.org/site');
});

it('(F006 AT4, #689) caps the new name and saves the supplied content', async () => {
  const user = userEvent.setup();
  jest.mocked(createSite).mockResolvedValueOnce({ ok: true });
  render(<SiteSheet open onClose={onClose} onSaved={onSaved} />);
  expect(screen.getByLabelText('Description')).toHaveValue('');
  const siteNameInput = screen.getByLabelText(/Site name/);
  expect(siteNameInput).toHaveAttribute('maxlength', '200');
  fireEvent.change(siteNameInput, { target: { value: 'New Site' } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'The entrance is on the east side.' } });
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  await waitFor(() => expect(createSite).toHaveBeenCalledWith('New Site', null, null, {
    ...EMPTY_SITE_ABOUT, summary: 'The entrance is on the east side.',
  }));
});

it('(#689) keeps an existing long site name and its address when editing the county', async () => {
  const name = 'A'.repeat(201);
  const savedName = ` ${name} `;
  mockReads(null, savedName);
  jest.mocked(updateSite).mockResolvedValueOnce({ ok: true });
  render(<SiteSheet open siteId={7} onClose={onClose} onSaved={onSaved} />);
  const siteNameInput = screen.getByLabelText(/Site name/);
  expect(siteNameInput).toHaveValue(savedName);
  expect(siteNameInput).toHaveAttribute('maxlength', '200');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'County' }), 'New County');
  await userEvent.click(screen.getByRole('button', { name: 'Save site' }));
  expect(updateSite).toHaveBeenCalledWith(7, name, 2, null, { isActive: undefined, aboutArea: undefined });
  expect(onSaved).toHaveBeenCalledWith({ name: savedName });
});

it('(F006 AT4) leaves About this area unset when editing only the county of a site without bundled content', async () => {
  const user = userEvent.setup();
  mockReads(null, siteWithoutBundledContent);
  jest.mocked(updateSite).mockResolvedValueOnce({ ok: true });
  render(<SiteSheet open siteId={7} onClose={onClose} onSaved={onSaved} />);
  expect(screen.getByLabelText('Description')).toHaveValue('');
  await user.selectOptions(screen.getByRole('combobox', { name: 'County' }), 'New County');
  await user.click(screen.getByRole('button', { name: 'Save site' }));
  expect(updateSite).toHaveBeenCalledWith(7, siteWithoutBundledContent, 2, null, {
    isActive: undefined, aboutArea: undefined,
  });
});

it.each([siteWithoutBundledContent, siteName])('(F006 AT4) uses the default content for a blank new site named %s', async (name) => {
  const user = userEvent.setup();
  jest.mocked(createSite).mockResolvedValueOnce({ ok: true });
  const { unmount } = render(<SiteSheet open onClose={onClose} onSaved={onSaved} />);
  fireEvent.change(screen.getByLabelText(/Site name/), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: '   ' } });
  await user.click(screen.getByRole('button', { name: 'Add highlight' }));
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  expect(createSite).toHaveBeenCalledWith(name, null, null, undefined);
  const saved = jest.mocked(createSite).mock.calls[0][3];

  unmount();
  render(<SapaaAbout siteName={name} aboutArea={saved ?? null} />);
  if (name === siteName) {
    expect(screen.getByRole('heading', { name: 'About this area' })).toBeInTheDocument();
  } else {
    expect(screen.getByText(/website has no page for this site yet/)).toBeInTheDocument();
  }
});

it('(F006 AT4) saves an explicit clear of the last field as empty content', async () => {
  const user = userEvent.setup();
  mockReads({ ...EMPTY_SITE_ABOUT, summary: 'Saved description' });
  jest.mocked(updateSite).mockResolvedValueOnce({ ok: true });
  render(<SiteSheet open siteId={7} onClose={onClose} onSaved={onSaved} />);
  await user.clear(screen.getByLabelText('Description'));
  await user.click(screen.getByRole('button', { name: 'Save site' }));
  expect(updateSite).toHaveBeenCalledWith(7, siteName, 1, null, {
    isActive: undefined, aboutArea: EMPTY_SITE_ABOUT,
  });
});

it('keeps the current site name warning when an earlier check finishes late (#553)', async () => {
  let finishEarlierCheck!: (matches: string[]) => void;
  jest.mocked(findSitesWithName)
    .mockReturnValueOnce(new Promise((resolve) => { finishEarlierCheck = resolve; }))
    .mockResolvedValueOnce(['Prairie QA Site']);
  render(<SiteSheet open onClose={onClose} onSaved={onSaved} />);

  const name = screen.getByLabelText(/Site name/);
  fireEvent.change(name, { target: { value: 'Bilby NA' } });
  fireEvent.blur(name);
  fireEvent.change(name, { target: { value: 'Prairie QA Site' } });
  fireEvent.blur(name);
  expect(await screen.findByText(/A site named “Prairie QA Site”/)).toBeInTheDocument();
  await act(async () => finishEarlierCheck(['Bilby NA']));

  expect(screen.queryByText(/A site named “Bilby NA”/)).not.toBeInTheDocument();
  expect(screen.getByText(/A site named “Prairie QA Site”/)).toBeInTheDocument();
});
