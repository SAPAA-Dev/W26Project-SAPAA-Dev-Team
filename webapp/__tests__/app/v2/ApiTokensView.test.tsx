import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ApiTokensView from '@/app/v2/_components/admin/ApiTokensView';
import { useIsAdmin } from '@/app/v2/_components/admin/shared';
import { ApiError, api } from '@/lib/api/v1/client';
import type { ApiToken } from '@/lib/api/v1/types';

const mockRefetch = jest.fn();
jest.mock('next/navigation', () => ({ usePathname: () => '/v2/admin/api-tokens', useSearchParams: () => new URLSearchParams() }));
let mockRole = 'admin';
jest.mock('@/app/v2/_lib/useApi', () => ({
  invalidate: jest.fn(),
  useApi: (key: string | null, fetcher: () => Promise<unknown>) => {
    const { useEffect, useState } = jest.requireActual('react');
    const [data, setData] = useState();
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
      if (key && key !== 'me') void fetcher().then(setData);
    }, [key, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
    const refetch = () => {
      mockRefetch();
      setAttempt((count: number) => count + 1);
    };
    return { data: key === 'me' ? { role: mockRole } : key ? data : undefined, error: null, loading: !data, refetch };
  },
}));
jest.mock('@/app/v2/_components/admin/shared', () => ({
  ...jest.requireActual('@/app/v2/_components/admin/shared'),
  useIsAdmin: jest.fn(),
  toast: jest.fn(),
}));
jest.mock('@/lib/api/v1/client', () => ({
  ApiError: class ApiError extends Error {
    constructor(public status: number, message: string) {
      super(message);
    }
  },
  api: { me: jest.fn(), apiTokens: jest.fn(), createApiToken: jest.fn(), revokeApiToken: jest.fn() },
}));

const FUTURE = '2099-06-15T12:00:00Z';
const token = (over: Partial<ApiToken> = {}): ApiToken => ({
  id: 1,
  name: 'Visualization group',
  createdAt: '2026-11-01T00:00:00Z',
  expiresAt: FUTURE,
  lastUsedAt: null,
  revokedAt: null,
  ...over,
});
const edmontonToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' }).format(new Date());
const inDays = (days: number) => {
  const date = new Date(`${edmontonToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const SECRET = 'sapaa_pat_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';

beforeEach(() => {
  jest.clearAllMocks();
  mockRole = 'admin';
  (useIsAdmin as jest.Mock).mockReturnValue(true);
  (api.apiTokens as jest.Mock).mockResolvedValue([]);
});

function create(name: string) {
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Create token' }));
}

it('(6.0.2 AT1) shows the token once with a Copy button and a note, and sends the name and expiry date', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
  (api.createApiToken as jest.Mock).mockResolvedValue({ token: SECRET, apiToken: token() });
  render(<ApiTokensView />);
  await screen.findByText('No tokens yet');

  fireEvent.change(screen.getByLabelText(/^Expires on/), { target: { value: inDays(30) } });
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: '  Visualization group ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create token' }));

  expect(await screen.findByTestId('api-token-value')).toHaveTextContent(SECRET);
  expect(api.createApiToken).toHaveBeenCalledWith({ name: 'Visualization group', expiresAt: inDays(30) });
  expect(screen.getByText(/only time the token is shown/)).toBeInTheDocument();
  expect(mockRefetch).toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(SECRET));
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
});

it('(6.0.2 AT1) removes the first token from the page when another is created, and on leaving the page', async () => {
  (api.createApiToken as jest.Mock)
    .mockResolvedValueOnce({ token: SECRET, apiToken: token() })
    .mockResolvedValueOnce({ token: `${SECRET}-second`, apiToken: token({ id: 2, name: 'Second' }) });
  const view = render(<ApiTokensView />);
  await screen.findByText('No tokens yet');
  create('First');
  expect(await screen.findByTestId('api-token-value')).toHaveTextContent(`${SECRET}`);

  create('Second');
  await waitFor(() => expect(screen.getByTestId('api-token-value')).toHaveTextContent(`${SECRET}-second`));
  expect(screen.queryByText(SECRET)).not.toBeInTheDocument();

  view.unmount();
  render(<ApiTokensView />);
  await screen.findByText('No tokens yet');
  expect(screen.queryByTestId('api-token-value')).not.toBeInTheDocument();
});

it('(6.0.2 AT1) refuses an expiry date past one year without calling the server', async () => {
  render(<ApiTokensView />);
  await screen.findByText('No tokens yet');
  fireEvent.change(screen.getByLabelText(/^Expires on/), { target: { value: inDays(400) } });
  create('Visualization group');

  expect(await screen.findByText('Pick an expiry date within the next year.')).toBeInTheDocument();
  expect(api.createApiToken).not.toHaveBeenCalled();
  expect(screen.queryByTestId('api-token-value')).not.toBeInTheDocument();
});

it('(6.0.2 AT1) refuses an empty name without calling the server and shows no token', async () => {
  render(<ApiTokensView />);
  await screen.findByText('No tokens yet');
  create('   ');

  expect(await screen.findByText('Give the token a name.')).toBeInTheDocument();
  expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true');
  expect(api.createApiToken).not.toHaveBeenCalled();
  expect(screen.queryByTestId('api-token-value')).not.toBeInTheDocument();
});

it('(6.0.2 AT1) shows the server message on a 400 and shows no token', async () => {
  (api.createApiToken as jest.Mock).mockRejectedValue(new ApiError(400, 'Pick an expiry date within the next year.'));
  render(<ApiTokensView />);
  await screen.findByText('No tokens yet');
  create('Visualization group');

  expect(await screen.findByRole('alert')).toHaveTextContent('Pick an expiry date within the next year.');
  expect(screen.queryByTestId('api-token-value')).not.toBeInTheDocument();
  expect(screen.getByLabelText(/^Name/)).toHaveValue('Visualization group');
  expect(mockRefetch).not.toHaveBeenCalled();
});

it('(6.0.2 AT6) lists name, expiry, last used, "Never used" and the status of every token', async () => {
  (api.apiTokens as jest.Mock).mockResolvedValue([
    token({ id: 1, name: 'Used token', lastUsedAt: '2026-11-05T20:12:00Z' }),
    token({ id: 2, name: 'Fresh token' }),
    token({ id: 3, name: 'Old token', expiresAt: '2020-01-01T06:59:59Z' }),
    token({ id: 4, name: 'Gone token', revokedAt: '2026-11-06T00:00:00Z' }),
  ]);
  render(<ApiTokensView />);

  const rows = (await screen.findAllByRole('listitem')).filter((row) => within(row).queryByText(/^(Active|Expired|Revoked)$/));
  expect(rows).toHaveLength(4);
  const [used, fresh, old, gone] = rows;
  expect(within(used).getByText(/Last used Nov [56], 2026/)).toBeInTheDocument();
  expect(within(used).getByText(/Expires Jun 15, 2099 \(Edmonton\)/)).toBeInTheDocument();
  expect(within(used).getByText('Active')).toBeInTheDocument();
  expect(within(fresh).getByText(/Never used/)).toBeInTheDocument();
  expect(within(old).getByText('Expired')).toHaveClass('bg-[var(--surface)]');
  expect(within(gone).getByText('Revoked')).toHaveClass('bg-[var(--surface)]');
  // Only an active token can be revoked.
  expect(screen.getByRole('button', { name: 'Revoke Used token' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Revoke Fresh token' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Revoke Old token' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Revoke Gone token' })).not.toBeInTheDocument();
});

it('(6.0.2 AT6) shows the Edmonton calendar date of an expiry that is the next day in UTC', async () => {
  (api.apiTokens as jest.Mock).mockResolvedValue([token({ expiresAt: '2027-01-01T04:00:00.000Z' })]);
  render(<ApiTokensView />);

  expect(await screen.findByText(/Expires Dec 31, 2026 \(Edmonton\)/)).toBeInTheDocument();
});

it('(6.0.2 AT6) asks first, then revokes the token and shows it as Revoked', async () => {
  (api.apiTokens as jest.Mock)
    .mockResolvedValueOnce([token()])
    .mockResolvedValue([token({ revokedAt: '2026-11-07T00:00:00Z' })]);
  (api.revokeApiToken as jest.Mock).mockResolvedValue({ id: 1 });
  render(<ApiTokensView />);

  fireEvent.click(await screen.findByRole('button', { name: 'Revoke Visualization group' }));
  expect(api.revokeApiToken).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole('button', { name: 'Revoke token' }));

  await waitFor(() => expect(api.revokeApiToken).toHaveBeenCalledWith(1));
  await waitFor(() => expect(mockRefetch).toHaveBeenCalled());
  expect(await screen.findByText('Revoked')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Revoke Visualization group' })).not.toBeInTheDocument();
});

it('(6.0.2 AT6) shows the error when the revoke fails and the row stays Active', async () => {
  (api.apiTokens as jest.Mock).mockResolvedValue([token()]);
  (api.revokeApiToken as jest.Mock).mockRejectedValue(new ApiError(404, 'Token not found.'));
  render(<ApiTokensView />);

  fireEvent.click(await screen.findByRole('button', { name: 'Revoke Visualization group' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Revoke token' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Token not found.');
  expect(screen.getByText('Active')).toBeInTheDocument();
  expect(mockRefetch).not.toHaveBeenCalled();
});

it('(6.0.2 AT7) shows a Steward no form and no list, and does not ask for the tokens', async () => {
  mockRole = 'steward';
  (useIsAdmin as jest.Mock).mockReturnValue(false);
  render(<ApiTokensView />);
  expect(await screen.findByText('Only admins manage API tokens')).toBeInTheDocument();

  expect(screen.queryByRole('button', { name: 'Create token' })).not.toBeInTheDocument();
  expect(screen.queryByText('Your tokens')).not.toBeInTheDocument();
  expect(api.apiTokens).not.toHaveBeenCalled();
});

it('(6.0.2 AT7) shows an Admin the form and asks for the tokens', async () => {
  render(<ApiTokensView />);
  expect(await screen.findByRole('button', { name: 'Create token' })).toBeInTheDocument();
  expect(api.apiTokens).toHaveBeenCalledTimes(1);
});

describe('expiry date limits', () => {
  // 03:00 UTC on Nov 8 is still the evening of Nov 7 in Edmonton, so a device in UTC would be one day ahead.
  const NOT_YET_NOV_8_IN_EDMONTON = new Date('2026-11-08T03:00:00Z');
  const everyTimer = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'nextTick', 'queueMicrotask'] as const;

  beforeEach(() => jest.useFakeTimers({ now: NOT_YET_NOV_8_IN_EDMONTON, doNotFake: [...everyTimer] }));
  afterEach(() => jest.useRealTimers());

  it('(6.0.2 AT1) sets the earliest and latest date from today in Edmonton, not from the device', async () => {
    render(<ApiTokensView />);
    await screen.findByText('No tokens yet');

    const input = screen.getByLabelText(/^Expires on/);
    expect(input).toHaveAttribute('min', '2026-11-08');
    expect(input).toHaveAttribute('max', '2027-11-07');
    expect(input).toHaveValue('2027-02-05');
  });

  it('(6.0.2 AT1) accepts tomorrow in Edmonton and refuses today', async () => {
    (api.createApiToken as jest.Mock).mockResolvedValue({ token: SECRET, apiToken: token() });
    render(<ApiTokensView />);
    await screen.findByText('No tokens yet');

    fireEvent.change(screen.getByLabelText(/^Expires on/), { target: { value: '2026-11-07' } });
    create('Visualization group');
    expect(await screen.findByText('Pick an expiry date within the next year.')).toBeInTheDocument();
    expect(api.createApiToken).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^Expires on/), { target: { value: '2026-11-08' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create token' }));
    await waitFor(() => expect(api.createApiToken).toHaveBeenCalledWith({ name: 'Visualization group', expiresAt: '2026-11-08' }));
  });
});
