import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import type { FormResponse } from '@/utils/supabase/reports';
import {
  buildQuestionComparisons,
  computeAverageNaturalness,
  fetchSiteGallery,
  formatInspectionExportDate,
  groupAnswersBySection,
  type GalleryItem,
} from '@/components/site-detail/siteDetailHelpers';
import {
  InspectionReportCard,
  ReportDetails,
  SiteStatsCards,
  SiteViewToggle,
} from '@/components/site-detail/SiteDetailCards';
import { QuestionComparisonView, SiteImageGallery } from '@/components/site-detail/ReportViews';

jest.mock('@/utils/steward-actions', () => ({
  getPersonByAuthUserId: jest.fn().mockResolvedValue({ id: 7, displayName: 'River Steward' }),
}));

const response: FormResponse = {
  id: 41,
  user_id: 'user-1',
  created_at: '2024-06-15T12:00:00Z',
  inspection_date: '2024-06-15',
  inspection_no: null,
  naturalness_score: '4 = Great',
  naturalness_details: 'Good condition',
  steward: 'River Steward',
  answers: [
    { question_id: 1, question_text: 'Question 1', obs_value: 'Yes', obs_comm: null, section_id: 1, section_title: 'Section A' },
    { question_id: 2, question_text: 'Question 2', obs_value: null, obs_comm: null, section_id: 1, section_title: 'Section A' },
    { question_id: 3, question_text: 'Question 3', obs_value: null, obs_comm: 'Comment', section_id: 2, section_title: 'Section B', is_hidden: true },
  ],
};

const galleryItems: GalleryItem[] = [
  {
    id: 'img-1',
    kind: 'attachments',
    site_name: 'Aspen Grove Reserve',
    filename: 'cracked-tree.jpg',
    storage_key: 'inspections/1/cracked-tree.jpg',
    imageUrl: 'https://example.com/cracked-tree.jpg',
    caption: 'Cracked Tree',
    identifier: 'Cracked tree',
  },
  {
    id: 'img-2',
    kind: 'homepage_image_uploads',
    site_name: 'Aspen Grove Reserve',
    filename: 'ski-trails.jpg',
    storage_key: 'homepage/1/ski-trails.jpg',
    imageUrl: 'https://example.com/ski-trails.jpg',
    caption: 'Ski Trails',
    identifier: 'Ski trails',
  },
];

describe('(377 AC1) shared site detail helpers', () => {
  it('keeps the existing numeric CSV date and exports a missing date as empty (#372)', () => {
    expect(formatInspectionExportDate('2024-06-15')).toBe('6/15/2024');
    expect(formatInspectionExportDate(null)).toBe('');
  });

  it('averages the leading naturalness numbers and labels the result', () => {
    expect(computeAverageNaturalness([{ naturalness_score: '4 = Great' }, { naturalness_score: '3 = Good' }]))
      .toEqual({ average: 3.5, text: 'Excellent' });
    expect(computeAverageNaturalness([{ naturalness_score: null }])).toEqual({ average: null, text: 'N/A' });
  });

  it('groups answers by section in the order they appear', () => {
    expect(groupAnswersBySection(response.answers).map((section) => section.sectionTitle))
      .toEqual(['Section A', 'Section B']);
  });

  it('builds question comparisons with newest answers first and keeps the hidden flag', () => {
    const comparisons = buildQuestionComparisons([response], 'No Date');

    expect(comparisons.map((comparison) => comparison.questionId)).toEqual(['1', '2', '3']);
    expect(comparisons[2].answers[0]).toMatchObject({ displayDate: 'Jun 15, 2024', answer: 'Comment', isHidden: true });
  });

  it('merges both gallery sources and gives every item its kind', async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/sites/1/gallery')) {
        return Promise.resolve({ ok: true, json: async () => ({ items: [galleryItems[0]] }) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ items: [galleryItems[1]] }) });
    }) as jest.Mock;

    try {
      const items = await fetchSiteGallery(1);
      expect(items.map((item) => item.kind)).toEqual(['attachments', 'homepage_image_uploads']);
    } finally {
      global.fetch = originalFetch;
    }
  });
});

describe('(377 AC1) shared site detail components', () => {
  it('shows the inactive report count only when it is given', () => {
    const { rerender } = render(
      <SiteStatsCards reportCount={4} average={3.2} condition="Good" />
    );
    expect(screen.getByText('Total Reports')).toBeInTheDocument();
    expect(screen.getByText('Active reports for this site')).toBeInTheDocument();
    expect(screen.getByText('3.2')).toBeInTheDocument();
    expect(screen.queryByText(/inactive/)).not.toBeInTheDocument();

    rerender(<SiteStatsCards reportCount={4} average={3.2} condition="Good" inactiveCount={2} />);
    expect(screen.getByText('2 inactive')).toBeInTheDocument();
  });

  it('reports the chosen view from the shared toggle', () => {
    const onChange = jest.fn();
    render(<SiteViewToggle viewMode="by-date" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: /Compare by Question/i }));
    expect(onChange).toHaveBeenCalledWith('by-question');
  });

  it('renders the report summary and its children only when expanded', () => {
    const { rerender } = render(
      <InspectionReportCard
        response={response}
        expanded={false}
        onToggle={jest.fn()}
        missingDateLabel="N/A"
        actions={<button type="button">Edit report</button>}
      >
        <p>Expanded body</p>
      </InspectionReportCard>
    );

    expect(screen.getByText('June 15, 2024')).toBeInTheDocument();
    expect(screen.getByText('Score: 4 = Great')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit report' })).toBeInTheDocument();
    expect(screen.queryByText('Expanded body')).not.toBeInTheDocument();

    rerender(
      <InspectionReportCard
        response={response}
        expanded
        onToggle={jest.fn()}
        missingDateLabel="N/A"
      >
        <p>Expanded body</p>
      </InspectionReportCard>
    );
    expect(screen.getByText('Expanded body')).toBeInTheDocument();
  });

  it('shows submitted by, hidden badges and hides empty answers only when asked', async () => {
    const { rerender } = render(<ReportDetails response={response} showSubmittedBy hideEmptyAnswers />);

    expect(screen.queryByText(/Question 2/)).not.toBeInTheDocument();
    expect(screen.getByText(/Comment/)).toBeInTheDocument();
    expect(screen.getAllByText(/Answer Hidden/)).toHaveLength(1);
    await waitFor(() => {
      expect(screen.getByTestId('inspection-submitter-link')).toHaveTextContent('River Steward');
    });
    expect(screen.getAllByText('River Steward')).toHaveLength(2);

    rerender(<ReportDetails response={response} />);
    expect(screen.getByText(/Question 2/)).toBeInTheDocument();
  });

  it('opens a question and shows its answers', () => {
    render(
      <QuestionComparisonView
        inspections={[response]}
        expandedQuestions={new Set(['1'])}
        onToggleQuestion={jest.fn()}
      />
    );

    expect(screen.getByText('Question Comparison (3 questions)')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
  });

  it('filters the gallery and renders the admin lightbox extras', async () => {
    render(
      <SiteImageGallery
        items={galleryItems}
        siteName="Aspen Grove Reserve"
        loading={false}
        variant="admin"
        renderLightboxBeforeLink={(item) => <p>Storage: {item.storage_key}</p>}
        renderLightboxActions={() => <button type="button">Delete image</button>}
      />
    );

    fireEvent.change(screen.getByPlaceholderText(/Filter by site/), {
      target: { value: 'cracked' },
    });
    expect(screen.getByAltText('Cracked tree')).toBeInTheDocument();
    expect(screen.queryByAltText('Ski trails')).not.toBeInTheDocument();

    fireEvent.click(screen.getByAltText('Cracked tree').closest('button')!);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Open full image in new tab/i })).toBeInTheDocument();
    });
    expect(screen.getByText('Storage: inspections/1/cracked-tree.jpg')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete image' })).toBeInTheDocument();

    const user = userEvent.setup();
    const close = screen.getByRole('button', { name: 'Close image' });
    screen.getByRole('button', { name: 'Cracked tree' }).focus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(close).not.toBeInTheDocument();
  });
});
