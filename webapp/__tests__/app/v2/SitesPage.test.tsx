import { act, render, screen } from '@testing-library/react';
import SitesPage from '@/app/v2/sites/page';

jest.mock('next/navigation', () => ({
  usePathname: () => '/v2/sites',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

jest.mock('@/app/v2/_components/sites/SitesList', () => ({
  __esModule: true,
  default: () => null,
  SitesSkeleton: () => null,
}));

beforeEach(() => window.history.replaceState(null, '', '/v2/sites'));

it('announces a successful submission and removes the flag without losing the filters (#362)', () => {
  jest.useFakeTimers();
  try {
    window.history.replaceState(null, '', '/v2/sites?submitted=true&q=Duck+Lake');
    render(<SitesPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Report submitted.');
    expect(window.location.search).toBe('?q=Duck+Lake');

    act(() => jest.advanceTimersByTime(4000));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  } finally {
    jest.useRealTimers();
  }
});

it('shows no confirmation on a normal visit to the Sites tab (#362)', () => {
  render(<SitesPage />);

  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});
