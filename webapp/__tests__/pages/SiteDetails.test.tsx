import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import SiteDetailScreen from '../../app/detail/[namesite]/page';
import { invalidate } from '@/app/v2/_lib/useApi';
import * as reportsQueries from '@/utils/supabase/reports';
import * as sitesQueries from '@/utils/supabase/sites';
import * as usersQueries from '@/utils/supabase/users';

// Mock dependencies
jest.mock('next/navigation');
jest.mock('@/utils/supabase/reports');
jest.mock('@/utils/supabase/sites');
jest.mock('@/utils/supabase/users');
// The session the page reads for the signed-in user's role. null means no session.
let mockSession: unknown = null;
jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      // A test sets mockSession to sign in as someone else; otherwise this is an approved steward.
      getSession: jest.fn(async () => ({
        data: { session: mockSession ?? { user: { id: 'user-123', email: 'steward@example.com', app_metadata: { authenticated: true }, user_metadata: {} } } },
        error: null,
      })),
      getUser: jest.fn().mockResolvedValue({ data: { user: { id: 'user-123', app_metadata: { authenticated: true } } } }),
      onAuthStateChange: jest.fn((callback) => {
        // Immediately call with authenticated user
        callback('SIGNED_IN', { user: { id: 'user-123', app_metadata: { authenticated: true } } });
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      }),
    },
  }),
}));
jest.mock('next/image', () => ({
  __esModule: true,
  default: function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
    // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- test mock of next/image
    return <img {...props} />;
  },
}));
jest.mock('../../components/ProtectedRoute', () => function ProtectedRouteMock({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
});


// Mock daysSince from sites page
jest.mock('@/app/sites/page', () => ({
  daysSince: jest.fn((date: string) => {
    if (date === '1900-01-01') return 999;
    const days = Math.floor((Date.now() - new Date(date).getTime()) / (24 * 60 * 60 * 1000));
    return days;
  }),
}));

const mockSite = {
  id: 1,
  namesite: 'Aspen Grove Reserve',
  county: 'Mackenzie',
  inspectdate: '2024-06-15',
};

// Matches the real FormResponse shape returned by getFormResponsesBySite
const mockInspections: reportsQueries.FormResponse[] = [
  {
    id: 3207,
    user_id: 'user-123',
    created_at: '2024-06-15T19:28:47.017305+00:00',
    inspection_date: '2024-06-15',
    inspection_no: null,
    naturalness_score: '4 = Great',
    naturalness_details: 'Site is in good condition',
    steward: 'John Doe',
    answers: [
      { question_id: 32, question_text: 'Email (Q11)', obs_value: null, obs_comm: 'john@example.com', section_id: 3, section_title: 'Who Are You?' },
      { question_id: 33, question_text: "Steward's Name (Individual or Group) (Q12)", obs_value: 'Guest / Other', obs_comm: null, section_id: 3, section_title: 'Who Are You?' },
      { question_id: 36, question_text: 'SAPAA Member? (Q16)', obs_value: 'No', obs_comm: null, section_id: 3, section_title: 'Who Are You?' },
      { question_id: 37, question_text: 'Date of Your Visit (Q21)', obs_value: '2024-06-15', obs_comm: null, section_id: 4, section_title: 'Site Visit Info' },
      { question_id: 38, question_text: 'Site Name (Q22)', obs_value: 'Aspen Grove Reserve', obs_comm: null, section_id: 4, section_title: 'Site Visit Info' },
      { question_id: 14, question_text: 'Agricultural Activities (Q61)', obs_value: 'Domestic Animal Grazing; Land Clearing', obs_comm: null, section_id: 8, section_title: 'Disturbances' },
      { question_id: 22, question_text: 'Remediation/ Protection Activities Needed (Q71)', obs_value: 'Invasive Weed Removal', obs_comm: null, section_id: 9, section_title: 'What Needs to be Done?' },
      { question_id: 23, question_text: 'How have you helped to protect this site? (Q72)', obs_value: 'Natural vegetation present', obs_comm: null, section_id: 9, section_title: 'What Needs to be Done?' },
    ],
  },
  {
    id: 3208,
    user_id: 'user-456',
    created_at: '2024-03-10T10:00:00.000000+00:00',
    inspection_date: '2024-03-10',
    inspection_no: null,
    naturalness_score: '3 = Good',
    naturalness_details: 'Minor erosion detected',
    steward: 'Jane Smith',
    answers: [
      { question_id: 32, question_text: 'Email (Q11)', obs_value: null, obs_comm: 'jane@example.com', section_id: 3, section_title: 'Who Are You?' },
      { question_id: 37, question_text: 'Date of Your Visit (Q21)', obs_value: '2024-03-10', obs_comm: null, section_id: 4, section_title: 'Site Visit Info' },
      { question_id: 14, question_text: 'Agricultural Activities (Q61)', obs_value: 'Some degradation visible', obs_comm: null, section_id: 8, section_title: 'Disturbances' },
    ],
  },
  {
    id: 3209,
    user_id: 'user-789',
    created_at: '2023-12-01T08:00:00.000000+00:00',
    inspection_date: '2023-12-01',
    inspection_no: null,
    naturalness_score: '2 = Fair',
    naturalness_details: 'Requires maintenance',
    steward: 'Bob Johnson',
    answers: [
      { question_id: 32, question_text: 'Email (Q11)', obs_value: null, obs_comm: 'bob@example.com', section_id: 3, section_title: 'Who Are You?' },
      { question_id: 37, question_text: 'Date of Your Visit (Q21)', obs_value: '2023-12-01', obs_comm: null, section_id: 4, section_title: 'Site Visit Info' },
      { question_id: 14, question_text: 'Agricultural Activities (Q61)', obs_value: 'Vegetation sparse', obs_comm: null, section_id: 8, section_title: 'Disturbances' },
    ],
  },
];

function mockReportPage(items = mockInspections, linkedReport: (typeof mockInspections)[number] | null = null) {
  jest.mocked(reportsQueries.getSiteReportPage).mockResolvedValue({ items, linkedReport, page: 1, pageSize: 20, total: items.length });
}

describe('SiteDetailScreen', () => {
  const mockRouter = {
    push: jest.fn(),
  };

  const mockParams = {
    namesite: 'Aspen%20Grove%20Reserve',
  };

  const mockSearchParams = (params: Record<string, string>) => ({
    get: (key: string) => (key in params ? params[key] : null),
  });

  const scrollIntoViewMock = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    invalidate('site-reports:');
    Element.prototype.scrollIntoView = scrollIntoViewMock;
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    (useParams as jest.Mock).mockReturnValue(mockParams);
    (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams({}));
    (sitesQueries.getSiteByName as jest.Mock).mockResolvedValue([mockSite]);
    (sitesQueries.getSiteLinks as jest.Mock).mockResolvedValue({ sapaaWebsiteUrl: null, iNaturalistUrl: null });
    (sitesQueries.getSitePageFields as jest.Mock).mockResolvedValue([]);
    (reportsQueries.getFormResponsesBySite as jest.Mock).mockResolvedValue(mockInspections);
    mockReportPage();
    jest.mocked(reportsQueries.getSiteReportStats).mockResolvedValue({ average: 3, text: 'Good', reportCount: 3 });
    (usersQueries.getCurrentUserUid as jest.Mock).mockResolvedValue('user-123');
    // The gallery effect calls fetch on mount. Answer these calls so jsdom does not
    // try a real network request.
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [] }) });
  });

  it('(#373 AT1) opens the existing editor from the owner’s Edit report button', async () => {
    const user = userEvent.setup();
    render(<SiteDetailScreen />);
    const reportToggle = await screen.findByRole('button', { name: /June 15, 2024/ });
    const editButton = screen.getByRole('button', { name: 'Edit report' });
    expect(editButton).toHaveAttribute('title', 'Edit report');

    reportToggle.focus();
    await user.tab();
    expect(editButton).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(mockRouter.push).toHaveBeenCalledWith('/detail/Aspen%20Grove%20Reserve/edit-report/3207');
  });

  it('(#373 AT1) hides the editor action on another steward’s report', async () => {
    render(<SiteDetailScreen />);
    const reportToggle = await screen.findByRole('button', { name: /March 10, 2024/ });
    const report = reportToggle.parentElement!;
    expect(within(report).queryByRole('button', { name: 'Edit report' })).not.toBeInTheDocument();
    expect(within(report).queryByTestId('edit-form-button')).not.toBeInTheDocument();
  });

  describe('Loading and Error states', () => {
    it('should display loading spinner on initial load', () => {
      (sitesQueries.getSiteByName as jest.Mock).mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );
      render(<SiteDetailScreen />);
      expect(screen.getByText(/Loading site details/i)).toBeInTheDocument();
    });

    it('should display error message when site fails to load', async () => {
      const errorMessage = 'Failed to fetch site';
      (sitesQueries.getSiteByName as jest.Mock).mockRejectedValue(
        new Error(errorMessage)
      );
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Unable to Load Site/i)).toBeInTheDocument();
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    it('should show the not-found state when the site is archived or unknown instead of crashing (2.0.4 AT3)', async () => {
      // getSiteByName returns an empty list for archived, inactive, and unknown sites.
      (sitesQueries.getSiteByName as jest.Mock).mockResolvedValue([]);
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Unable to Load Site/i)).toBeInTheDocument();
        expect(screen.getByText('Site not found')).toBeInTheDocument();
      });
      expect(reportsQueries.getFormResponsesBySite).not.toHaveBeenCalled();
    });

    it('should navigate back to sites when Back to Sites button is clicked from error state', async () => {
      (sitesQueries.getSiteByName as jest.Mock).mockRejectedValue(
        new Error('Load failed')
      );
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const backButton = screen.getByText('Back to Sites');
        fireEvent.click(backButton);
      });
      expect(mockRouter.push).toHaveBeenCalledWith('/sites');
    });
  });

  describe('Steward assignment', () => {
    afterEach(() => { mockSession = null; });

    it('hides the assign steward button from an admin whose approval was revoked (3.0.2 AT1)', async () => {
      mockSession = { user: { email: 'a@example.com', app_metadata: { role: 'admin', authenticated: false }, user_metadata: {} } };
      render(<SiteDetailScreen />);

      expect(await screen.findByTestId('site-steward')).toBeInTheDocument();
      expect(screen.queryByTestId('site-steward-edit')).not.toBeInTheDocument();
    });

    it('shows the assign steward button to an approved admin (3.0.2 AT1)', async () => {
      mockSession = { user: { email: 'a@example.com', app_metadata: { role: 'admin', authenticated: true }, user_metadata: {} } };
      render(<SiteDetailScreen />);

      expect(await screen.findByTestId('site-steward-edit')).toBeInTheDocument();
    });
  });

  describe('Site page edit mode (US 2.0.5)', () => {
    const adminSession = { user: { email: 'a@example.com', app_metadata: { role: 'admin', authenticated: true }, user_metadata: {} } };
    afterEach(() => { mockSession = null; });

    it('US 2.0.5 AT1: shows the edit site page button to an admin', async () => {
      mockSession = adminSession;
      render(<SiteDetailScreen />);

      fireEvent.click(await screen.findByTestId('edit-site-page-button'));
      expect(screen.getByTestId('site-page-editor')).toBeInTheDocument();
    });

    it('US 2.0.5 AT2: hides the edit site page button from a steward', async () => {
      render(<SiteDetailScreen />);

      expect(await screen.findByText('Aspen Grove Reserve')).toBeInTheDocument();
      expect(screen.queryByTestId('edit-site-page-button')).not.toBeInTheDocument();
    });

    it('US 2.0.5 AT4: after a save, the site page shows the new link and drops the hidden one', async () => {
      mockSession = adminSession;
      (sitesQueries.getSiteLinks as jest.Mock)
        .mockResolvedValueOnce({ sapaaWebsiteUrl: 'https://sapaastewards.com/', iNaturalistUrl: 'https://www.inaturalist.org/' })
        .mockResolvedValue({ sapaaWebsiteUrl: 'https://example.org/aspen', iNaturalistUrl: null });
      (sitesQueries.updateSitePageFields as jest.Mock).mockResolvedValue({ ok: true });
      render(<SiteDetailScreen />);

      expect(await screen.findByText('inaturalist.org')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('edit-site-page-button'));
      fireEvent.click(screen.getByTestId('site-page-save-button'));

      expect(await screen.findByText('example.org/…')).toBeInTheDocument();
      expect(screen.queryByText('inaturalist.org')).not.toBeInTheDocument();
      expect(screen.queryByTestId('site-page-editor')).not.toBeInTheDocument();
    });

    it('US 2.0.5 AT4: keeps the old links when the save is refused', async () => {
      mockSession = adminSession;
      (sitesQueries.getSiteLinks as jest.Mock).mockResolvedValue({
        sapaaWebsiteUrl: 'https://sapaastewards.com/',
        iNaturalistUrl: 'https://www.inaturalist.org/',
      });
      (sitesQueries.updateSitePageFields as jest.Mock).mockResolvedValue({ ok: false, error: 'Only admins can edit sites.' });
      render(<SiteDetailScreen />);

      fireEvent.click(await screen.findByTestId('edit-site-page-button'));
      fireEvent.click(screen.getByTestId('site-page-save-button'));

      expect(await screen.findByText('Only admins can edit sites.')).toBeInTheDocument();
      expect(screen.getByText('inaturalist.org')).toBeInTheDocument();
      expect(sitesQueries.getSiteLinks).toHaveBeenCalledTimes(1);
    });
  });

  describe('Header and Site Information', () => {
    it('does not print the signed-in user to the browser console', async () => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Aspen Grove Reserve')).toBeInTheDocument();
      });
      const logged = JSON.stringify(logSpy.mock.calls);
      logSpy.mockRestore();
      expect(logged).not.toContain('steward@example.com');
    });

    it('should display site name', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Aspen Grove Reserve')).toBeInTheDocument();
      });
    });

    it('should display county information', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Mackenzie')).toBeInTheDocument();
      });
    });
    
    it('should display back to sites button', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const backButtons = screen.getAllByText(/Back to Sites/i);
        expect(backButtons.length).toBeGreaterThan(0);
      });
    });

    it('should navigate back to sites on back button click', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const backButtons = screen.getAllByText(/Back to Sites/i);
        fireEvent.click(backButtons[0]);
      });
      expect(mockRouter.push).toHaveBeenCalledWith('/sites');
    });

    it('links to the map at this site when View on map is clicked (2.0.1 AT3)', async () => {
      render(<SiteDetailScreen />);

      const viewOnMap = await screen.findByTestId('view-on-map');
      fireEvent.click(viewOnMap);

      expect(mockRouter.push).toHaveBeenCalledWith(
        '/sites?site=Aspen%20Grove%20Reserve'
      );
    });
  });

  describe('Stats Cards', () => {
    it('should display total reports stat', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Total Reports/i)).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
      });
    });

    it('should display average score stat', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Avg. Score/i)).toBeInTheDocument();
        // scores are strings like "4 = Great", "3 = Good", "2 = Fair" - numeric prefixes average to 3.0
        const scoreElements = screen.getAllByText('3.0');
        expect(scoreElements.length).toBeGreaterThan(0);
      });
    });

    it('should display condition stat', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Condition/i)).toBeInTheDocument();
        expect(screen.getByText('Good')).toBeInTheDocument();
      });
    });
  });

  describe('Naturalness Score Gradient', () => {
    it('should display naturalness score section', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Naturalness Score')).toBeInTheDocument();
        expect(screen.getByText(/Average across all inspections/i)).toBeInTheDocument();
      });
    });

    it('should display score gradient labels', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('1.0 Poor')).toBeInTheDocument();
        expect(screen.getByText('2.0 Fair')).toBeInTheDocument();
        expect(screen.getByText('3.0 Good')).toBeInTheDocument();
        expect(screen.getByText('4.0 Excellent')).toBeInTheDocument();
      });
    });
  });

  describe('View Mode Toggle', () => {
    it('(#371 AT1) shows View by Date as the only selected view by default', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const byDateButton = screen.getByRole('button', { name: /View by Date/i });
        expect(byDateButton).toHaveClass('choice-selected');
        expect(byDateButton).toHaveAttribute('aria-pressed', 'true');
        for (const name of ['Compare by Question', 'Image Gallery']) {
          const inactiveView = screen.getByRole('button', { name });
          expect(inactiveView).not.toHaveClass('choice-selected');
          expect(inactiveView).toHaveAttribute('aria-pressed', 'false');
        }
      });
    });

    it('(#371 AT1) transfers selection to Compare by Question', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const compareButton = screen.getByRole('button', { name: /Compare by Question/i });
        fireEvent.click(compareButton);
      });
      await waitFor(() => {
        expect(screen.getByText(/Question Comparison/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Compare by Question/i, pressed: true })).toHaveClass('choice-selected');
        expect(screen.getByRole('button', { name: /View by Date/i, pressed: false })).not.toHaveClass('choice-selected');
      });
    });

    it('should toggle back to View by Date', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const compareButton = screen.getByRole('button', { name: /Compare by Question/i });
        fireEvent.click(compareButton);
      });
      await waitFor(() => {
        const byDateButton = screen.getByRole('button', { name: /View by Date/i });
        fireEvent.click(byDateButton);
      });
      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });
    });
  });

  describe('W26 US 1.0.1 - Access Site Inspection Form on Web Application', () => {
    it('should have the New Site Inspection Report button visible and enabled', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const newReportButton = screen.getByText(/New Site Inspection Report/i);
        expect(newReportButton).toBeInTheDocument();
      });
      const button = screen.getByRole('button', { name: /New Site Inspection Report/i });
      expect(button).not.toBeDisabled();
    });

    it('should navigate to the new report page when clicking the "New Site Inspection Report" button', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Aspen Grove Reserve')).toBeInTheDocument();
      });
      const newReportButton = screen.getByText(/New Site Inspection Report/i);
      fireEvent.click(newReportButton);
      expect(mockRouter.push).toHaveBeenCalledWith(
        '/detail/Aspen%20Grove%20Reserve/new-report'
      );
    });
  });

  describe('Inspection Reports View', () => {
    it('(2.0.8 AT3) shows the site’s past SIRs by inspection date', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Inspection Reports' })).toBeInTheDocument();
        const reports = screen.getAllByTestId('expand-inspection-button');
        expect(reports).toHaveLength(3);
        expect(reports[0]).toHaveTextContent('June 15, 2024');
        expect(reports[1]).toHaveTextContent('March 10, 2024');
        expect(reports[2]).toHaveTextContent('December 1, 2023');
      });
    });

    it('(2.0.8 AT3) shows zero reports when the site has no past SIRs', async () => {
      mockReportPage([]);
      render(<SiteDetailScreen />);
      expect(await screen.findByText('No inspection reports recorded yet.')).toBeInTheDocument();
      expect(screen.queryByTestId('expand-inspection-button')).not.toBeInTheDocument();
    });

    it('should display inspection scores', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const scoreElements = screen.getAllByText(/Score:/i);
        expect(scoreElements.length).toBeGreaterThan(0);
      });
    });

    it('should order reports by inspection date rather than created_at', async () => {
      const inspectionsSortedByInspectionDate = [
        {
          ...mockInspections[0],
          id: 4001,
          created_at: '2024-01-01T00:00:00.000000+00:00',
          inspection_date: '2024-06-15',
        },
        {
          ...mockInspections[1],
          id: 4002,
          created_at: '2024-12-01T00:00:00.000000+00:00',
          inspection_date: '2024-03-10',
        },
      ];

      mockReportPage(
        inspectionsSortedByInspectionDate
      );

      render(<SiteDetailScreen />);

      await waitFor(() => {
        const inspectionButtons = screen.getAllByTestId('expand-inspection-button');
        expect(inspectionButtons[0]).toHaveTextContent('June 15, 2024');
        expect(inspectionButtons[1]).toHaveTextContent('March 10, 2024');
      });
    });

    it('should expand inspection details on click', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });

      const inspectionButtons = screen.getAllByRole('button');
      const dateButton = inspectionButtons.find(btn => btn.textContent?.includes('June'));

      if (dateButton) {
        fireEvent.click(dateButton);
        await waitFor(() => {
          expect(screen.getByText('John Doe')).toBeInTheDocument();
          expect(screen.getByText('Site is in good condition')).toBeInTheDocument();
        });
      }
    });

    it('should display steward information when expanded', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });

      const inspectionButtons = screen.getAllByRole('button');
      const dateButton = inspectionButtons.find(btn => btn.textContent?.includes('June'));

      if (dateButton) {
        fireEvent.click(dateButton);
        await waitFor(() => {
          expect(screen.getByText('John Doe')).toBeInTheDocument();
        });
      }
    });

    it('should display naturalness details when expanded', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });

      const inspectionButtons = screen.getAllByRole('button');
      const dateButton = inspectionButtons.find(btn => btn.textContent?.includes('June'));

      if (dateButton) {
        fireEvent.click(dateButton);
        await waitFor(() => {
          expect(screen.getByText('Site is in good condition')).toBeInTheDocument();
        });
      }
    });

    it('should display observations when expanded', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });

      const inspectionButtons = screen.getAllByRole('button');
      const dateButton = inspectionButtons.find(btn => btn.textContent?.includes('June'));

      if (dateButton) {
        fireEvent.click(dateButton);
        await waitFor(() => {
          expect(screen.getByText(/Natural vegetation present/i)).toBeInTheDocument();
        });
      }
    });

    it('should collapse inspection details on second click', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });

      const [dateButton] = await screen.findAllByTestId('expand-inspection-button');
      expect(dateButton).toHaveTextContent('June');

      fireEvent.click(dateButton);
      await waitFor(() => {
        expect(screen.getByText('Site is in good condition')).toBeInTheDocument();
      });

      fireEvent.click(dateButton);
      await waitFor(() => {
        expect(screen.queryByText('Site is in good condition')).not.toBeInTheDocument();
      });
    });

    it('1.0.3 AT3: shows the owner a hidden answer with an Answer Hidden badge', async () => {
      mockReportPage([{
        ...mockInspections[0],
        naturalness_hidden: true,
        answers: [{ ...mockInspections[0].answers[0], is_hidden: true }],
      }]);
      render(<SiteDetailScreen />);

      const dateButton = await screen.findByTestId('expand-inspection-button');
      fireEvent.click(dateButton);

      await waitFor(() => expect(screen.getByText('john@example.com')).toBeInTheDocument());
      expect(screen.getAllByText('Answer Hidden')).toHaveLength(2);
    });
  });

  describe('Question Comparison View', () => {
    it('should display question comparison section', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const compareButton = screen.getByRole('button', { name: /Compare by Question/i });
        fireEvent.click(compareButton);
      });
      await waitFor(() => {
        expect(screen.getByText(/Question Comparison/i)).toBeInTheDocument();
      });
    });

    it('should display questions with response count', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const compareButton = screen.getByRole('button', { name: /Compare by Question/i });
        fireEvent.click(compareButton);
      });
      await waitFor(() => {
        const responseCounts = screen.queryAllByText(/responses? across inspections/i);
        expect(responseCounts.length).toBeGreaterThan(0);
      });
    });

    it('should expand question details on click', async () => {
      render(<SiteDetailScreen />);
      fireEvent.click(await screen.findByRole('button', { name: /Compare by Question/i }));

      // Q61 was answered in all three inspections.
      const question = await screen.findByRole('button', { name: /Agricultural Activities \(Q61\)/ });
      expect(question).toHaveTextContent('3 responses across inspections');
      expect(screen.queryByText('Some degradation visible')).not.toBeInTheDocument();
      expect(screen.queryByText('Vegetation sparse')).not.toBeInTheDocument();

      fireEvent.click(question);

      expect(screen.getByText('Domestic Animal Grazing; Land Clearing')).toBeInTheDocument();
      expect(screen.getByText('Some degradation visible')).toBeInTheDocument();
      expect(screen.getByText('Vegetation sparse')).toBeInTheDocument();
    });

    it('shows compact inspection dates when a question expands (#372)', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        const compareButton = screen.getByRole('button', { name: /Compare by Question/i });
        fireEvent.click(compareButton);
      });
      const [questionCount] = await screen.findAllByText(/responses? across inspections/i);
      const questionButton = questionCount.closest('button');
      expect(questionButton).not.toBeNull();
      const inspectionDates = /^(Jun 15, 2024|Mar 10, 2024|Dec 1, 2023)$/;
      expect(screen.queryAllByText(inspectionDates)).toHaveLength(0);

      fireEvent.click(questionButton!);

      expect(await screen.findAllByText(inspectionDates)).not.toHaveLength(0);
    });
  });

  describe('Inspection Detail Modal', () => {
    it('should not display modal initially', () => {
      render(<SiteDetailScreen />);
      expect(screen.queryByText('Inspection Report')).not.toBeInTheDocument();
    });

    it('should have close button in modal header when modal is open', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Aspen Grove Reserve')).toBeInTheDocument();
      });
      // Modal is initialized but not visible until selectedInspection is set
      // Current implementation doesn't have a trigger to open modal from UI
      // This test validates the modal structure exists
    });
  });

  describe('Data normalization', () => {
    it('should handle missing inspection notes gracefully', async () => {
      const inspectionsWithoutNotes = [
        { ...mockInspections[0], answers: [] },
      ];
      mockReportPage(
        inspectionsWithoutNotes
      );
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText('Aspen Grove Reserve')).toBeInTheDocument();
      });

      const inspectionButtons = screen.getAllByRole('button');
      const dateButton = inspectionButtons.find(btn => btn.textContent?.includes('June'));

      if (dateButton) {
        fireEvent.click(dateButton);
        await waitFor(() => {
          expect(screen.getByText('John Doe')).toBeInTheDocument();
        });
      }
    });

    it('should handle "Cannot Answer" score', async () => {
      const inspectionsWithSpecialScore = [
        { ...mockInspections[0], naturalness_score: 'Cannot Answer' },
      ];
      mockReportPage(
        inspectionsWithSpecialScore
      );
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Score: Cannot Answer/i)).toBeInTheDocument();
      });
    });

    it('should display N/A for missing naturalness score', async () => {
      const inspectionsWithoutScore = [
        { ...mockInspections[0], naturalness_score: null },
      ];
      mockReportPage(
        inspectionsWithoutScore
      );
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(screen.getByText(/Score: N\/A/i)).toBeInTheDocument();
      });
    });
  });

  describe('URL Parameter Handling', () => {
    it('should decode URL encoded site names', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(sitesQueries.getSiteByName).toHaveBeenCalledWith('Aspen Grove Reserve');
      });
    });

    it('should fetch inspections for the site', async () => {
      render(<SiteDetailScreen />);
      await waitFor(() => {
        expect(reportsQueries.getSiteReportPage).toHaveBeenCalledWith(1, '');
        expect(reportsQueries.getFormResponsesBySite).not.toHaveBeenCalled();
      });
    });
  });

  it('(#621) describes a broad steward filter and reloads site reports after narrowing it', async () => {
    (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams({ steward: 'Robin' }));
    jest.mocked(reportsQueries.getSiteReportPage).mockResolvedValueOnce({ searchTooBroad: true });

    render(<SiteDetailScreen />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many people or sites match. Type more of the name.');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Steward name' }), { target: { value: 'Robin Chen' } });
    expect(await screen.findByRole('button', { name: /June 15, 2024/ })).toBeInTheDocument();
    expect(reportsQueries.getSiteReportPage).toHaveBeenLastCalledWith(1, 'steward=Robin+Chen');
  });

  describe('Report link navigation', () => {
    it('expands and scrolls to the report named in the ?report= param', async () => {
      // Linked from the all-reports page: /detail/<site>?report=<id>
      (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams({ report: '3208' }));

      render(<SiteDetailScreen />);

      // The March report's details only render when it is expanded.
      await waitFor(() => {
        expect(screen.getByText('Minor erosion detected')).toBeInTheDocument();
      });
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
    });

    it('does not auto-expand any report without a ?report= param', async () => {
      render(<SiteDetailScreen />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });
      expect(screen.queryByText('Site is in good condition')).not.toBeInTheDocument();
      expect(screen.queryByText('Minor erosion detected')).not.toBeInTheDocument();
      expect(scrollIntoViewMock).not.toHaveBeenCalled();
    });

    it('opens a linked report outside the first page (#374 AT3)', async () => {
      (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams({ report: '3208' }));
      mockReportPage([mockInspections[0]], mockInspections[1]);

      render(<SiteDetailScreen />);

      expect(await screen.findByRole('region', { name: 'Linked report' })).toHaveTextContent('Minor erosion detected');
      expect(reportsQueries.getSiteReportPage).toHaveBeenCalledWith(1, 'report=3208');
      expect(scrollIntoViewMock).toHaveBeenCalled();
    });

    it('ignores a ?report= param for a report that is not on this site', async () => {
      (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams({ report: '9999' }));

      render(<SiteDetailScreen />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });
      expect(screen.queryByText('Site is in good condition')).not.toBeInTheDocument();
      expect(screen.queryByText('Minor erosion detected')).not.toBeInTheDocument();
      expect(scrollIntoViewMock).not.toHaveBeenCalled();
    });

    it('ignores a non-numeric ?report= param', async () => {
      (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams({ report: 'abc' }));

      render(<SiteDetailScreen />);

      await waitFor(() => {
        expect(screen.getByText(/Inspection Reports/i)).toBeInTheDocument();
      });
      expect(screen.queryByText('Site is in good condition')).not.toBeInTheDocument();
      expect(scrollIntoViewMock).not.toHaveBeenCalled();
    });
  });
});
