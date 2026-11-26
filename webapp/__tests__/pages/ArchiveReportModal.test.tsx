import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ArchiveReportModal from '../../app/admin/reports/components/ArchiveReportModal';
import type {
  FormResponse,
  SiteInspectionReportDeleteImpact,
} from '@/utils/supabase/reports';

const report: FormResponse = {
  id: 41,
  user_id: 'user-1',
  created_at: '2026-10-08T18:00:00.000Z',
  inspection_date: '2026-10-08',
  inspection_no: '2026-041',
  naturalness_score: '3',
  naturalness_details: null,
  steward: 'Alex Steward',
  answers: [],
};

const impact: SiteInspectionReportDeleteImpact = {
  responseId: 41,
  inspectionNo: '2026-041',
  inspectionDate: '2026-10-08',
  siteName: 'Duck Lake',
  answerCount: 18,
  attachmentCount: 2,
};

describe('ArchiveReportModal (US 7.0.8)', () => {
  it('explains that answers and images are preserved before confirmation (7.0.8 AT1)', () => {
    const onConfirm = jest.fn();
    render(
      <ArchiveReportModal
        report={report}
        siteName="Duck Lake"
        impact={impact}
        loading={false}
        archiving={false}
        reason=""
        onReasonChange={jest.fn()}
        error={null}
        onCancel={jest.fn()}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Archive Site Inspection Report' })).toBeInTheDocument();
    expect(screen.getByText('18 answers will be preserved')).toBeInTheDocument();
    expect(screen.getByText('2 images will be preserved')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('confirm-archive-report'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('does not enable confirmation until matching impact data is ready (7.0.8 AT1)', () => {
    render(
      <ArchiveReportModal
        report={report}
        siteName="Duck Lake"
        impact={{ ...impact, responseId: 42 }}
        loading={false}
        archiving={false}
        reason=""
        onReasonChange={jest.fn()}
        error={null}
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />
    );

    expect(screen.getByTestId('confirm-archive-report')).toBeDisabled();
    expect(screen.queryByText('18 answers will be preserved')).not.toBeInTheDocument();
  });

  it('keeps the dialog open and shows a server error (7.0.8 AT5)', () => {
    render(
      <ArchiveReportModal
        report={report}
        siteName="Duck Lake"
        impact={impact}
        loading={false}
        archiving={false}
        reason="Duplicate report"
        onReasonChange={jest.fn()}
        error="Archive transaction failed"
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Archive transaction failed');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('(F019a AT1) labels the optional reason, limits its length and sends text changes', () => {
    const onReasonChange = jest.fn();
    render(<ArchiveReportModal report={report} siteName="Duck Lake" impact={impact}
      loading={false} archiving={false} reason="" onReasonChange={onReasonChange}
      error={null} onCancel={jest.fn()} onConfirm={jest.fn()} />);

    const reason = screen.getByRole('textbox', { name: 'Reason for archive (optional)' });
    expect(reason).not.toBeRequired();
    expect(reason).toHaveAttribute('maxlength', '2000');
    fireEvent.change(reason, { target: { value: 'Duplicate report' } });
    expect(onReasonChange).toHaveBeenCalledWith('Duplicate report');
  });

  it('(F019a AT3) prevents note changes and duplicate submissions while archive is pending', () => {
    render(<ArchiveReportModal report={report} siteName="Duck Lake" impact={impact}
      loading={false} archiving reason="Duplicate report" onReasonChange={jest.fn()}
      error={null} onCancel={jest.fn()} onConfirm={jest.fn()} />);

    expect(screen.getByRole('textbox', { name: 'Reason for archive (optional)' })).toBeDisabled();
    expect(screen.getByTestId('confirm-archive-report')).toBeDisabled();
  });
});
