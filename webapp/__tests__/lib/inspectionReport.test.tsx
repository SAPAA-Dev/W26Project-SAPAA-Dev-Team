import React from 'react';
import { render, screen } from '@testing-library/react';
import { InspectionReportDocument } from '@/lib/pdf/inspectionReport';
import { PdfReportData } from '@/lib/pdf/types';

// Render the PDF tree as plain DOM so its text can be checked.
jest.mock('@react-pdf/renderer', () => {
  const Box = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    Document: Box,
    Page: Box,
    View: Box,
    Text: Box,
    // eslint-disable-next-line @next/next/no-img-element -- mock of the @react-pdf/renderer Image renders a plain img
    Image: () => <img alt="" />,
    StyleSheet: { create: (s: unknown) => s },
  };
});

function reportWith(attachments: Array<{ filename: string; imageBuffer?: Buffer }>): PdfReportData {
  return {
    generatedAt: '2026-10-09T00:00:00Z',
    options: {
      includeImages: true,
      maxImagesPerInspection: 20,
      includeEmptyAnswers: false,
      includeCoverPage: false,
      includeNaturalnessSummary: false,
      selectedSections: 'all',
      hiddenQuestionIds: [],
      sortOrder: 'newest',
      pageSize: 'LETTER',
    },
    sites: [
      {
        siteName: 'Elk Island',
        county: null,
        responses: [
          {
            id: 10, user_id: 'u1', created_at: '2026-10-01T00:00:00Z', inspection_date: null,
            inspection_no: null, naturalness_score: null, naturalness_details: null, steward: null, answers: [],
          },
        ],
        attachmentsByResponse: new Map([
          [10, attachments.map((a) => ({ ...a, caption: null, identifier: null, contentType: 'image/jpeg' }))],
        ]),
      },
    ],
  };
}

describe('InspectionReportDocument attachments', () => {
  it('US 7.0.1 AT3: notes photos that could not be included', () => {
    render(
      <InspectionReportDocument
        data={reportWith([
          { filename: 'ok.jpg', imageBuffer: Buffer.from([0xff, 0xd8, 0xff]) },
          { filename: 'broken.webp' },
          { filename: 'missing.jpg' },
        ])}
      />
    );

    expect(screen.getByText('ok.jpg')).toBeInTheDocument();
    expect(screen.getByText('2 photos could not be included in this PDF.')).toBeInTheDocument();
  });

  it('shows no note when every photo is included', () => {
    render(
      <InspectionReportDocument
        data={reportWith([{ filename: 'ok.jpg', imageBuffer: Buffer.from([0xff, 0xd8, 0xff]) }])}
      />
    );

    expect(screen.queryByText(/could not be included/)).not.toBeInTheDocument();
  });
});

it('uses the corrected visit date and answer in the PDF header and summary (4.0.4 AT4, #332)', () => {
  const data = reportWith([]);
  data.options.includeNaturalnessSummary = true;
  const report = data.sites[0].responses[0];
  report.created_at = '2026-10-01T12:00:00Z';
  report.inspection_date = '2026-09-12';
  report.naturalness_score = '2';
  report.naturalness_details = 'Before correction';
  const { rerender } = render(<InspectionReportDocument data={data} />);
  expect(screen.getByText('Inspection - September 12, 2026')).toBeInTheDocument();
  expect(screen.getByText('Sep 12, 2026')).toBeInTheDocument();

  data.sites[0].responses[0] = {
    ...report,
    inspection_date: '2026-09-15',
    naturalness_score: '3',
    naturalness_details: 'After correction',
  };
  rerender(<InspectionReportDocument data={data} />);

  expect(screen.getByText('Inspection - September 15, 2026')).toBeInTheDocument();
  expect(screen.getByText('Sep 15, 2026')).toBeInTheDocument();
  expect(screen.getByText('After correction')).toBeInTheDocument();
  expect(screen.queryByText('Before correction')).not.toBeInTheDocument();
  expect(screen.queryByText('Sep 12, 2026')).not.toBeInTheDocument();
});

it('uses the submission date for a legacy PDF report with no visit date (4.0.4 AT4, #332)', () => {
  const data = reportWith([]);
  data.sites[0].responses[0].created_at = '2026-10-01T12:00:00Z';
  render(<InspectionReportDocument data={data} />);

  expect(screen.getByText('Inspection - October 1, 2026')).toBeInTheDocument();
});
