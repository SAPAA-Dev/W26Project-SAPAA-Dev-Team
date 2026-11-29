import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PdfExportModal from '@/components/PdfExportModal';
import { getQuestionsOnline } from '@/utils/supabase/forms';
import { type FormResponse } from '@/utils/supabase/reports';
import { fetchFormQuestions } from '@/utils/form-actions';

// Mock lucide-react icons to simple spans
jest.mock('lucide-react', () => {
  const icons = [
    'X', 'Download', 'Loader2', 'FileText', 'Calendar', 'Image',
    'Settings', 'ChevronDown', 'ChevronUp', 'CheckSquare', 'Square', 'MinusSquare',
    'AlertCircle', 'Sparkles', 'MapPin', 'Search',
  ];
  const mocks: Record<string, React.FC<{ className?: string }>> = {};
  icons.forEach((name) => {
    mocks[name] = ({ className }: { className?: string }) =>
      React.createElement('span', { 'data-testid': `icon-${name}`, className });
  });
  return mocks;
});

jest.mock('@/utils/supabase/forms', () => ({
  getQuestionsOnline: jest.fn(),
}));
// Every form question, inactive ones too, as the form editor reads them (F011).
jest.mock('@/utils/form-actions', () => ({ fetchFormQuestions: jest.fn().mockResolvedValue([]) }));

const mockFormQuestions = [
  {
    id: 1,
    title: 'Vegetation',
    text: null,
    sectionTitle: 'Flora',
    section: 1,
    formorder: 1,
    question_type: 'text',
    is_required: false,
    answers: [],
  },
  {
    id: 3,
    title: 'Flowers',
    text: null,
    sectionTitle: 'Flora',
    section: 1,
    formorder: 2,
    question_type: 'text',
    is_required: false,
    answers: [],
  },
  {
    id: 2,
    title: 'Wildlife',
    text: null,
    sectionTitle: 'Fauna',
    section: 2,
    formorder: 3,
    question_type: 'text',
    is_required: false,
    answers: [],
  },
];

const mockInspections: FormResponse[] = [
  {
    id: 1,
    user_id: 'u1',
    created_at: '2024-06-15T10:00:00Z',
    inspection_date: '2024-06-15',
    inspection_no: 'INS-001',
    naturalness_score: '3.5',
    naturalness_details: 'Good habitat',
    steward: 'Jane',
    answers: [
      {
        question_id: 1,
        question_text: 'Vegetation',
        obs_value: 'Healthy',
        obs_comm: null,
        section_id: 1,
        section_title: 'Flora',
      },
      {
        question_id: 2,
        question_text: 'Wildlife',
        obs_value: 'Present',
        obs_comm: null,
        section_id: 2,
        section_title: 'Fauna',
      },
    ],
  },
  {
    id: 2,
    user_id: 'u2',
    created_at: '2023-12-01T10:00:00Z',
    inspection_date: '2023-12-01',
    inspection_no: 'INS-002',
    naturalness_score: '2.0',
    naturalness_details: null,
    steward: null,
    answers: [
      {
        question_id: 1,
        question_text: 'Vegetation',
        obs_value: '',
        obs_comm: null,
        section_id: 1,
        section_title: 'Flora',
      },
    ],
  },
];

describe('PdfExportModal', () => {
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (getQuestionsOnline as jest.Mock).mockResolvedValue(mockFormQuestions);
  });

  // ── Rendering ──

  it('(F8 AT1) opens a named modal and returns focus after Escape and a controlled close', async () => {
    const user = userEvent.setup();
    function ExportForm() {
      const [open, setOpen] = React.useState(false);
      return <>
        <button onClick={() => setOpen(true)}>Open export</button>
        <PdfExportModal open={open} onClose={() => setOpen(false)} mode="site" />
      </>;
    }
    const { unmount } = render(<ExportForm />);
    const trigger = screen.getByRole('button', { name: 'Open export' });
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Export PDF Report' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close PDF export' })).toHaveFocus();
    const showModal = jest.spyOn(dialog as HTMLDialogElement, 'showModal');
    fireEvent(dialog, new Event('close'));
    expect(showModal).not.toHaveBeenCalled();
    expect(dialog).toBeVisible();
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Close PDF export' }));
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    unmount();
    expect(document.documentElement.style.overflow).not.toBe('hidden');
  });

  it('(F8 AT1) reopens after repeated Escape even if the export fails before close is delivered', async () => {
    const user = userEvent.setup();
    let finishRequest!: (value: unknown) => void;
    global.fetch = jest.fn(() => new Promise((resolve) => { finishRequest = resolve; })) as jest.Mock;
    render(<PdfExportModal open onClose={onClose} mode="single" responseId={1} />);
    await user.click(screen.getByRole('button', { name: 'Export PDF' }));
    const dialog = screen.getByRole('dialog');
    const cancel = new Event('cancel', { bubbles: false, cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(screen.getByRole('button', { name: 'Close PDF export' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Close PDF export' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent(dialog, new Event('cancel'));
    (dialog as HTMLDialogElement).close();
    finishRequest({ ok: false, json: async () => ({ error: 'Try again.' }) });
    await screen.findByText('Try again.');
    fireEvent(dialog, new Event('close'));

    expect(dialog).toHaveAttribute('open');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('Try again.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Export PDF' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Close PDF export' })).toBeEnabled();
    (dialog as HTMLDialogElement).close();
    fireEvent(dialog, new Event('close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('returns null when open is false', () => {
    const { container } = render(
      <PdfExportModal open={false} onClose={onClose} mode="site" />
    );
    expect(container.firstChild).toBeNull();
  });

  it('(#371 AT2) keeps the PDF dialog field colours inside the night theme', () => {
    render(
      <div className="v2" data-theme="night">
        <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Elk Island" />
      </div>
    );
    expect(screen.getByText('Export PDF Report')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Export PDF Report' })).toHaveClass('classic-surface');
    expect(screen.getByText(/Elk Island/)).toBeInTheDocument();
  });

  it('opens in the native modal layer above the Site page panels and tab bar', () => {
    const showModal = jest.spyOn(HTMLDialogElement.prototype, 'showModal');
    const close = jest.spyOn(HTMLDialogElement.prototype, 'close');
    const opener = document.createElement('button');
    opener.textContent = 'Open export';
    document.body.appendChild(opener);
    opener.focus();
    try {
      const view = render(<PdfExportModal open={false} onClose={onClose} mode="site" siteName="Test" />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(showModal).not.toHaveBeenCalled();

      view.rerender(<PdfExportModal open onClose={onClose} mode="site" siteName="Test" />);
      const dialog = screen.getByRole('dialog', { name: 'Export PDF Report' });
      expect(dialog).toBeInstanceOf(HTMLDialogElement);
      expect(showModal).toHaveBeenCalledTimes(1);
      expect(dialog).toHaveAttribute('open');

      fireEvent(dialog, new Event('cancel', { cancelable: true }));
      expect(onClose).toHaveBeenCalledTimes(1);
      view.rerender(<PdfExportModal open={false} onClose={onClose} mode="site" siteName="Test" />);
      expect(close).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
    } finally {
      showModal.mockRestore();
      close.mockRestore();
      opener.remove();
    }
  });

  it('ignores a queued close event after Strict Mode reopens the dialog (#366)', () => {
    render(
      <PdfExportModal open onClose={onClose} mode="multi-site" siteNames={['Site A', 'Site B']} />,
      { reactStrictMode: true },
    );
    const dialog = screen.getByRole('dialog', { name: 'Export PDF Report' });

    fireEvent(dialog, new Event('close'));

    expect(dialog).toHaveAttribute('open');
    expect(onClose).not.toHaveBeenCalled();

    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reopens the native dialog if it closes while an export is pending', () => {
    const showModal = jest.spyOn(HTMLDialogElement.prototype, 'showModal');
    global.fetch = jest.fn(() => new Promise<Response>(() => {}));
    try {
      render(<PdfExportModal open onClose={onClose} mode="site" siteName="Test" inspections={mockInspections} />);
      fireEvent.click(screen.getByRole('button', { name: 'Export PDF' }));
      const dialog = screen.getByRole('dialog', { name: 'Export PDF Report' });
      expect(showModal).toHaveBeenCalledTimes(1);

      dialog.removeAttribute('open');
      fireEvent(dialog, new Event('close'));

      expect(showModal).toHaveBeenCalledTimes(2);
      expect(dialog).toHaveAttribute('open');
      expect(onClose).not.toHaveBeenCalled();
    } finally {
      showModal.mockRestore();
    }
  });

  it('reaches both footer buttons by keyboard and keeps them available after an export error', async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false, status: 500, json: async () => ({ error: 'Export test failure' }),
    });
    render(<PdfExportModal open onClose={onClose} mode="site" siteName="Test" inspections={mockInspections} />);

    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const exportButton = screen.getByRole('button', { name: 'Export PDF' });
    const advanced = screen.getByRole('button', { name: /Advanced Options/i });
    advanced.focus();
    await user.tab();
    expect(cancel).toHaveFocus();
    expect(cancel).toBeVisible();
    await user.tab();
    expect(exportButton).toHaveFocus();
    expect(exportButton).toBeVisible();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Export test failure')).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
    expect(exportButton).toBeEnabled();
    await user.tab({ shift: true });
    expect(cancel).toHaveFocus();
    await user.keyboard(' ');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('displays correct mode label for single mode', () => {
    render(
      <PdfExportModal open={true} onClose={onClose} mode="single" responseId={42} />
    );
    expect(screen.getByText('Single Inspection')).toBeInTheDocument();
  });

  it('displays correct mode label for multi-site mode', () => {
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="multi-site"
        siteNames={['A', 'B', 'C']}
      />
    );
    expect(screen.getByText('3 of 3 Sites')).toBeInTheDocument();
  });

  it('shows preview count for site mode', () => {
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={mockInspections}
      />
    );
    expect(screen.getByText('2 inspections')).toBeInTheDocument();
  });

  it('shows "1 inspection" for single mode', () => {
    render(
      <PdfExportModal open={true} onClose={onClose} mode="single" responseId={1} />
    );
    expect(screen.getByText('1 inspection')).toBeInTheDocument();
  });

  // ── Quick Options ──

  it('renders all quick option buttons', () => {
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );
    expect(screen.getByText('Include Images')).toBeInTheDocument();
    expect(screen.getByText('Cover Page')).toBeInTheDocument();
    expect(screen.getByText('Score Summary')).toBeInTheDocument();
    expect(screen.getByText('Empty Answers')).toBeInTheDocument();
  });

  it('toggles Include Images option', async () => {
    const user = userEvent.setup();
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );

    // Initially off
    expect(screen.getByText('Off')).toBeInTheDocument();

    // Click to enable
    await user.click(screen.getByText('Include Images'));
    expect(screen.getByText(/Max 5\/inspection/)).toBeInTheDocument();
  });

  it.each([
    ['Score Summary', true],
    ['Cover Page', true],
    ['Include Images', false],
    ['Empty Answers', false],
  ])('(F27 AT1) changes the pressed state of %s and keeps its name', async (name, initiallyPressed) => {
    const user = userEvent.setup();
    render(<PdfExportModal open onClose={onClose} mode="single" responseId={1} />);

    const option = screen.getByRole('button', { name, pressed: initiallyPressed });
    expect(option).toHaveAttribute('type', 'button');
    option.focus();
    await user.keyboard('[Space]');
    expect(screen.getByRole('button', { name, pressed: !initiallyPressed })).toBe(option);
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name, pressed: initiallyPressed })).toBe(option);
  });

  it('(F27 AT2) reports when Quick Options is collapsed or expanded by keyboard', async () => {
    const user = userEvent.setup();
    render(<PdfExportModal open onClose={onClose} mode="single" responseId={1} />);

    const quickOptions = screen.getByRole('button', { name: 'Quick Options', expanded: true });
    expect(quickOptions).toHaveAttribute('type', 'button');
    await user.tab();
    expect(quickOptions).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(quickOptions).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Include Images' })).not.toBeInTheDocument();
    await user.keyboard('[Space]');
    expect(quickOptions).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Include Images' })).toBeVisible();
  });

  it('(F27 AT1) reports whether each site is selected', async () => {
    const user = userEvent.setup();
    render(<PdfExportModal open onClose={onClose} mode="multi-site" siteNames={['Site A', 'Site B']} />);

    const firstSite = screen.getByRole('button', { name: 'Site A', pressed: true });
    const otherSite = screen.getByRole('button', { name: 'Site B', pressed: true });
    expect(firstSite).toHaveAttribute('type', 'button');
    await user.click(firstSite);
    expect(firstSite).toHaveAttribute('aria-pressed', 'false');
    expect(otherSite).toHaveAttribute('aria-pressed', 'true');
    await user.click(firstSite);
    expect(firstSite).toHaveAttribute('aria-pressed', 'true');
  });

  // ── Date Range ──

  it('shows date range for site mode', () => {
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );
    expect(screen.getByText('Date Range')).toBeInTheDocument();
  });

  it('hides date range for single mode', () => {
    render(
      <PdfExportModal open={true} onClose={onClose} mode="single" responseId={1} />
    );
    expect(screen.queryByText('Date Range')).not.toBeInTheDocument();
  });

  it('filters preview count by date range', async () => {
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={mockInspections}
      />
    );

    // Both inspections visible
    expect(screen.getByText('2 inspections')).toBeInTheDocument();

    // Set "from" date to only include the 2024 inspection
    const dateInputs = screen.getAllByDisplayValue('');
    const fromInput = dateInputs.find(
      (el) => el.getAttribute('type') === 'date'
    )!;
    fireEvent.change(fromInput, { target: { value: '2024-01-01' } });

    await waitFor(() => {
      expect(screen.getByText('1 inspection')).toBeInTheDocument();
    });
  });

  it('uses the inspection date, not the created date, for the list and date filter (4.0.4 AT4)', async () => {
    const editedVisit: FormResponse = {
      ...mockInspections[0],
      id: 9,
      created_at: '2026-10-01T10:00:00Z',
      inspection_date: '2026-09-12',
    };
    const { container } = render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={[editedVisit]}
      />
    );

    // The list shows the visit date, not the day the row was created.
    expect(screen.getByText('Sep 12, 2026')).toBeInTheDocument();
    expect(screen.queryByText('Oct 1, 2026')).not.toBeInTheDocument();

    const [fromInput, toInput] = Array.from(
      container.querySelectorAll('input[type="date"]')
    ) as HTMLInputElement[];

    // A range around the visit date keeps the inspection, even though created_at is later.
    fireEvent.change(fromInput, { target: { value: '2026-09-01' } });
    fireEvent.change(toInput, { target: { value: '2026-09-30' } });
    await waitFor(() => {
      expect(screen.getByText('1 inspection')).toBeInTheDocument();
    });

    // A range around created_at drops it, because the visit date is the date that counts.
    fireEvent.change(fromInput, { target: { value: '2026-10-01' } });
    fireEvent.change(toInput, { target: { value: '2026-10-31' } });
    await waitFor(() => {
      expect(screen.getByText('No inspections match this date range.')).toBeInTheDocument();
    });
  });

  // ── Inspection Selection ──

  it('shows inspection selection for site mode with inspections', () => {
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={mockInspections}
      />
    );
    expect(screen.getByText('Select Inspections')).toBeInTheDocument();
    expect(screen.getByText('2 inspections')).toBeInTheDocument();
  });

  // #525: the admin site picker lists disabled and unpublished reports. The export includes them,
  // so the list must say which reports they are.
  it('(F004a AT1) labels a disabled report and an unpublished report', () => {
    render(
      <PdfExportModal
        open
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={[
          { ...mockInspections[0], id: 3, is_active: false },
          { ...mockInspections[1], id: 4, inspection_no: null, is_active: false },
        ]}
      />
    );

    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(screen.getByText('Not published')).toBeInTheDocument();
  });

  it('(F004a AT1 failure) does not label an active report', () => {
    render(
      <PdfExportModal open onClose={onClose} mode="site" siteName="Test"
        inspections={mockInspections.map((inspection) => ({ ...inspection, is_active: true }))} />
    );

    expect(screen.queryByText('Disabled')).not.toBeInTheDocument();
    expect(screen.queryByText('Not published')).not.toBeInTheDocument();
  });

  it('(F004a AT2) exports the selected inactive report and leaves out the unselected one', async () => {
    const user = userEvent.setup();
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    try {
      render(
        <PdfExportModal open onClose={onClose} mode="site" siteName="Test"
          inspections={[
            { ...mockInspections[0], id: 3, is_active: false },
            { ...mockInspections[1], id: 4, is_active: true },
          ]} />
      );

      await user.click(screen.getByRole('button', { name: 'Deselect all' }));
      await user.click(screen.getByRole('button', { name: /Jun 15, 2024/ }));
      await user.click(screen.getByRole('button', { name: 'Export PDF' }));

      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body).options.selectedResponseIds).toEqual([3]);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('(F006 AT1) opens a named modal and handles Escape', () => {
    render(<PdfExportModal open onClose={onClose} mode="site" siteName="Test" />);
    const modal = screen.getByRole('dialog', { name: 'Export PDF Report' });
    expect(modal).toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Close PDF export' })).toBeInTheDocument();
    fireEvent(modal, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('(F006 AT1) leaves the page scroll state intact after the modal closes', () => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'scroll';
    try {
      const { rerender } = render(<PdfExportModal open onClose={onClose} mode="single" responseId={1} />);
      expect(root.style.overflow).toBe('hidden');
      rerender(<PdfExportModal open={false} onClose={onClose} mode="single" responseId={1} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(root.style.overflow).toBe('scroll');
    } finally {
      root.style.overflow = previousOverflow;
    }
  });

  it('(F006 AT2) clears all reports and exports only the report selected again', async () => {
    const user = userEvent.setup();
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    try {
      render(<PdfExportModal open onClose={onClose} mode="site" siteName="Test" inspections={mockInspections} />);
      const first = screen.getByRole('button', { name: /Jun 15, 2024/ });
      const second = screen.getByRole('button', { name: /Dec 1, 2023/ });
      const exportButton = screen.getByRole('button', { name: 'Export PDF' });
      await user.click(screen.getByRole('button', { name: 'Deselect all' }));
      expect(first).toHaveAttribute('aria-pressed', 'false');
      expect(second).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getByText(/No inspections selected/)).toBeInTheDocument();
      expect(exportButton).toBeDisabled();
      await user.click(exportButton);
      expect(global.fetch).not.toHaveBeenCalled();
      await user.click(first);
      await user.click(exportButton);
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body).options.selectedResponseIds).toEqual([1]);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('(F006 AT2) keeps the last inspection deselected even when the list refreshes', async () => {
    const user = userEvent.setup();
    const props = { open: true, onClose, mode: 'site' as const, siteName: 'Test' };
    const { rerender } = render(<PdfExportModal {...props} inspections={mockInspections.slice(0, 1)} />);
    const inspection = screen.getByRole('button', { name: /Jun 15, 2024/ });
    await user.click(inspection);
    expect(inspection).toHaveAttribute('aria-pressed', 'false');
    rerender(<PdfExportModal {...props} inspections={mockInspections} />);
    expect(screen.getByRole('button', { name: 'Export PDF' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Dec 1, 2023/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('hides inspection selection for multi-site mode', () => {
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="multi-site"
        siteNames={['A']}
        inspections={mockInspections}
      />
    );
    expect(screen.queryByText('Select Inspections')).not.toBeInTheDocument();
  });

  // ── Advanced Options ──

  it('reports whether Advanced Options is expanded (7.0.7 AT1, F27 AT2)', async () => {
    const user = userEvent.setup();
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );

    const advancedOptions = screen.getByRole('button', { name: 'Advanced Options', expanded: false });
    expect(advancedOptions).toHaveAttribute('type', 'button');
    expect(screen.queryByText('Sort Order')).not.toBeInTheDocument();

    await user.click(advancedOptions);

    expect(advancedOptions).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Sort Order')).toBeInTheDocument();
    expect(screen.getByText('Page Size')).toBeInTheDocument();
    expect(screen.getByText('Newest First')).toBeInTheDocument();
    expect(screen.getByText('US Letter')).toBeInTheDocument();
    await user.click(advancedOptions);
    expect(advancedOptions).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Sort Order')).not.toBeInTheDocument();
  });

  it.each([
    ['Newest First', 'Oldest First'],
    ['US Letter', 'A4'],
  ])('(F27 AT1) reports the selected option when changing %s to %s', async (initial, alternative) => {
    const user = userEvent.setup();
    render(<PdfExportModal open onClose={onClose} mode="single" responseId={1} />);

    await user.click(screen.getByRole('button', { name: 'Advanced Options' }));
    const initialOption = screen.getByRole('button', { name: initial, pressed: true });
    const alternativeOption = screen.getByRole('button', { name: alternative, pressed: false });
    expect(initialOption).toHaveAttribute('type', 'button');
    expect(alternativeOption).toHaveAttribute('type', 'button');
    await user.click(alternativeOption);
    expect(initialOption).toHaveAttribute('aria-pressed', 'false');
    expect(alternativeOption).toHaveAttribute('aria-pressed', 'true');
    await user.click(initialOption);
    expect(initialOption).toHaveAttribute('aria-pressed', 'true');
    expect(alternativeOption).toHaveAttribute('aria-pressed', 'false');
  });

  it('(F27 AT1) reports a section as pressed, mixed or unpressed as its questions change', async () => {
    const user = userEvent.setup();
    render(<PdfExportModal open onClose={onClose} mode="single" responseId={1} />);

    await user.click(screen.getByRole('button', { name: 'Advanced Options' }));
    const flora = await screen.findByRole('button', { name: 'Flora', pressed: true });
    const flowers = screen.getByRole('button', { name: 'Flowers', pressed: true });
    const vegetation = screen.getByRole('button', { name: 'Vegetation', pressed: true });
    expect(flora).toHaveAttribute('type', 'button');
    expect(flowers).toHaveAttribute('type', 'button');
    await user.click(flowers);
    expect(flowers).toHaveAttribute('aria-pressed', 'false');
    expect(vegetation).toHaveAttribute('aria-pressed', 'true');
    expect(flora).toHaveAttribute('aria-pressed', 'mixed');
    await user.click(flora);
    expect(flora).toHaveAttribute('aria-pressed', 'true');
    expect(flowers).toHaveAttribute('aria-pressed', 'true');
    await user.click(flora);
    expect(flora).toHaveAttribute('aria-pressed', 'false');
    expect(flowers).toHaveAttribute('aria-pressed', 'false');
    expect(vegetation).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows sections and questions for site mode and multi-site mode (7.0.7 AT1)', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={mockInspections}
      />
    );

    await user.click(screen.getByText('Advanced Options'));

    expect(await screen.findByText('Sections')).toBeInTheDocument();
    expect(await screen.findByText('Flora')).toBeInTheDocument();
    expect(screen.getByText('Fauna')).toBeInTheDocument();
    expect(screen.getByText('Vegetation')).toBeInTheDocument();
    expect(screen.getByText('Flowers')).toBeInTheDocument();
    expect(screen.getByText('Wildlife')).toBeInTheDocument();

    unmount();

    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="multi-site"
        siteNames={['A', 'B']}
      />
    );

    await user.click(screen.getByText('Advanced Options'));

    expect(await screen.findByText('Vegetation')).toBeInTheDocument();
    expect(screen.getByText('Wildlife')).toBeInTheDocument();
  });

  it('sends hidden question ids and keeps the section when one question stays selected (7.0.7 AT1)', async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ jobId: 'job-1' }),
    });

    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="multi-site"
        siteNames={['A']}
      />
    );

    await user.click(screen.getByText('Advanced Options'));
    await user.click(await screen.findByText('Flowers'));
    await user.click(screen.getByText('Export PDF'));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/pdf', expect.any(Object));
    });

    const exportCall = (global.fetch as jest.Mock).mock.calls.find(
      (call) => call[0] === '/api/pdf'
    );
    const body = JSON.parse(exportCall[1].body);
    expect(body.options.hiddenQuestionIds).toEqual([3]);
    expect(body.options.selectedSections).toBe('all');
  });

  it('shows max images slider only when images enabled', async () => {
    const user = userEvent.setup();
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );

    await user.click(screen.getByText('Advanced Options'));
    expect(screen.queryByText(/Max images per inspection/)).not.toBeInTheDocument();

    await user.click(screen.getByText('Include Images'));
    expect(screen.getByText(/Max images per inspection: 5/)).toBeInTheDocument();
  });

  // ── Close Behavior ──

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );

    await user.click(screen.getByTestId('icon-X').closest('button')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );

    await user.click(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when clicking backdrop', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <PdfExportModal open={true} onClose={onClose} mode="site" siteName="Test" />
    );

    const backdrop = container.firstChild as HTMLElement;
    await user.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // ── Export Button State ──

  it('disables export when preview count is 0 in site mode', () => {
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={[]}
      />
    );

    const exportBtn = screen.getByText('Export PDF').closest('button');
    expect(exportBtn).toBeDisabled();
  });

  it('enables export for single mode even without inspections', () => {
    render(
      <PdfExportModal open={true} onClose={onClose} mode="single" responseId={1} />
    );

    const exportBtn = screen.getByText('Export PDF').closest('button');
    expect(exportBtn).not.toBeDisabled();
  });

  // ── Export Flow ──

  it('(F004 #473 AT1, AT2) opens the completed PDF from the same dialog and keeps the selection', async () => {
    const user = userEvent.setup();
    const mockFetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ jobId: 'job-1' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'complete' }) });
    global.fetch = mockFetch;

    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Elk Island"
        inspections={mockInspections}
      />
    );

    const olderReport = screen.getByRole('button', { name: /Dec 1, 2023/ });
    await user.click(olderReport);
    await user.click(screen.getByText('Export PDF'));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: expect.any(String),
      });
    });

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.mode).toBe('site');
    expect(body.siteName).toBe('Elk Island');
    expect(body.options.includeCoverPage).toBe(true);
    expect(body.options.includeNaturalnessSummary).toBe(true);
    expect(body.options.selectedResponseIds).toEqual([1]);

    const link = await screen.findByRole('link', { name: 'Open PDF (opens in a new tab)' });
    expect(link).toHaveAttribute('href', '/api/pdf/status/job-1?open=1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('dialog', { name: 'Export PDF Report' })).toHaveTextContent('Elk Island');
    const activate = jest.fn((event: Event) => event.preventDefault());
    link.addEventListener('click', activate);
    link.focus();
    await user.keyboard('{Enter}');
    expect(activate).toHaveBeenCalledTimes(1);
    expect(screen.getByText('1 inspection')).toBeInTheDocument();
    expect(olderReport).toHaveAttribute('aria-pressed', 'false');
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2024-01-01' } });
    expect(screen.queryByRole('link', { name: /Open PDF/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export PDF' })).toBeEnabled();
  });

  it('(F004 #473 AT2) ignores a queued result if the selected sites changed during submission', async () => {
    const user = userEvent.setup();
    let respond!: (value: unknown) => void;
    const mockFetch = jest.fn().mockReturnValueOnce(new Promise((resolve) => { respond = resolve; }));
    global.fetch = mockFetch;
    render(<PdfExportModal open onClose={onClose} mode="multi-site" siteNames={['Site A', 'Site B']} />);
    await user.click(screen.getByRole('button', { name: 'Export PDF' }));
    await user.click(screen.getByRole('button', { name: 'Site B' }));
    respond({ ok: true, json: async () => ({ jobId: 'old-selection' }) });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Export PDF' })).toBeEnabled());
    expect(screen.getByText('1 site selected')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open PDF/ })).not.toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('(F004 #473 AT2, AT4) reports a failed job and leaves the dialog available for retry', async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ jobId: 'job-1' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'failed', error: 'PDF generation failed.' }) });
    render(<PdfExportModal open onClose={onClose} mode="site" siteName="Elk Island" inspections={mockInspections} />);
    await user.click(screen.getByRole('button', { name: 'Export PDF' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('PDF generation failed.');
    expect(screen.getByRole('button', { name: 'Export PDF' })).toBeEnabled();
    expect(screen.queryByRole('link', { name: /Open PDF/ })).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('displays error when export fails', async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ error: 'Server error' }),
    });

    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={mockInspections}
      />
    );

    await user.click(screen.getByText('Export PDF'));

    await waitFor(() => {
      expect(screen.getByText('Server error')).toBeInTheDocument();
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows loading state during export', async () => {
    let resolveExport: (value: unknown) => void;
    const exportPromise = new Promise((resolve) => {
      resolveExport = resolve;
    });
    global.fetch = jest.fn().mockReturnValue(exportPromise);

    const user = userEvent.setup();
    render(
      <PdfExportModal
        open={true}
        onClose={onClose}
        mode="site"
        siteName="Test"
        inspections={mockInspections}
      />
    );

    await user.click(screen.getByText('Export PDF'));

    await waitFor(() => {
      expect(screen.getByText('Generating...')).toBeInTheDocument();
    });

    // Resolve the fetch
    resolveExport!({
      ok: true,
      blob: () => Promise.resolve(new Blob(['pdf'])),
      headers: new Headers({ 'Content-Disposition': 'attachment; filename="t.pdf"' }),
    });

    await waitFor(() => {
      expect(screen.queryByText('Generating...')).not.toBeInTheDocument();
    });
  });
});

describe('PdfExportModal date range (F013)', () => {
  const setRange = (container: HTMLElement, from: string, to: string) => {
    const [fromInput, toInput] = container.querySelectorAll('input[type="date"]');
    fireEvent.change(fromInput, { target: { value: from } });
    fireEvent.change(toInput, { target: { value: to } });
  };

  it('does not say "No inspections match" for several sites, whose reports it has not loaded', () => {
    const { container } = render(<PdfExportModal open onClose={jest.fn()} mode="multi-site" siteNames={['A', 'B']} />);
    setRange(container, '2026-10-01', '2026-10-31');
    expect(screen.queryByText('No inspections match this date range.')).not.toBeInTheDocument();
  });

  it('matches a report by its inspection date, not the day it was submitted', () => {
    const late = [{ ...mockInspections[0], inspection_date: '2026-10-03', created_at: '2026-11-03T18:00:00Z' }];
    const { container } = render(<PdfExportModal open onClose={jest.fn()} mode="site" siteName="A" inspections={late} />);
    setRange(container, '2026-10-01', '2026-10-31');
    expect(screen.queryByText('No inspections match this date range.')).not.toBeInTheDocument();
  });

  it('lists and labels a report by its inspection date when it was submitted after the range', () => {
    const late = [{ ...mockInspections[0], id: 7, inspection_date: '2026-10-03', created_at: '2026-11-03T18:00:00Z' }];
    const { container } = render(<PdfExportModal open onClose={jest.fn()} mode="site" siteName="A" inspections={late} />);
    setRange(container, '2026-10-01', '2026-10-31');
    expect(screen.getByText('Oct 3, 2026')).toBeInTheDocument();
    expect(screen.queryByText('Nov 3, 2026')).not.toBeInTheDocument();
  });

  it('leaves out a report inspected before the range even when it was submitted inside it', () => {
    const early = [
      { ...mockInspections[0], id: 7, inspection_date: '2026-09-20', created_at: '2026-10-05T18:00:00Z' },
      { ...mockInspections[0], id: 8, inspection_date: '2026-10-10', created_at: '2026-10-10T18:00:00Z' },
    ];
    const { container } = render(<PdfExportModal open onClose={jest.fn()} mode="site" siteName="A" inspections={early} />);
    setRange(container, '2026-10-01', '2026-10-31');
    expect(screen.queryByText('Sep 20, 2026')).not.toBeInTheDocument();
    expect(screen.queryByText('Oct 5, 2026')).not.toBeInTheDocument();
    expect(screen.getByText('Oct 10, 2026')).toBeInTheDocument();
  });

  it('still says so for one site when none of its reports fall in the range', () => {
    const { container } = render(<PdfExportModal open onClose={jest.fn()} mode="site" siteName="A" inspections={mockInspections} />);
    setRange(container, '2026-10-01', '2026-10-31');
    expect(screen.getByText('No inspections match this date range.')).toBeInTheDocument();
  });
});

describe('PdfExportModal inactive reports (#629 AT2)', () => {
  const disabledOnlyHint = 'Every report in this range is disabled. Select one to include it.';
  const disabledReport = { ...mockInspections[0], is_active: false };

  it('explains a disabled-only site until a report is selected', () => {
    render(<PdfExportModal open onClose={jest.fn()} mode="site" siteName="Test" inspections={[disabledReport]} />);
    const exportButton = screen.getByRole('button', { name: 'Export PDF' });

    expect(exportButton).toBeDisabled();
    expect(screen.getByText(disabledOnlyHint)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Jun 15, 2024.*Disabled/ }));
    expect(exportButton).toBeEnabled();
    expect(screen.queryByText(disabledOnlyHint)).not.toBeInTheDocument();
  });

  it('distinguishes disabled-only results from manual deselection and an empty date range', () => {
    render(
      <PdfExportModal open onClose={jest.fn()} mode="site" siteName="Test"
        inspections={[disabledReport, mockInspections[1]]} />,
    );
    expect(screen.queryByText(disabledOnlyHint)).not.toBeInTheDocument();
    const from = screen.getByLabelText('From');

    fireEvent.change(from, { target: { value: '2024-01-01' } });
    expect(screen.getByText(disabledOnlyHint)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Deselect all' }));
    expect(screen.getByText('No inspections selected. Please select at least one.')).toBeInTheDocument();
    expect(screen.queryByText(disabledOnlyHint)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Select all active' }));
    expect(screen.getByText(disabledOnlyHint)).toBeInTheDocument();

    fireEvent.change(from, { target: { value: '2025-01-01' } });
    expect(screen.getByText('No inspections match this date range.')).toBeInTheDocument();
    expect(screen.queryByText(disabledOnlyHint)).not.toBeInTheDocument();
  });

  it('does not call an unpublished report disabled', () => {
    render(
      <PdfExportModal open onClose={jest.fn()} mode="site" siteName="Test"
        inspections={[{ ...disabledReport, inspection_no: null }]} />,
    );
    expect(screen.getByText('Not published')).toBeInTheDocument();
    expect(screen.getByText('No reports in this range are active. Select one to include it.')).toBeInTheDocument();
    expect(screen.queryByText(disabledOnlyHint)).not.toBeInTheDocument();
  });
});

describe('PdfExportModal personal details (F011)', () => {
  const editorQuestion = (id: number, form_question: string, is_active = true) => ({ id, form_question, subtext: null, is_active });
  // The production wording of the personal questions, one of them disabled in the form editor.
  const allQuestions = [
    editorQuestion(1, 'Vegetation'),
    editorQuestion(30, 'Emergency Details'),
    editorQuestion(32, 'Email (Q11)'),
    editorQuestion(33, 'Steward’s Name (Individual or Group) (Q12)'),
    editorQuestion(34, 'First and Last Name for Guests (Q13)'),
    editorQuestion(35, 'Phone (how can we reach you other than email?) (Q14)'),
    editorQuestion(29, 'Non Public Details (Q83)'),
    editorQuestion(101, 'Old contact email', false),
    editorQuestion(36, 'Are you a SAPAA Member? (Q16)'),
  ];

  const exportBody = async () => {
    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith('/api/pdf', expect.any(Object)));
    const call = (global.fetch as jest.Mock).mock.calls.find((c) => c[0] === '/api/pdf');
    return JSON.parse(call[1].body);
  };

  it('leaves out every personal question in one click, a disabled one too, and sends them as hidden', async () => {
    const user = userEvent.setup();
    (getQuestionsOnline as jest.Mock).mockResolvedValue(mockFormQuestions);
    (fetchFormQuestions as jest.Mock).mockResolvedValue(allQuestions);
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ jobId: 'job-1' }) });
    render(<PdfExportModal open onClose={jest.fn()} mode="multi-site" siteNames={['A']} />);

    await user.click(screen.getByText('Advanced Options'));
    await user.click(await screen.findByText('Leave out personal details'));
    await user.click(screen.getByText('Export PDF'));

    expect((await exportBody()).options.hiddenQuestionIds.sort((a: number, b: number) => a - b)).toEqual([29, 30, 32, 33, 34, 35, 101]);
  });

  it('does not offer the button when the form has no personal questions', async () => {
    const user = userEvent.setup();
    (getQuestionsOnline as jest.Mock).mockResolvedValue(mockFormQuestions);
    (fetchFormQuestions as jest.Mock).mockResolvedValue([editorQuestion(1, 'Vegetation'), editorQuestion(36, 'Are you a SAPAA Member? (Q16)')]);
    render(<PdfExportModal open onClose={jest.fn()} mode="multi-site" siteNames={['A']} />);
    await user.click(screen.getByText('Advanced Options'));
    await screen.findByText('Flowers');
    expect(screen.queryByText('Leave out personal details')).not.toBeInTheDocument();
  });

  it('says so when the personal questions cannot be checked', async () => {
    const user = userEvent.setup();
    (getQuestionsOnline as jest.Mock).mockResolvedValue(mockFormQuestions);
    (fetchFormQuestions as jest.Mock).mockRejectedValue(new Error('down'));
    render(<PdfExportModal open onClose={jest.fn()} mode="multi-site" siteNames={['A']} />);
    await user.click(screen.getByText('Advanced Options'));
    expect(await screen.findByText('Personal details could not be checked. Close the export and try again.')).toBeInTheDocument();
    expect(screen.queryByText('Leave out personal details')).not.toBeInTheDocument();
  });
});

