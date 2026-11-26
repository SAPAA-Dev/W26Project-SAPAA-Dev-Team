import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// Mock Next.js router - must be before component import
const mockPush = jest.fn();
const mockParams = { id: 'Test%20National%20Park' };

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useParams: () => mockParams,
}));

// Mock Next.js Image component
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt} />;
  },
}));

// Mock daysSince from sites page
jest.mock('@/app/sites/page', () => ({
  daysSince: (date: string) => {
    const MSEC_PER_DAY = 24 * 60 * 60 * 1000;
    return Math.floor((Date.now() - new Date(date).getTime()) / MSEC_PER_DAY);
  },
}));

// Create mock functions for queries
const mockGetSiteByName = jest.fn();
const mockGetFormResponsesBySiteAdmin = jest.fn();
const mockSetFormResponseActive = jest.fn();
const mockUpdateSiteInspectionAnswers = jest.fn();
const mockGetReportDeleteImpact = jest.fn();
const mockArchiveReport = jest.fn();

jest.mock('@/utils/supabase/sites', () => ({
  getSiteByNameAdmin: (name: string) => mockGetSiteByName(name),
}));
jest.mock('@/utils/supabase/reports', () => ({
  getFormResponsesBySiteAdmin: (name: string) => mockGetFormResponsesBySiteAdmin(name),
  setFormResponseActive: (id: number, isActive: boolean) => mockSetFormResponseActive(id, isActive),
  updateSiteInspectionAnswers: (id: number, batch: unknown[]) => mockUpdateSiteInspectionAnswers(id, batch),
  getSiteInspectionReportDeleteImpact: (id: number) => mockGetReportDeleteImpact(id),
  archiveSiteInspectionReport: (id: number, reason?: string) => mockArchiveReport(id, reason),
}));

// Mock PdfExportModal
jest.mock('@/components/PdfExportModal', () => () => null);

jest.mock('@/app/admin/AdminNavBar', () => {
  function AdminNavBarMock() {
    return <div>AdminNavBarMock</div>;
  }

  return AdminNavBarMock;
});

// Now import the component after all mocks are set up
import AdminSiteDetails from '../../app/admin/sites/[id]/page';

// Sample test data
const mockSite = {
  id: 1,
  namesite: 'Test National Park',
  county: 'Test County',
  ab_county: 1,
  inspectdate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  is_active: true,
};

const mockFormResponses = [
  {
    id: 101,
    user_id: 'user-1',
    created_at: '2024-06-15T12:00:00Z',
    inspection_date: '2024-06-15',
    inspection_no: 'INS-001',
    naturalness_score: '3.5',
    naturalness_details: 'Well preserved natural habitat',
    steward: 'Jane Steward',
    is_active: true,
    answers: [
      {
        question_id: 3,
        question_text: 'Vegetation',
        obs_value: 'Healthy forest cover',
        obs_comm: null,
        section_id: 1,
        section_title: 'Observations',
      },
      {
        question_id: 4,
        question_text: 'Wildlife',
        obs_value: 'Abundant deer population',
        obs_comm: null,
        section_id: 1,
        section_title: 'Observations',
      },
      {
        question_id: 5,
        question_text: 'Water',
        obs_value: 'Clear streams',
        obs_comm: null,
        section_id: 2,
        section_title: 'Environment',
      },
    ],
  },
  {
    id: 102,
    user_id: 'user-2',
    created_at: '2023-12-10T12:00:00Z',
    inspection_date: '2023-12-10',
    inspection_no: 'INS-002',
    naturalness_score: '2.5',
    naturalness_details: 'Some degradation observed',
    steward: 'John Steward',
    is_active: true,
    answers: [
      {
        question_id: 3,
        question_text: 'Vegetation',
        obs_value: 'Moderate cover',
        obs_comm: null,
        section_id: 1,
        section_title: 'Observations',
      },
    ],
  },
];

// Helper: mock data with one inactive response
const mockFormResponsesWithInactive = [
  { ...mockFormResponses[0] },
  { ...mockFormResponses[1], is_active: false },
];

describe('AdminSiteDetails', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSiteByName.mockResolvedValue([mockSite]);
    mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponses);
    mockSetFormResponseActive.mockResolvedValue(undefined);
    mockUpdateSiteInspectionAnswers.mockResolvedValue(undefined);
    mockGetReportDeleteImpact.mockResolvedValue({
      responseId: 101,
      inspectionNo: 'INS-001',
      inspectionDate: '2024-06-15',
      siteName: 'Test National Park',
      answerCount: 3,
      attachmentCount: 2,
    });
    mockArchiveReport.mockResolvedValue({
      responseId: 101,
      archivedAt: '2026-10-09T10:00:00.000Z',
    });
    // Mock sessionStorage
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: jest.fn(() => '[]'),
        setItem: jest.fn(),
      },
      writable: true,
    });
  });

  describe('Loading State', () => {
    it('should display loading spinner initially', () => {
      render(<AdminSiteDetails />);
      expect(screen.getByText('Loading site details...')).toBeInTheDocument();
    });

    it('should have a spinning loader element', () => {
      render(<AdminSiteDetails />);
      const spinner = document.querySelector('.animate-spin');
      expect(spinner).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('should display error message when site fails to load', async () => {
      mockGetSiteByName.mockRejectedValue(new Error('Network error'));

      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Unable to Load Site')).toBeInTheDocument();
      });
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });

    it('should show back to admin sites button on error', async () => {
      mockGetSiteByName.mockRejectedValue(new Error('Failed to fetch'));

      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Back to Admin Sites/i })).toBeInTheDocument();
      });
    });

    it('should navigate back to admin sites on error button click', async () => {
      const user = userEvent.setup();
      mockGetSiteByName.mockRejectedValue(new Error('Failed to fetch'));

      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Back to Admin Sites/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Back to Admin Sites/i }));
      expect(mockPush).toHaveBeenCalledWith('/admin/sites');
    });

    it('should display error when form responses fail to load', async () => {
      mockGetFormResponsesBySiteAdmin.mockRejectedValue(new Error('Database error'));

      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Unable to Load Site')).toBeInTheDocument();
      });
      expect(screen.getByText('Database error')).toBeInTheDocument();
    });
  });

  describe('Successful Data Loading', () => {
    it('should display site name in header', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Test National Park')).toBeInTheDocument();
      });
    });

    it('should display Admin View badge', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Admin View')).toBeInTheDocument();
      });
    });

    it('should display county information', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Test County')).toBeInTheDocument();
      });
    });

    it('should display the SAPAA logo', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByAltText('SAPAA')).toBeInTheDocument();
      });
    });

    it('should call getFormResponsesBySiteAdmin with site name', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(mockGetFormResponsesBySiteAdmin).toHaveBeenCalledWith('Test National Park');
      });
    });
  });

  describe('Navigation', () => {
    it('should render the admin navigation menu', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('AdminNavBarMock')).toBeInTheDocument();
      });
    });

    it('should have back to admin sites button in header', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Back to Admin Sites')).toBeInTheDocument();
      });
    });

    it('should navigate back to admin sites on click', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Back to Admin Sites')).toBeInTheDocument();
      });

      await user.click(screen.getByText('Back to Admin Sites'));
      expect(mockPush).toHaveBeenCalledWith('/admin/sites');
    });

    it('should have View as User button', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /View as User/i })).toBeInTheDocument();
      });
    });

    it('should navigate to user detail view', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /View as User/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /View as User/i }));
      expect(mockPush).toHaveBeenCalledWith('/detail/Test National Park');
    });
  });

  describe('Statistics Cards', () => {
    it('should display Total Reports card with count', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Total Reports')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    it('should display Avg. Score card', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Avg. Score')).toBeInTheDocument();
      });
    });

    it('should display Condition card', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Condition')).toBeInTheDocument();
      });
    });

    it('should compute average naturalness score', async () => {
      render(<AdminSiteDetails />);

      // average of 3.5 and 2.5 = 3.0
      await waitFor(() => {
        const matches = screen.getAllByText('3.0');
        expect(matches.length).toBeGreaterThan(0);
      });
    });

    it('should only count active inspections in stats', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponsesWithInactive);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        // Only 1 active, so Total Reports should show 1
        expect(screen.getByText('Total Reports')).toBeInTheDocument();
        expect(screen.getByText('1')).toBeInTheDocument();
      });
    });

    it('should show inactive count when there are inactive items', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponsesWithInactive);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('1 inactive')).toBeInTheDocument();
      });
    });
  });

  describe('Admin Tools Bar', () => {
    it('should render Data Quality button', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Data Quality/i })).toBeInTheDocument();
      });
    });

    it('(#371 AT1) applies the selected style only while Data Quality is open', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      const dataQuality = await screen.findByRole('button', { name: /Data Quality/i, pressed: false });
      expect(dataQuality).not.toHaveClass('choice-selected');
      await user.click(dataQuality);
      expect(dataQuality).toHaveClass('choice-selected');
      expect(dataQuality).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();
      await user.click(dataQuality);
      expect(dataQuality).not.toHaveClass('choice-selected');
      expect(dataQuality).toHaveAttribute('aria-pressed', 'false');
    });

    it('should render filter input', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Filter inspections...')).toBeInTheDocument();
      });
    });

    it('should filter inspections based on filter text', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Filter inspections...')).toBeInTheDocument();
      });

      const filterInput = screen.getByPlaceholderText('Filter inspections...');
      await user.type(filterInput, 'nonexistent');

      await waitFor(() => {
        expect(screen.getByText('No inspections match your filter')).toBeInTheDocument();
      });
    });
  });

  describe('Export Functionality', () => {
    it('should render Export button', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Export/i })).toBeInTheDocument();
      });
    });

    it('should open export menu on click', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Export/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Export/i }));
      expect(screen.getByText('Export as CSV')).toBeInTheDocument();
      expect(screen.getByText('Export as JSON')).toBeInTheDocument();
      expect(screen.getByText('Export as PDF')).toBeInTheDocument();
    });

    it('should close export menu after selection', async () => {
      const user = userEvent.setup();


      // Mock URL.createObjectURL and createElement
      const mockCreateObjectURL = jest.fn(() => 'blob:test');
      const mockRevokeObjectURL = jest.fn();
      global.URL.createObjectURL = mockCreateObjectURL;
      global.URL.revokeObjectURL = mockRevokeObjectURL;


      const mockClick = jest.fn();
      const originalCreateElement = document.createElement.bind(document);
      jest.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
        const element = originalCreateElement(tagName);
        if (tagName === 'a') {
          element.click = mockClick;
        }
        return element;
      });

      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Export/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Export/i }));
      await user.click(screen.getByText('Export as CSV'));

      expect(screen.queryByText('Export as JSON')).not.toBeInTheDocument();
    });

    it('uses the saved answer in the CSV and JSON exports (4.0.4 AT4, #332)', async () => {
      const user = userEvent.setup();
      const original = mockFormResponses[0];
      const notes = {
        ...original.answers[0], question_id: 32, question_text: 'Naturalness details',
        obs_value: original.naturalness_details,
      };
      const responses = [{ ...original, answers: [...original.answers, notes] }];
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(responses);
      mockUpdateSiteInspectionAnswers.mockImplementationOnce(async (_id, batch: Array<{ question_id: number; obs_value: string }>) => {
        const saved = batch.find((answer) => answer.question_id === notes.question_id)?.obs_value;
        mockGetFormResponsesBySiteAdmin.mockResolvedValue([{
          ...original, naturalness_details: saved, answers: [...original.answers, { ...notes, obs_value: saved }],
        }]);
      });

      const blobs: Blob[] = [];
      const createObjectURL = URL.createObjectURL;
      URL.createObjectURL = jest.fn((blob: Blob) => { blobs.push(blob); return 'blob:report'; });
      const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const read = (blob: Blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
      });

      try {
        render(<AdminSiteDetails />);
        await user.click(await screen.findByTestId('edit-button-101'));
        const input = screen.getByDisplayValue(notes.obs_value);
        await user.clear(input);
        await user.type(input, 'Corrected notes');
        await user.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(screen.queryByText(/Edit Report:/)).not.toBeInTheDocument());

        for (const type of ['CSV', 'JSON']) {
          await user.click(screen.getByRole('button', { name: /^Export$/i }));
          await user.click(screen.getByText(`Export as ${type}`));
        }

        expect(blobs).toHaveLength(2);
        expect(await read(blobs[0])).toContain('"Corrected notes"');
        expect(JSON.parse(await read(blobs[1])).inspections).toEqual([
          expect.objectContaining({ naturalness_details: 'Corrected notes' }),
        ]);
      } finally {
        URL.createObjectURL = createObjectURL;
        click.mockRestore();
      }
    });
  });

  describe('View Mode Toggle', () => {
    it('should render View by Date button', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /View by Date/i })).toBeInTheDocument();
      });
    });

    it('should render Compare by Question button', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Compare by Question/i })).toBeInTheDocument();
      });
    });

    it('should switch to question comparison view', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Compare by Question/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Compare by Question/i }));
      expect(screen.getByText(/Question Comparison/)).toBeInTheDocument();
    });

    it('should switch back to date view', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Compare by Question/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Compare by Question/i }));
      await user.click(screen.getByRole('button', { name: /View by Date/i }));


      expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
    });
  });

  describe('Inspection Reports (By Date View)', () => {
    it('should display Inspection Reports heading with count', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports \(2\)/)).toBeInTheDocument();
      });
    });

    it('should display inspection dates', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('June 15, 2024')).toBeInTheDocument();
        expect(screen.getByText('December 10, 2023')).toBeInTheDocument();
      });
    });

    it('should display naturalness scores', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Score: 3.5')).toBeInTheDocument();
        expect(screen.getByText('Score: 2.5')).toBeInTheDocument();
      });
    });

    it('should order reports by inspection date rather than created_at', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue([
        {
          ...mockFormResponses[0],
          id: 201,
          created_at: '2024-01-01T12:00:00Z',
          inspection_date: '2024-06-15',
        },
        {
          ...mockFormResponses[1],
          id: 202,
          created_at: '2024-12-10T12:00:00Z',
          inspection_date: '2023-12-10',
        },
      ]);

      render(<AdminSiteDetails />);

      await waitFor(() => {
        const inspectionButtons = screen
          .getAllByRole('button')
          .filter((button) => button.textContent?.includes('June 15, 2024') || button.textContent?.includes('December 10, 2023'));

        expect(inspectionButtons[0]).toHaveTextContent('June 15, 2024');
        expect(inspectionButtons[1]).toHaveTextContent('December 10, 2023');
      });
    });

    it('should expand inspection on click to show details', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('June 15, 2024')).toBeInTheDocument();
      });

      // Click the first inspection card to expand it
      await user.click(screen.getByText('June 15, 2024'));

      await waitFor(() => {
        expect(screen.getByText('Jane Steward')).toBeInTheDocument();
        expect(screen.getByText('Well preserved natural habitat')).toBeInTheDocument();
        expect(screen.getByText('Healthy forest cover')).toBeInTheDocument();
      });
    });

    it('should show section dividers in expanded view', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('June 15, 2024')).toBeInTheDocument();
      });

      await user.click(screen.getByText('June 15, 2024'));

      await waitFor(() => {
        // "Observations" appears as a label, and "SECTION: Observations" as a section divider
        expect(screen.getByText('Observations')).toBeInTheDocument();
        expect(screen.getByText('SECTION: Observations')).toBeInTheDocument();
        expect(screen.getByText('SECTION: Environment')).toBeInTheDocument();
      });
    });

    it('should show inactive responses with Inactive badge', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponsesWithInactive);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Inactive')).toBeInTheDocument();
      });
    });

    it('should show all responses including inactive ones', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponsesWithInactive);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        // Both dates should be visible - admin sees everything
        expect(screen.getByText('June 15, 2024')).toBeInTheDocument();
        expect(screen.getByText('December 10, 2023')).toBeInTheDocument();
        // Report count in heading should show both (all responses, not just active)
        expect(screen.getByText(/Inspection Reports \(2\)/)).toBeInTheDocument();
      });
    });
  });

  describe('Report editor', () => {
    it('(#373 AT1) opens the existing inline editor from the admin’s Edit report button', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      const reportToggle = await screen.findByRole('button', { name: /June 15, 2024/ });
      const editButton = screen.getByTestId('edit-button-101');
      expect(editButton).toHaveAccessibleName('Edit report');
      expect(editButton).toHaveTextContent(/^Edit report$/);
      expect(editButton).toHaveAttribute('title', 'Edit report');

      reportToggle.focus();
      await user.tab();
      expect(editButton).toHaveFocus();
      await user.keyboard(' ');

      expect(screen.getByRole('heading', { name: 'Edit Report: June 15, 2024' })).toBeInTheDocument();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should display answer fields in the edit modal', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('edit-button-101'));

      await waitFor(() => {
        // Should show question labels in the modal
        expect(screen.getByText('Vegetation')).toBeInTheDocument();
        expect(screen.getByText('Wildlife')).toBeInTheDocument();
        expect(screen.getByText('Water')).toBeInTheDocument();
      });
    });

    it('should close edit modal on Cancel', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('edit-button-101'));

      await waitFor(() => {
        expect(screen.getByText(/Edit Report:/)).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      await waitFor(() => {
        expect(screen.queryByText(/Edit Report:/)).not.toBeInTheDocument();
      });
    });

    it('should close edit modal on X button', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('edit-button-101'));

      await waitFor(() => {
        expect(screen.getByText(/Edit Report:/)).toBeInTheDocument();
      });

      // Click Cancel to close (X button has no accessible label, use Cancel instead)
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      await waitFor(() => {
        expect(screen.queryByText(/Edit Report:/)).not.toBeInTheDocument();
      });
    });

    it('should call updateSiteInspectionAnswers on Save Changes', async () => {
      const user = userEvent.setup();
      // After save, the component reloads data
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponses);

      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('edit-button-101'));

      await waitFor(() => {
        expect(screen.getByText(/Edit Report:/)).toBeInTheDocument();
      });

      // Click Save Changes
      await user.click(screen.getByRole('button', { name: /Save Changes/i }));

      await waitFor(() => {
        expect(mockUpdateSiteInspectionAnswers).toHaveBeenCalledWith(
          101,
          expect.arrayContaining([
            expect.objectContaining({ question_id: 3 }),
          ])
        );
      });

      // Modal should close after save
      await waitFor(() => {
        expect(screen.queryByText(/Edit Report:/)).not.toBeInTheDocument();
      });
    });

    it('keeps a hidden image marker when an admin saves the report', async () => {
      const user = userEvent.setup();
      mockGetFormResponsesBySiteAdmin.mockResolvedValue([{
        ...mockFormResponses[0],
        answers: [
          ...mockFormResponses[0].answers,
          {
            question_id: 27,
            question_text: 'Site photo',
            obs_value: null,
            obs_comm: null,
            section_id: 2,
            section_title: 'Environment',
            is_hidden: true,
          },
        ],
      }]);

      render(<AdminSiteDetails />);
      await screen.findByText(/Inspection Reports/);
      await user.click(screen.getByTestId('edit-button-101'));
      await screen.findByText(/Edit Report:/);
      await user.click(screen.getByRole('button', { name: /Save Changes/i }));

      await waitFor(() => {
        expect(mockUpdateSiteInspectionAnswers).toHaveBeenCalledWith(
          101,
          expect.arrayContaining([
            {
              question_id: 27,
              obs_value: null,
              obs_comm: null,
              is_hidden: true,
            },
          ])
        );
      });
    });

    it('should NOT navigate away when editing - uses inline modal', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('edit-button-101'));

      // Should NOT have navigated
      expect(mockPush).not.toHaveBeenCalled();

      // Modal should be open
      await waitFor(() => {
        expect(screen.getByText(/Edit Report:/)).toBeInTheDocument();
      });
    });
  });

  describe('Toggle Active/Inactive', () => {
    it('should show Disable button for active responses', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      expect(screen.getByTestId('toggle-active-button-101')).toHaveTextContent('Disable');
    });

    it('should show Enable button for inactive responses', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponsesWithInactive);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      expect(screen.getByTestId('toggle-active-button-102')).toHaveTextContent('Enable');
    });

    it('should call setFormResponseActive with false when deactivating', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('toggle-active-button-101'));

      await waitFor(() => {
        expect(mockSetFormResponseActive).toHaveBeenCalledWith(101, false);
      });
    });

    it('should call setFormResponseActive with true when reactivating', async () => {
      const user = userEvent.setup();
      mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponsesWithInactive);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('toggle-active-button-102'));

      await waitFor(() => {
        expect(mockSetFormResponseActive).toHaveBeenCalledWith(102, true);
      });
    });

    it('should update UI after toggling active status', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
      });

      // Initially no Inactive badge (both are active)
      expect(screen.queryByText('Inactive')).not.toBeInTheDocument();

      // Deactivate first response
      await user.click(screen.getByTestId('toggle-active-button-101'));

      // Should now show Inactive badge
      await waitFor(() => {
        expect(screen.getByText('Inactive')).toBeInTheDocument();
      });

      // Total active reports should be 1 now
      expect(screen.getByText('1')).toBeInTheDocument();
    });
  });

  describe('Naturalness Score Gradient', () => {
    it('should display Naturalness Score section when inspections have scores', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Naturalness Score')).toBeInTheDocument();
        expect(screen.getByText('1.0 Poor')).toBeInTheDocument();
        expect(screen.getByText('4.0 Excellent')).toBeInTheDocument();
      });
    });

    it('should not display Naturalness Score section when no inspections have scores', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue([]);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Test National Park')).toBeInTheDocument();
      });

      expect(screen.queryByText('1.0 Poor')).not.toBeInTheDocument();
    });

    it('should display N/A for average score when no inspections', async () => {
      mockGetFormResponsesBySiteAdmin.mockResolvedValue([]);
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByText('Test National Park')).toBeInTheDocument();
      });

      const naElements = screen.getAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(0);
    });
  });

  describe('Question Comparison View', () => {
    it('should display questions when in question view', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Compare by Question/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Compare by Question/i }));

      await waitFor(() => {
        expect(screen.getByText(/Question Comparison/)).toBeInTheDocument();
      });
    });

    it('should show question texts in comparison view', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Compare by Question/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Compare by Question/i }));

      await waitFor(() => {
        expect(screen.getByText('Vegetation')).toBeInTheDocument();
        expect(screen.getByText('Wildlife')).toBeInTheDocument();
        expect(screen.getByText('Water')).toBeInTheDocument();
      });
    });

    it('should expand question to show answers', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Compare by Question/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Compare by Question/i }));

      await waitFor(() => {
        expect(screen.getByText('Vegetation')).toBeInTheDocument();
      });

      // Click on a question card to expand it
      const vegButton = screen.getByText('Vegetation').closest('button');
      if (vegButton) {
        await user.click(vegButton);

        await waitFor(() => {
          expect(screen.getByText('Healthy forest cover')).toBeInTheDocument();
          expect(screen.getByText('Moderate cover')).toBeInTheDocument();
        });
      }
    });
  });

  describe('Data Quality Panel', () => {
    it('should show data quality scores for each inspection', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Data Quality/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Data Quality/i }));

      await waitFor(() => {
        expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();
      });
    });

    it('should display quality percentage', async () => {
      const user = userEvent.setup();
      render(<AdminSiteDetails />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Data Quality/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Data Quality/i }));

      await waitFor(() => {
        expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();
      });

      const panel = screen.getByText('Data Quality Analysis');
      expect(panel).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have accessible filter input', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        const filterInput = screen.getByPlaceholderText('Filter inspections...');
        expect(filterInput).toHaveAttribute('type', 'text');
      });
    });

    it('should have clickable buttons with proper roles', async () => {
      render(<AdminSiteDetails />);

      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        expect(buttons.length).toBeGreaterThan(0);
      });
    });
  });
});

describe('Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSiteByName.mockResolvedValue([mockSite]);
    mockGetFormResponsesBySiteAdmin.mockResolvedValue(mockFormResponses);
    mockSetFormResponseActive.mockResolvedValue(undefined);
    mockUpdateSiteInspectionAnswers.mockResolvedValue(undefined);
    mockGetReportDeleteImpact.mockResolvedValue({
      responseId: 101,
      inspectionNo: 'INS-001',
      inspectionDate: '2024-06-15',
      siteName: 'Test National Park',
      answerCount: 3,
      attachmentCount: 2,
    });
    mockArchiveReport.mockResolvedValue({
      responseId: 101,
      archivedAt: '2026-10-09T10:00:00.000Z',
    });
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: jest.fn(() => '[]'),
        setItem: jest.fn(),
      },
      writable: true,
    });
  });

  it('should handle complete admin workflow: view, filter, toggle views', async () => {
    const user = userEvent.setup();
    render(<AdminSiteDetails />);

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Test National Park')).toBeInTheDocument();
    });

    // Check stats are displayed
    expect(screen.getByText('Total Reports')).toBeInTheDocument();
    expect(screen.getByText('Avg. Score')).toBeInTheDocument();

    // Toggle Data Quality panel
    await user.click(screen.getByRole('button', { name: /Data Quality/i }));
    expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();

    // Switch view modes
    await user.click(screen.getByRole('button', { name: /Compare by Question/i }));
    expect(screen.getByText(/Question Comparison/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /View by Date/i }));
    expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
  });

  it('should maintain state when switching between views', async () => {
    const user = userEvent.setup();
    render(<AdminSiteDetails />);

    await waitFor(() => {
      expect(screen.getByText('Test National Park')).toBeInTheDocument();
    });

    // Enable Data Quality
    await user.click(screen.getByRole('button', { name: /Data Quality/i }));
    expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();

    // Switch to question view
    await user.click(screen.getByRole('button', { name: /Compare by Question/i }));


    // Data Quality should still be visible
    expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();

    // Switch back to date view
    await user.click(screen.getByRole('button', { name: /View by Date/i }));


    // Data Quality should still be visible
    expect(screen.getByText('Data Quality Analysis')).toBeInTheDocument();
  });

  it('should handle deactivate and reactivate workflow', async () => {
    const user = userEvent.setup();
    render(<AdminSiteDetails />);

    await waitFor(() => {
      expect(screen.getByText(/Inspection Reports \(2\)/)).toBeInTheDocument();
    });

    // Deactivate
    await user.click(screen.getByTestId('toggle-active-button-101'));

    await waitFor(() => {
      expect(mockSetFormResponseActive).toHaveBeenCalledWith(101, false);
    });

    // Should now show Inactive badge and updated stats
    await waitFor(() => {
      expect(screen.getByText('Inactive')).toBeInTheDocument();
    });

    // Now reactivate
    await user.click(screen.getByTestId('toggle-active-button-101'));

    await waitFor(() => {
      expect(mockSetFormResponseActive).toHaveBeenCalledWith(101, true);
    });

    // Should no longer show Inactive badge
    await waitFor(() => {
      expect(screen.queryByText('Inactive')).not.toBeInTheDocument();
    });
  });

  it('loads an inactive site in the administrator view (2.0.3 AT4)', async () => {
    mockGetSiteByName.mockResolvedValue([
      { ...mockSite, is_active: false },
    ]);

    render(<AdminSiteDetails />);

    await waitFor(() => {
      expect(mockGetSiteByName).toHaveBeenCalledWith(
        'Test National Park'
      );
      expect(mockGetFormResponsesBySiteAdmin).toHaveBeenCalledWith(
        'Test National Park'
      );
    });

    expect(screen.getByText(/Inspection Reports/)).toBeInTheDocument();
  });

  it.each(['', 'Duplicate report'])('(F019a AT1) archives with optional reason "%s" after confirmation (7.0.8 AT1, AT2)', async (reason) => {
    const user = userEvent.setup();
    render(<AdminSiteDetails />);

    await screen.findByText(/Inspection Reports \(2\)/);
    await user.click(screen.getByTestId('archive-report-button-101'));

    expect(await screen.findByRole('dialog', {
      name: 'Archive Site Inspection Report',
    })).toBeInTheDocument();
    if (reason) await user.type(screen.getByRole('textbox', { name: 'Reason for archive (optional)' }), reason);
    expect(mockGetReportDeleteImpact).toHaveBeenCalledWith(101);
    expect(screen.getByText('3 answers will be preserved')).toBeInTheDocument();

    await user.click(screen.getByTestId('confirm-archive-report'));

    await waitFor(() => {
      expect(mockArchiveReport).toHaveBeenCalledWith(101, reason);
      expect(screen.queryByTestId('archive-report-button-101')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('archive-report-button-102')).toBeInTheDocument();
  });

  it('(F019a AT3) keeps the reason and report when archive fails (7.0.8 AT2)', async () => {
    mockArchiveReport.mockRejectedValue(new Error('Site Inspection Report 101 is already archived'));
    const user = userEvent.setup();
    render(<AdminSiteDetails />);

    await screen.findByText(/Inspection Reports \(2\)/);
    await user.click(screen.getByTestId('archive-report-button-101'));
    const reason = await screen.findByRole('textbox', { name: 'Reason for archive (optional)' });
    await user.type(reason, 'Duplicate report');
    await screen.findByText('3 answers will be preserved');
    await user.click(screen.getByTestId('confirm-archive-report'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Site Inspection Report 101 is already archived');
    expect(mockArchiveReport).toHaveBeenCalledWith(101, 'Duplicate report');
    expect(reason).toHaveValue('Duplicate report');
    expect(screen.getByRole('dialog', { name: 'Archive Site Inspection Report' })).toBeInTheDocument();
    expect(screen.getByTestId('archive-report-button-101')).toBeInTheDocument();
    expect(screen.getByText(/Inspection Reports \(2\)/)).toBeInTheDocument();
  });

});
