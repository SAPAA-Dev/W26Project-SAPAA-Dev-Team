import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SitePhotoCleanupButton from '@/components/admin/SitePhotoCleanupButton';
import { retrySitePhotoCleanup } from '@/utils/supabase/sites';

jest.mock('@/utils/supabase/sites', () => ({ retrySitePhotoCleanup: jest.fn() }));

describe('site photo cleanup retry (US 2.0.4)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('announces completion and prevents duplicate requests (2.0.4 AT3)', async () => {
    jest.mocked(retrySitePhotoCleanup).mockResolvedValue({ removed: 2, pending: 0 });
    const onComplete = jest.fn();
    render(<SitePhotoCleanupButton onComplete={onComplete} />);
    const button = screen.getByRole('button', { name: 'Retry photo cleanup' });
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(await screen.findByRole('status')).toHaveTextContent('Photo cleanup is complete.');
    expect(button).toBeEnabled();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('keeps retry available after a partial batch (2.0.4 AT3)', async () => {
    jest.mocked(retrySitePhotoCleanup).mockResolvedValue({ removed: 100, pending: 2 });
    const onComplete = jest.fn();
    render(<SitePhotoCleanupButton onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry photo cleanup' }));
    expect(await screen.findByRole('status')).toHaveTextContent('100 photos cleaned up. 2 still pending.');
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('announces a failure and permits another attempt (2.0.4 AT4)', async () => {
    jest.mocked(retrySitePhotoCleanup).mockRejectedValueOnce(new Error('Storage failed'))
      .mockResolvedValueOnce({ removed: 1, pending: 0 });
    const onComplete = jest.fn();
    render(<SitePhotoCleanupButton onComplete={onComplete} />);
    const button = screen.getByRole('button', { name: 'Retry photo cleanup' });
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Photo cleanup could not finish.');
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(await screen.findByRole('status')).toHaveTextContent('Photo cleanup is complete.');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
