import React from 'react';
import { act, render, renderHook, screen, fireEvent, waitFor } from '@testing-library/react';
import { evictCachedRead, useApi } from '@/app/v2/_lib/useApi';
import { api } from '@/lib/api/v1/client';
import { completeSiteInspectionSubmission } from '@/utils/supabase/reports';
import NewReportPage from '../../app/detail/[namesite]/new-report/page';

// --- Mock setup ---

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('@/components/HeaderDropdown', () => () => null);
jest.mock('next/navigation', () => ({
  useParams: () => ({ namesite: 'Test%20Site' }),
  useRouter: () => ({ push: mockPush, back: mockBack }),
  usePathname: () => '/detail/Test%20Site/new-report',
}));

jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- test mock of next/image
  return <img {...props} alt={props.alt} />;
});

const mockGetQuestionsOnline = jest.fn();
const mockIsSteward = jest.fn();
const mockGetCurrentUserUid = jest.fn();
const mockGetCurrentSiteId = jest.fn();
const mockAddSiteInspectionReport = jest.fn();
const mockGetQuestionResponseType = jest.fn();
const mockUploadSiteInspectionAnswers = jest.fn();
const mockGetSitesOnline = jest.fn();
const mockInsertInspectionAttachments = jest.fn();
const mockGetDateOfVisitQuestionId = jest.fn();
const mockRollbackSiteInspectionSubmission = jest.fn();

jest.mock('@/utils/supabase/forms', () => ({
  getQuestionsOnline: (...args: unknown[]) => mockGetQuestionsOnline(...args),
  getQuestionResponseType: (...args: unknown[]) => mockGetQuestionResponseType(...args),
  getDateOfVisitQuestionId: (...args: unknown[]) => mockGetDateOfVisitQuestionId(...args),
}));
jest.mock('@/utils/supabase/users', () => ({
  isSteward: (...args: unknown[]) => mockIsSteward(...args),
  getCurrentUserUid: (...args: unknown[]) => mockGetCurrentUserUid(...args),
}));
jest.mock('@/utils/supabase/sites', () => ({
  getCurrentSiteId: (...args: unknown[]) => mockGetCurrentSiteId(...args),
  getSitesOnline: (...args: unknown[]) => mockGetSitesOnline(...args),
}));
jest.mock('@/utils/supabase/reports', () => ({
  addSiteInspectionReport: (...args: unknown[]) => mockAddSiteInspectionReport(...args),
  completeSiteInspectionSubmission: jest.fn(),
  uploadSiteInspectionAnswers: (...args: unknown[]) => mockUploadSiteInspectionAnswers(...args),
  rollbackSiteInspectionSubmission: (...args: unknown[]) => mockRollbackSiteInspectionSubmission(...args),
}));
jest.mock('@/utils/supabase/media', () => ({
  insertInspectionAttachments: (...args: unknown[]) => mockInsertInspectionAttachments(...args),
}));

const mockGetUser = jest.fn();

jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: mockGetUser,
    },
  }),
}));

// --- Test data ---

const stewardUser = {
  id: 'user-1',
  email: 'steward@sapaa.org',
  app_metadata: { role: 'steward' },
  user_metadata: { full_name: 'Jane Steward', avatar_url: '' },
};

const mockQuestion = [
  { 
    id: 1, 
    title: 'Test Question', 
    text: 'Test Answer', 
    question_type: 'option', 
    section: 4, 
    answers: [{ text: 'Yes' }, { text: 'No' }], 
    formorder: 1, 
    is_required: true, 
    sectionTitle: 'Test', 
    sectionDescription: 'Test', 
    sectionHeader: 'Test' 
  }
];

// --- Helper functions ---

function setupStewardMocks() {
  mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
  mockIsSteward.mockResolvedValue(true);
  mockGetCurrentUserUid.mockResolvedValue('user-1');
  mockGetCurrentSiteId.mockResolvedValue('1');
}

// --- Tests ---

describe('Prevent Multiple Form Submissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    setupStewardMocks();
    global.URL.createObjectURL = jest.fn(() => 'blob:test-preview');
    global.URL.revokeObjectURL = jest.fn();
  });

  it('disables submit button and shows "Submitting..." text during submission', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    
    // Make the submission take some time to complete
    mockUploadSiteInspectionAnswers.mockImplementation(() => 
      new Promise(resolve => setTimeout(resolve, 100))
    );

    render(<NewReportPage />);

    // Answer the required question
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    
    // Verify button is initially enabled
    expect(submitButton).toBeEnabled();
    expect(submitButton).toHaveTextContent('Review & Submit');

    // Click submit
    fireEvent.click(submitButton);

    // Verify button is now disabled and shows "Submitting..."
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent('Submitting...');
    });
  });

  it('prevents multiple submissions when button is clicked multiple times rapidly', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    
    // Make the submission take some time to complete
    mockUploadSiteInspectionAnswers.mockImplementation(() => 
      new Promise(resolve => setTimeout(resolve, 200))
    );

    render(<NewReportPage />);

    // Answer the required question
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });

    // Click submit button multiple times rapidly
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    // Verify that addSiteInspectionReport was only called once
    await waitFor(() => {
      expect(mockAddSiteInspectionReport).toHaveBeenCalledTimes(1);
      expect(mockUploadSiteInspectionAnswers).toHaveBeenCalledTimes(1);
    });
  });

  it('re-enables submission if an error occurs during submission', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockAddSiteInspectionReport.mockRejectedValue(new Error('Submission failed'));

    render(<NewReportPage />);

    // Answer the required question
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });

    // Click submit
    fireEvent.click(submitButton);

    // Wait for button to be disabled during submission
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });

    // Wait for error to be handled and button to be re-enabled
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
      expect(submitButton).toHaveTextContent('Review & Submit');
    }, { timeout: 3000 });
  });

  it('does not call API functions if already submitting', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    
    // Make the submission take longer
    mockUploadSiteInspectionAnswers.mockImplementation(() => 
      new Promise(resolve => setTimeout(resolve, 300))
    );

    render(<NewReportPage />);

    // Answer the required question
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });

    // Clear mock calls from initialization
    mockAddSiteInspectionReport.mockClear();
    mockGetQuestionResponseType.mockClear();

    // First click
    fireEvent.click(submitButton);

    // Wait for submission to start
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });

    // Try to click again while submitting
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    // Wait for submission to complete
    await waitFor(() => {
      expect(mockUploadSiteInspectionAnswers).toHaveBeenCalledTimes(1);
    }, { timeout: 1000 });

    // Verify addSiteInspectionReport was only called once (for the first submission)
    expect(mockAddSiteInspectionReport).toHaveBeenCalledTimes(1);
  });

  it('maintains disabled state for the entire submission process', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    
    // Simulate multi-step submission with delays
    mockUploadSiteInspectionAnswers.mockImplementation(() => 
      new Promise(resolve => setTimeout(resolve, 150))
    );

    render(<NewReportPage />);

    // Answer the required question
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });

    // Click submit
    fireEvent.click(submitButton);

    // Check that button stays disabled throughout the process
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });

    // Check at various intervals that button is still disabled
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(submitButton).toBeDisabled();
    
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(submitButton).toBeDisabled();
  });

  it('allows user to submit again after a failed submission', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    
    // First submission fails
    mockAddSiteInspectionReport.mockRejectedValueOnce(new Error('Network error'));
    // Second submission succeeds
    mockAddSiteInspectionReport.mockResolvedValueOnce({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    mockUploadSiteInspectionAnswers.mockResolvedValue(undefined);

    render(<NewReportPage />);

    // Answer the required question
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });

    // First submission attempt
    fireEvent.click(submitButton);

    // Wait for submission to fail and button to be re-enabled
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    }, { timeout: 3000 });

    // Try to submit again
    fireEvent.click(submitButton);

    // Verify second submission was attempted
    await waitFor(() => {
      expect(mockAddSiteInspectionReport).toHaveBeenCalledTimes(2);
    });
  });

  it('refreshes the site views, GPX visits, Reports and You after submission (#362, #627 AT1)', async () => {
    const oldSite = { lastInspection: '2024-01-01', status: 'overdue' };
    const updatedSite = { lastInspection: '2026-11-08', status: 'recent' };
    const newVisit = { id: 500, inspectionNo: 'INS-500', inspectionDate: '2026-11-08', createdAt: '2026-11-08T18:00:00Z' };
    const visitsUrl = '/api/v1/sites/Test%20Site/tracks/visits';
    let site = oldSite;
    let visits: typeof newVisit[] = [];
    const read = jest.fn(async (url: string) => ({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => {
        if (url === visitsUrl) return visits;
        return url === '/api/v1/sites' || url === '/api/v1/reports' ? [site] : site;
      },
    }));
    const originalFetch = global.fetch;
    global.fetch = read as unknown as typeof fetch;

    function useSiteReads() {
      return {
        list: useApi('sites', api.sites),
        detail: useApi('site:Test Site', () => api.site('Test Site')),
        reports: useApi('reports', api.reports),
        me: useApi('me', api.me),
        profile: useApi('profile:me', async () => (await fetch('/api/profile')).json()),
        visits: useApi('site-visits:Test Site', () => api.siteVisits('Test Site')),
      };
    }

    try {
      const before = renderHook(useSiteReads);
      await waitFor(() => {
        expect(before.result.current.list.data).toEqual([oldSite]);
        expect(before.result.current.detail.data).toEqual(oldSite);
        expect(before.result.current.reports.data).toEqual([oldSite]);
        expect(before.result.current.me.data).toEqual(oldSite);
        expect(before.result.current.profile.data).toEqual(oldSite);
        expect(before.result.current.visits.data).toEqual([]);
      });
      before.unmount();

      mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
      mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
      mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
      mockUploadSiteInspectionAnswers.mockResolvedValueOnce(undefined);
      jest.mocked(completeSiteInspectionSubmission).mockImplementationOnce(async () => {
        site = updatedSite;
        visits = [newVisit];
        return { inspectionNo: newVisit.inspectionNo };
      });
      render(<NewReportPage />);
      fireEvent.click(await screen.findByRole('radio', { name: 'Yes' }));
      fireEvent.click(screen.getByRole('button', { name: /Review & Submit/i }));

      await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/v2/sites?submitted=true'));

      const after = renderHook(useSiteReads);
      await waitFor(() => {
        expect(after.result.current.list.data).toEqual([updatedSite]);
        expect(after.result.current.detail.data).toEqual(updatedSite);
        expect(after.result.current.reports.data).toEqual([updatedSite]);
        expect(after.result.current.me.data).toEqual(updatedSite);
        expect(after.result.current.profile.data).toEqual(updatedSite);
        expect(after.result.current.visits.data).toEqual([newVisit]);
      });
      expect(read.mock.calls.slice(6)).toEqual(expect.arrayContaining([
        ['/api/v1/sites', expect.objectContaining({ cache: 'no-cache' })],
        ['/api/v1/sites/Test%20Site?includeInactive=1', expect.objectContaining({ cache: 'no-cache' })],
        ['/api/v1/reports', expect.objectContaining({ cache: 'no-cache' })],
        ['/api/v1/me', expect.objectContaining({ cache: 'no-cache' })],
        ['/api/profile'],
        [visitsUrl, expect.objectContaining({ cache: 'no-cache' })],
      ]));
      after.unmount();
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('(#627 AT1) keeps the cached GPX visits when a report fails to publish', async () => {
    const visit = { id: 41, inspectionNo: 'INS-041', inspectionDate: '2024-01-01', createdAt: '2024-01-01T18:00:00Z' };
    evictCachedRead('site-visits:Test Site');
    const readVisits = jest.spyOn(api, 'siteVisits').mockResolvedValue([visit]);
    const useVisits = () => useApi('site-visits:Test Site', () => api.siteVisits('Test Site'));

    try {
      const before = renderHook(useVisits);
      await waitFor(() => expect(before.result.current.data).toEqual([visit]));
      before.unmount();

      mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
      mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
      mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
      mockUploadSiteInspectionAnswers.mockResolvedValueOnce(undefined);
      jest.mocked(completeSiteInspectionSubmission).mockRejectedValueOnce(new Error('Publishing failed'));
      render(<NewReportPage />);
      fireEvent.click(await screen.findByRole('radio', { name: 'Yes' }));
      const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
      fireEvent.click(submitButton);
      expect(await screen.findByRole('alert')).toHaveTextContent('Could not submit your report.');
      await waitFor(() => expect(submitButton).toBeEnabled());
      expect(mockRollbackSiteInspectionSubmission).toHaveBeenCalledWith(500);
      expect(mockPush).not.toHaveBeenCalled();

      const after = renderHook(useVisits);
      expect(after.result.current.data).toEqual([visit]);
      expect(readVisits).toHaveBeenCalledTimes(1);
    } finally {
      readVisits.mockRestore();
    }
  });

  it('rolls back an incomplete report and keeps the answers visible (7.0.5 AT5, #362)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    mockUploadSiteInspectionAnswers.mockRejectedValue(new Error('Answers failed'));

    render(<NewReportPage />);

    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    mockPush.mockClear();
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockRollbackSiteInspectionSubmission).toHaveBeenCalledWith(500);
    });

    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not submit your report.');
    expect(screen.getByRole('radio', { name: 'Yes' })).toBeChecked();
    expect(JSON.parse(localStorage.getItem('inspection-draft-user-1-1') ?? '{}')).toMatchObject({
      responses: { 1: 'Yes' },
    });
  });

  describe('submission failure feedback (#422)', () => {
    beforeEach(() => {
      mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
      mockAddSiteInspectionReport.mockReset().mockResolvedValue({ id: 500 });
      mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
      mockUploadSiteInspectionAnswers.mockReset().mockResolvedValue(undefined);
      mockRollbackSiteInspectionSubmission.mockReset().mockResolvedValue(undefined);
      mockGetDateOfVisitQuestionId.mockResolvedValue(37);
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    async function submitAnsweredForm() {
      render(<NewReportPage />);
      fireEvent.click(await screen.findByRole('radio', { name: 'Yes' }));
      await waitFor(() => expect(JSON.parse(localStorage.getItem('inspection-draft-user-1-1') ?? '{}'))
        .toMatchObject({ responses: { 1: 'Yes' } }));
      const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
      fireEvent.click(submitButton);
      return submitButton;
    }

    it.each([
      ['a duplicate inspection number', () => mockAddSiteInspectionReport.mockRejectedValueOnce({
        code: '23505', message: 'duplicate key value violates unique constraint on inspection_no',
      }), false],
      ['an answers write error', () => mockUploadSiteInspectionAnswers.mockRejectedValueOnce(new Error('Answers failed')), true],
      ['a rollback error', () => {
        mockUploadSiteInspectionAnswers.mockRejectedValueOnce(new Error('Answers failed'));
        mockRollbackSiteInspectionSubmission.mockRejectedValueOnce(new Error('Rollback failed'));
      }, true],
    ] as const)('shows an alert and keeps the draft after %s (#422)', async (_label, rejectSubmission, shouldRollback) => {
      rejectSubmission();
      const submitButton = await submitAnsweredForm();

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Could not submit your report. Your answers are still in the form. Try again.',
      );
      await waitFor(() => expect(submitButton).toBeEnabled());
      expect(screen.getByRole('radio', { name: 'Yes' })).toBeChecked();
      expect(JSON.parse(localStorage.getItem('inspection-draft-user-1-1') ?? '{}'))
        .toMatchObject({ responses: { 1: 'Yes' } });
      expect(mockPush).not.toHaveBeenCalled();
      if (shouldRollback) {
        expect(mockRollbackSiteInspectionSubmission).toHaveBeenCalledWith(500);
      } else {
        expect(mockRollbackSiteInspectionSubmission).not.toHaveBeenCalled();
      }

      fireEvent.click(submitButton);
      await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/v2/sites?submitted=true'));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(localStorage.getItem('inspection-draft-user-1-1')).toBeNull();
    });

    it('shows the error before rollback finishes and holds retry until cleanup ends (#422)', async () => {
      let finishRollback!: () => void;
      mockUploadSiteInspectionAnswers.mockRejectedValueOnce(new Error('Answers failed'));
      mockRollbackSiteInspectionSubmission.mockImplementationOnce(() => new Promise<void>((resolve) => {
        finishRollback = resolve;
      }));
      const submitButton = await submitAnsweredForm();

      try {
        await waitFor(() => expect(mockRollbackSiteInspectionSubmission).toHaveBeenCalledWith(500));
        expect(screen.getByRole('alert')).toHaveTextContent('Could not submit your report.');
        expect(submitButton).toBeDisabled();
        expect(mockPush).not.toHaveBeenCalled();
        expect(screen.getByRole('radio', { name: 'Yes' })).toBeChecked();
      } finally {
        await act(async () => finishRollback());
      }

      await waitFor(() => expect(submitButton).toBeEnabled());
      expect(screen.getByRole('alert')).toHaveTextContent('Could not submit your report.');
    });
  });

  it('does not submit when required popup is showing', async () => {
    const requiredQuestion = [
      { 
        id: 1, 
        title: 'Required Test Question', 
        text: 'This is required', 
        question_type: 'option', 
        section: 4, 
        answers: [{ text: 'Yes' }, { text: 'No' }], 
        formorder: 1, 
        is_required: true, 
        sectionTitle: 'Test', 
        sectionDescription: 'Test', 
        sectionHeader: 'Test' 
      }
    ];

    mockGetQuestionsOnline.mockResolvedValue(requiredQuestion);

    render(<NewReportPage />);

    // Don't answer the required question
    const submitButton = await screen.findByRole('button', { name: /Review & Submit/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    // Try to submit without answering required question
    fireEvent.click(submitButton);

    // Verify popup appears
    await waitFor(() => {
      expect(screen.getByText(/Required Questions Missing/i)).toBeInTheDocument();
    });

    // Verify submission was not attempted
    expect(mockAddSiteInspectionReport).not.toHaveBeenCalled();
    expect(mockUploadSiteInspectionAnswers).not.toHaveBeenCalled();
  });

  it('does not submit when an uploaded image is missing required metadata fields (4.0.6 AT1)', async () => {
    const questionsWithImageUpload = [
      {
        id: 1,
        title: 'Required Test Question (Q1)',
        text: 'This is required',
        question_type: 'option',
        section: 4,
        answers: [{ text: 'Yes' }, { text: 'No' }],
        formorder: 1,
        is_required: true,
        sectionTitle: 'Test',
        sectionDescription: 'Test',
        sectionHeader: 'Test',
      },
      {
        id: 81,
        title: 'Upload Images, GPS Files, etc. (Q81.1)',
        text: 'Optional image upload',
        question_type: 'image',
        section: 4,
        answers: [],
        formorder: 2,
        is_required: false,
        sectionTitle: 'Test',
        sectionDescription: 'Test',
        sectionHeader: 'Test',
      },
    ];

    mockGetQuestionsOnline.mockResolvedValue(questionsWithImageUpload);

    render(<NewReportPage />);

    fireEvent.click(await screen.findByText('Yes'));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const imageFile = new File(['fake-image'], 'test-image.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [imageFile] } });

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Longer Description')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Short Description')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Owner of digital file')).toBeInTheDocument();
    });

    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '' } });

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Required Questions Missing/i)).toBeInTheDocument();
      expect(screen.getByText(/Missing required image fields:/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Q81\.1 image: Caption, Photographer, Date/i)
      ).toBeInTheDocument();
    });

    expect(mockAddSiteInspectionReport).not.toHaveBeenCalled();
    expect(mockUploadSiteInspectionAnswers).not.toHaveBeenCalled();
  });

  describe('optional photo Identifier (US 4.0.6)', () => {
    const questionsWithImageUpload = [
      { ...mockQuestion[0] },
      {
        id: 81,
        title: 'Upload Images, GPS Files, etc. (Q81.1)',
        text: 'Optional image upload',
        question_type: 'image',
        section: 4,
        answers: [],
        formorder: 2,
        is_required: false,
        sectionTitle: 'Test',
        sectionDescription: 'Test',
        sectionHeader: 'Test',
      },
    ];
    const originalFetch = global.fetch;

    afterEach(() => {
      global.fetch = originalFetch;
    });

    async function renderWithImage() {
      mockGetQuestionsOnline.mockResolvedValue(questionsWithImageUpload);
      render(<NewReportPage />);

      fireEvent.click(await screen.findByText('Yes'));
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const imageFile = new File(['fake-image'], 'test-image.jpg', { type: 'image/jpeg' });
      fireEvent.change(fileInput, { target: { files: [imageFile] } });

      await screen.findByPlaceholderText('Short Description');
    }

    it('submits a report whose image has an empty Identifier (4.0.6 AT1)', async () => {
      mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
      mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
      mockUploadSiteInspectionAnswers.mockResolvedValue(undefined);
      mockInsertInspectionAttachments.mockResolvedValue(undefined);
      global.fetch = jest.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            uploadUrl: 'https://s3.example.com/upload',
            key: 'inspections/1/500/81/test.jpg',
            generatedFilename: 'test.jpg',
          }),
        })
        .mockResolvedValueOnce({ ok: true }) as unknown as typeof fetch;

      await renderWithImage();

      fireEvent.change(screen.getByPlaceholderText('Longer Description'), { target: { value: 'A broken tree' } });
      fireEvent.change(screen.getByPlaceholderText('Owner of digital file'), { target: { value: 'Jane Steward' } });
      expect(screen.getByPlaceholderText('Short Description')).toHaveValue('');

      fireEvent.click(screen.getByRole('button', { name: /Review & Submit/i }));

      await waitFor(() => {
        expect(mockInsertInspectionAttachments).toHaveBeenCalledWith([
          expect.objectContaining({ question_id: 81, caption: 'A broken tree', identifier: null }),
        ]);
      });
      expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toMatchObject({ identifier: '' });
      expect(screen.queryByText(/Required Questions Missing/i)).not.toBeInTheDocument();
      expect(mockRollbackSiteInspectionSubmission).not.toHaveBeenCalled();
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/v2/sites?submitted=true');
      });
    });

    it('shows no "required" note beside the Identifier field (4.0.6 AT2)', async () => {
      await renderWithImage();

      expect(screen.getByText('Caption', { exact: false, selector: 'label' })).toHaveTextContent('*');
      const identifierLabel = screen.getByText('Identifier', { selector: 'label' });
      expect(identifierLabel).not.toHaveTextContent('*');
      expect(identifierLabel).not.toHaveTextContent(/required/i);
    });

    it.each(['S3 upload', 'attachments insert'])('shows a submission error after a failed %s (#422)', async (failedStep) => {
      mockAddSiteInspectionReport.mockReset().mockResolvedValue({ id: 500 });
      mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
      mockUploadSiteInspectionAnswers.mockReset().mockResolvedValue(undefined);
      mockInsertInspectionAttachments.mockReset().mockRejectedValueOnce(new Error('Attachments failed'));
      mockRollbackSiteInspectionSubmission.mockReset().mockResolvedValue(undefined);
      global.fetch = jest.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            uploadUrl: 'https://s3.example.com/upload',
            key: 'inspections/1/500/81/test.jpg',
            generatedFilename: 'test.jpg',
          }),
        })
        .mockResolvedValueOnce({ ok: failedStep !== 'S3 upload', status: 503 }) as unknown as typeof fetch;
      const errorLog = jest.spyOn(console, 'error').mockImplementation(() => undefined);

      try {
        await renderWithImage();
        fireEvent.change(screen.getByPlaceholderText('Longer Description'), { target: { value: 'A broken tree' } });
        fireEvent.change(screen.getByPlaceholderText('Owner of digital file'), { target: { value: 'Jane Steward' } });
        fireEvent.click(screen.getByRole('button', { name: /Review & Submit/i }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Could not submit your report.');
        await waitFor(() => expect(screen.getByRole('button', { name: /Review & Submit/i })).toBeEnabled());
        expect(mockRollbackSiteInspectionSubmission).toHaveBeenCalledWith(500);
        expect(mockPush).not.toHaveBeenCalled();
        expect(screen.getByPlaceholderText('Longer Description')).toHaveValue('A broken tree');
        expect(JSON.parse(localStorage.getItem('inspection-draft-user-1-1') ?? '{}'))
          .toMatchObject({ responses: { 1: 'Yes' } });
        if (failedStep === 'S3 upload') {
          expect(mockInsertInspectionAttachments).not.toHaveBeenCalled();
        } else {
          expect(mockInsertInspectionAttachments).toHaveBeenCalledTimes(1);
        }
      } finally {
        errorLog.mockRestore();
        mockInsertInspectionAttachments.mockReset();
      }
    });
  });

  it('keeps button enabled when validation fails before submission starts', async () => {
    const requiredQuestion = [
      { 
        id: 1, 
        title: 'Required Test Question', 
        text: 'This is required', 
        question_type: 'option', 
        section: 4, 
        answers: [{ text: 'Yes' }, { text: 'No' }], 
        formorder: 1, 
        is_required: true, 
        sectionTitle: 'Test', 
        sectionDescription: 'Test', 
        sectionHeader: 'Test' 
      }
    ];

    mockGetQuestionsOnline.mockResolvedValue(requiredQuestion);

    render(<NewReportPage />);

    const submitButton = await screen.findByRole('button', { name: /Review & Submit/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    // Try to submit without answering required question
    fireEvent.click(submitButton);

    // Wait for validation to complete
    await waitFor(() => {
      expect(screen.getByText(/Required Questions Missing/i)).toBeInTheDocument();
    });

    // Button should still be enabled since validation failed before submission started
    expect(submitButton).toBeEnabled();
  });
});
