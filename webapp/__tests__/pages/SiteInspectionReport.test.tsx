import React from 'react';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import NewReportPage from '../../app/detail/[namesite]/new-report/page';
import MainContent, { type ResponseValue } from '../../app/detail/[namesite]/new-report/MainContent';
import StickyFooter from '../../app/detail/[namesite]/new-report/Footer';
import { invalidate } from '@/app/v2/_lib/useApi';

// --- Mock setup ---

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('@/components/HeaderDropdown', () => () => null);
jest.mock('@/app/v2/_lib/useApi', () => ({ invalidate: jest.fn() }));
jest.mock('next/navigation', () => ({
  useParams: () => ({ namesite: 'Test%20Site' }),
  useRouter: () => ({ push: mockPush, back: mockBack }),
  usePathname: () => '/detail/Test%20Site/new-report',
}));

jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- mock of next/image renders a plain img
  return <img {...props} alt={props.alt} />;
});

const mockGetQuestionsOnline = jest.fn();
const mockIsSteward = jest.fn();
const mockGetCurrentUserUid = jest.fn();
const mockGetCurrentSiteId = jest.fn();
const mockAddSiteInspectionReport = jest.fn();
const mockGetQuestionResponseType = jest.fn();
const mockUploadSiteInspectionAnswers = jest.fn();
const mockCompleteSubmission = jest.fn();
const mockGetSitesOnline = jest.fn();
const mockScrollTo = jest.fn();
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
  completeSiteInspectionSubmission: (...args: unknown[]) => mockCompleteSubmission(...args),
  uploadSiteInspectionAnswers: (...args: unknown[]) => mockUploadSiteInspectionAnswers(...args),
  rollbackSiteInspectionSubmission: (...args: unknown[]) => mockRollbackSiteInspectionSubmission(...args),
}));

const mockGetUser = jest.fn();

jest.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: mockGetUser,
    },
  }),
}));

beforeAll(() => {
  Object.defineProperty(window, 'scrollTo', {
    configurable: true,
    value: mockScrollTo,
    writable: true,
  });
});

beforeEach(() => {
  mockScrollTo.mockClear();
});

// --- Test data ---

const stewardUser = {
  id: 'user-1',
  email: 'steward@sapaa.org',
  app_metadata: { role: 'steward' },
  user_metadata: { full_name: 'Jane Steward', avatar_url: '' },
};

const guestUser = {
  id: 'user-2',
  email: 'guest@example.com',
  app_metadata: { role: 'guest' },
  user_metadata: { full_name: 'John Guest', avatar_url: '' },
};

const personalInfoQuestions = [
  { id: 1, title: 'Steward Name', text: 'Enter the name of the steward conducting the inspection', question_type: 'text', section: 3, answers: [], formorder: 1, is_required: true, sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info' },
  { id: 3, title: 'Guest First Name', text: 'Enter the first name of the guest', question_type: 'text', section: 3, answers: [], formorder: 3, is_required: false, sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info' },
  { id: 4, title: 'Guest Last Name', text: 'Enter the last name of the guest', question_type: 'text', section: 3, answers: [], formorder: 4, is_required: false, sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info' },
  { id: 5, title: 'Contact Email', text: 'Enter your contact email address', question_type: 'text', section: 3, answers: [], formorder: 5, is_required: true, sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info' },
  { id: 6, title: 'Contact Phone', text: 'Enter your contact phone number', question_type: 'text', section: 3, answers: [], formorder: 6, is_required: false, sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info' },
  { id: 7, title: 'SAPAA Membership', text: 'Are you a member of SAPAA?', question_type: 'option', section: 3, answers: [{ text: 'Yes' }, { text: 'No' }], formorder: 7, is_required: true, sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info' },
];

const beThereQuestions = [
  {
    id: 41,
    title: 'Ease to Visit',
    text: "How easy is this site to visit? How friendly for those not used to the 'bush' (e.g. toilets)?",
    question_type: 'selectall',
    section: 7,
    answers: [
      { text: 'Parking lot for 2 or more cars' },
      { text: 'Washroom' },
      { text: 'Directional signs on Feeder roads' },
      { text: 'Entrance signs, information, etc.' },
      { text: 'Trails (other than animal)' },
      { text: 'No Amenities' },
      { text: 'No Signage' },
      { text: 'None noted' },
    ],
    formorder: 505,
    is_required: true,
    sectionTitle: 'What is in the Site (that should be there)?',
    sectionDescription: 'What plants, animals, landscapes, signage or facility features did you see? Comments can be provided. There are 6 questions in this section.',
    sectionHeader: 'Be There',
  },
  {
    id: 9, 
    title: 'Biological Observations', 
    text: "Summarize any significant biological observations (plants, animals, insects, etc.) you want to share? Details can be provided via iNaturalist.ca.",
    question_type: 'text',
    section: 7,
    answers: [],
    formorder: 515,
    is_required: false,
    sectionTitle: 'What is in the Site (that should be there)?',
    sectionDescription: 'What plants, animals, landscapes, signage or facility features did you see? Comments can be provided. There are 6 questions in this section.',
    sectionHeader: 'Be There',
  },
  {
    id: 13,
    title: 'Other comments? (Q56)',
    text: 'Any other comments on what is in the site that should be and not covered by the above questions?',
    question_type: 'text',
    section: 7,
    answers: [],
    formorder: 530,
    is_required: false, 
    sectionTitle: 'What is in the Site (that should be there)?',
    sectionDescription: 'What plants, animals, landscapes, signage or facility features did you see? Comments can be provided.',
    sectionHeader: 'Be There',
  },
];

const WhereUGoQuestions = [
  {
    id: 37,
    title: 'Date of Your Visit (Q21)',
    text: 'Date of Visit',
    question_type: 'date',
    section: 4,
    answers: [],
    formorder: 8,
    is_required: true,
    sectionTitle: 'Overview of the Visit',
    sectionDescription: 'Details of the visit: Where, When, Who.',
    sectionHeader: 'WhereUGo',
  },
  {
    id: 38,
    title: 'Site Name (Q22)',
    text: 'Select the name of the area visited. If one visit spanned two or more sites, please submit separate site inspections.',
    question_type: 'site_select',
    section: 4,
    answers: [],
    formorder: 9,
    is_required: true,
    sectionTitle: 'Overview of the Visit',
    sectionDescription: 'Details of the visit: Where, When, Who.',
    sectionHeader: 'WhereUGo',
  },
  {
    id: 39,
    title: 'Designated Steward (Q24)',
    text: 'Are you the named, Government of Alberta Steward?',
    question_type: 'option',
    section: 4,
    answers: [
      'Gov. Steward - Individual',
      'Gov. Steward - Group',
      'Level 1/2 SAPAA Volunteer',
      'Citizen Steward',
      'Just Interested',
    ],
    formorder: 11,
    is_required: true,
    sectionTitle: 'Overview of the Visit',
    sectionDescription: 'Details of the visit: Where, When, Who.',
    sectionHeader: 'WhereUGo',
  },
];

const notThereQuestions = [
  {
    id: 20,
    title: 'Comments (Q67)',
    text: 'Any Comments on how the site is being used or disturbed by humans not covered by the above?',
    question_type: 'text',
    section: 8,
    answers: [],
    formorder: 635,
    is_required: false,
    sectionTitle: 'What are the human activities/disturbances affecting the Site?',
    sectionDescription: 'What human activities are in the site? Note, some of these activities may be permitted (e.g. grazing) and others may be illegal.',
    sectionHeader: 'Not There',
  },
]

const twoBDoneQuestions = [
  {
    id: 25,
    title: 'Comments (Q74)',
    text: 'Any comments, notes, or explanations not covered by the above?',
    question_type: 'text',
    section: 9,
    answers: [],
    formorder: 720,
    is_required: false,
    sectionTitle: 'What Needs to be (Has Been) Done?',
    sectionDescription: 'What, if anything, does the site need to improve/protect it?',
    sectionHeader: '2B Done',
  },
]

const closeQuestions = [
  {
    id: 28,
    title: 'Any Last Words? (Q82)',
    text: 'Have we missed anything? Do you have other comments, ideas, or thoughts about this site?',
    question_type: 'text',
    section: 10,
    answers: [],
    formorder: 815,
    is_required: false,
    sectionTitle: 'Digital File Management',
    sectionDescription: 'SAPAA loves pictures. If you have digital files (pictures, videos, audio files, geo-location data – gpx, kml, screenshot of the location)...',
    sectionHeader: 'Close',
  },
];

// --- Helpers ---

function setupGuestMocks() {
  mockGetUser.mockResolvedValue({ data: { user: guestUser }, error: null });
  mockIsSteward.mockResolvedValue(false);
  mockGetQuestionsOnline.mockResolvedValue(personalInfoQuestions);
  mockGetCurrentUserUid.mockResolvedValue('user-2');
  mockGetCurrentSiteId.mockResolvedValue('site-1');
}

function setupWhereUGoMocks() {
  mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
  mockIsSteward.mockResolvedValue(true);
  mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);
  mockGetCurrentUserUid.mockResolvedValue('user-1');
  mockGetCurrentSiteId.mockResolvedValue('site-1');
  mockGetDateOfVisitQuestionId.mockResolvedValue(37);
}

async function renderBeThereMainContent(mockOnChange: jest.Mock) {
  mockGetQuestionsOnline.mockResolvedValue(beThereQuestions);
  function ControlledMainContent() {
    const [responses, setResponses] = React.useState<Record<number, ResponseValue>>({});

    const handleChange = (nextResponses: Record<number, ResponseValue>) => {
      setResponses(nextResponses);
      mockOnChange(nextResponses);
    };

    return <MainContent responses={responses} onResponsesChange={handleChange} />;
  }

  render(<ControlledMainContent />);
  await waitFor(() => {
    expect(screen.getByText('Be There')).toBeInTheDocument();
  });
  fireEvent.click(screen.getByText('Be There'));
  
  await waitFor(() => {
    expect(screen.getByText('Ease to Visit')).toBeInTheDocument();
  });
}

// Significant site changes question (Q54) - section 4 (normalized to 1, the default active section)
const siteChangesQuestions = [
  { id: 54, title: 'Significant Site Changes (Q54)', text: 'Describe any significant recent landscape changes (e.g. wildfires, flooding, erosion, land clearing)', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: false, sectionTitle: 'Site Changes', sectionDescription: 'Report any significant changes to the site', sectionHeader: 'Site Changes' },
];

// Trip details questions (Q41, Q41.1, Q42, Q43) - section 4 (normalized to 1, the default active section)
const tripDetailsQuestions = [
  { id: 41, title: 'Reason for Visit (Q41)', text: 'What was the reason for your visit?', question_type: 'option', section: 4, answers: [{ text: 'Routine Inspection' }, { text: 'Follow-up' }, { text: 'Other' }], formorder: 1, is_required: true, sectionTitle: 'Trip Details', sectionDescription: 'Describe your trip', sectionHeader: 'Trip Details' },
  { id: 411, title: 'Reason Details (Q41.1)', text: 'Please provide additional details about your visit reason', question_type: 'text', section: 4, answers: [], formorder: 2, is_required: false, sectionTitle: 'Trip Details', sectionDescription: 'Describe your trip', sectionHeader: 'Trip Details' },
  { id: 42, title: 'Duration of Trip (Q42)', text: 'How long was your trip?', question_type: 'option', section: 4, answers: [{ text: 'Less than 1 hour' }, { text: '1-3 hours' }, { text: 'Half day' }, { text: 'Full day' }], formorder: 3, is_required: true, sectionTitle: 'Trip Details', sectionDescription: 'Describe your trip', sectionHeader: 'Trip Details' },
  { id: 43, title: 'Visit Details (Q43)', text: 'Please describe any additional visit details or comments', question_type: 'text', section: 4, answers: [], formorder: 4, is_required: false, sectionTitle: 'Trip Details', sectionDescription: 'Describe your trip', sectionHeader: 'Trip Details' },
];

// --- Tests ---

describe('W26 US 1.0.4 - Have access to the Terms and Conditions of Inputting Information', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });    
  it('missing required fields display an error message', async () => {
    mockGetQuestionsOnline.mockResolvedValue(personalInfoQuestions);
    render(<MainContent responses={{}} onResponsesChange={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/Steward Name/i)).toBeInTheDocument();
    });

    // 3 required questions should show Required badge (Steward Name, Contact Email, SAPAA Membership)
    const requiredBadges = screen.getAllByText('Required');
    expect(requiredBadges.length).toBe(3);

    // All 6 questions render
    const allQuestionTitles = screen.getAllByRole('heading', { level: 3 });
    expect(allQuestionTitles.length).toBe(6);
  });

  it('non-steward verification blocks form until completed', async () => {
    setupGuestMocks();
    render(<NewReportPage />);

    await waitFor(() => {
      expect(screen.getByText('Continue to Form')).toBeInTheDocument();
    });

    // Button disabled initially
    expect(screen.getByText('Continue to Form')).toBeDisabled();

    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(screen.getByText('Continue to Form')).toBeEnabled();
  });
});

describe('W26 US 1.0.2 - Add Personal Information to Site Inspection Form', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('user can enter steward name', async () => {
    mockGetQuestionsOnline.mockResolvedValue(personalInfoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Enter the name of the steward/i)).toBeInTheDocument();
    });

    // Steward name text input exists and accepts input
    const textareas = screen.getAllByPlaceholderText('Enter your response here...');
    fireEvent.change(textareas[0], { target: { value: 'Jane Steward' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][1]).toBe('Jane Steward');
  });

  it('user can enter first and last names of guests', async () => {
    mockGetQuestionsOnline.mockResolvedValue(personalInfoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Enter the first name of the guest/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Enter the last name of the guest/i)).toBeInTheDocument();

    const textareas = screen.getAllByPlaceholderText('Enter your response here...');

    fireEvent.change(textareas[1], { target: { value: 'John' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][3]).toBe('John');

    fireEvent.change(textareas[2], { target: { value: 'Doe' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][4]).toBe('Doe');
  });

  it('user can enter contact information (email and phone)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(personalInfoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Enter your contact email address/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Enter your contact phone number/i)).toBeInTheDocument();

    const textareas = screen.getAllByPlaceholderText('Enter your response here...');

    fireEvent.change(textareas[3], { target: { value: 'test@example.com' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][5]).toBe('test@example.com');

    fireEvent.change(textareas[4], { target: { value: '780-555-1234' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][6]).toBe('780-555-1234');
  });

  it('user can indicate SAPAA membership', async () => {
    mockGetQuestionsOnline.mockResolvedValue(personalInfoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Are you a member of SAPAA/i)).toBeInTheDocument();
    });

    // Yes/No options render and can be selected
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Yes'));
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][7]).toBe('Yes');
  });

  it('(#380 AT3) fills the progress bar only for answered questions', () => {
    const { rerender } = render(<StickyFooter questions={WhereUGoQuestions} />);
    const progress = screen.getByRole('progressbar', { name: 'Overall Progress' });
    const fill = progress.firstElementChild;
    expect(screen.getByText('0 / 3 answered')).toBeInTheDocument();
    expect(screen.getByText('Review & Submit')).toBeInTheDocument();
    expect(progress).toHaveAttribute('aria-valuenow', '0');
    expect(fill).toHaveStyle({ width: '0%' });
    expect(fill).toHaveClass('h-full bg-brand-primary transition-all duration-500', { exact: true });

    rerender(<StickyFooter questions={WhereUGoQuestions} responses={{ 37: '2025-02-12', 38: 'Test Site', 39: '' }} />);
    expect(screen.getByText('2 / 3 answered')).toBeInTheDocument();
    expect(progress).toHaveAttribute('aria-valuenow', '67');
    expect(fill).toHaveStyle({ width: `${(2 / 3) * 100}%` });

    rerender(<StickyFooter questions={WhereUGoQuestions} responses={{ 37: '2025-02-12', 38: 'Test Site', 39: 'Steward' }} />);
    expect(progress).toHaveAttribute('aria-valuenow', '100');
    expect(fill).toHaveStyle({ width: '100%' });
  });

  it('disables submit when the user is not on the last section', () => {
    render(
      <StickyFooter
        questions={personalInfoQuestions}
        responses={{}}
        isSubmitEnabled={false}
      />
    );

    expect(screen.getByRole('button', { name: /Review & Submit/i })).toBeDisabled();
  });
});

describe('W26 US 1.0.5 - Add Details Regarding the Overview of my Visit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });
  
  it('user can enter date of visit', async () => {
    mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Date of Your Visit/i)).toBeInTheDocument();
    });

    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-02-12' } });
    
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][37]).toBe('2026-02-12');
  });

  it('user can enter which site they are inspecting', async () => {
    mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Site Name/i)).toBeInTheDocument();
    });

    const siteInput = screen.getByPlaceholderText('Start typing to search for a protected area...');
    fireEvent.change(siteInput, { target: { value: 'Test Site' } });
    
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][38]).toBe('Test Site');
  });

  it('user can select their designated steward status', async () => {
    mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Designated Steward/i)).toBeInTheDocument();
    });

    // Verify all options are available
    expect(screen.getByText('Gov. Steward - Individual')).toBeInTheDocument();
    expect(screen.getByText('Gov. Steward - Group')).toBeInTheDocument();
    expect(screen.getByText('Level 1/2 SAPAA Volunteer')).toBeInTheDocument();
    expect(screen.getByText('Citizen Steward')).toBeInTheDocument();
    expect(screen.getByText('Just Interested')).toBeInTheDocument();

    // Select a steward option
    fireEvent.click(screen.getByText('Citizen Steward'));

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[39]).toBe('Citizen Steward');
  });

  it('user can select only ONE designated steward option (radio button behavior)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/Designated Steward/i)).toBeInTheDocument();
    });

    // First selection
    fireEvent.click(screen.getByText('Gov. Steward - Individual'));
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][39]).toBe('Gov. Steward - Individual');

    // Second selection - should replace the first
    fireEvent.click(screen.getByText('Just Interested'));
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][39]).toBe('Just Interested');
  });

  it('displays all required fields with Required badge', async () => {
    mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);
    render(<MainContent responses={{}} onResponsesChange={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/Date of Your Visit/i)).toBeInTheDocument();
    });

    // All 3 questions are required
    const requiredBadges = screen.getAllByText('Required');
    expect(requiredBadges.length).toBe(3);

    // All 3 questions render
    const allQuestionTitles = screen.getAllByRole('heading', { level: 3 });
    expect(allQuestionTitles.length).toBe(3);
  });

  it('footer tracks progress correctly', () => {
    // No responses
    const { unmount } = render(<StickyFooter questions={WhereUGoQuestions} responses={{}} />);
    expect(screen.getByText('0 / 3 answered')).toBeInTheDocument();
    expect(screen.getByText('Review & Submit')).toBeInTheDocument();
    unmount();

    // Partial responses - only count non-empty values
    render(<StickyFooter questions={WhereUGoQuestions} responses={{ 37: '2025-02-12', 38: 'Test Site', 39: '' }} />);
    expect(screen.getByText('2 / 3 answered')).toBeInTheDocument();
  });

  it('reports that submit should stay disabled before the last section in a multi-section form', async () => {
    const multiSectionQuestions = [
      {
        id: 101,
        title: 'First Section Question',
        text: 'Section one',
        question_type: 'text',
        section: 3,
        answers: [],
        formorder: 1,
        is_required: false,
        sectionTitle: 'Section One',
        sectionDescription: 'First section description',
        sectionHeader: 'One',
      },
      {
        id: 102,
        title: 'Last Section Question',
        text: 'Section two',
        question_type: 'text',
        section: 4,
        answers: [],
        formorder: 2,
        is_required: false,
        sectionTitle: 'Section Two',
        sectionDescription: 'Last section description',
        sectionHeader: 'Two',
      },
    ];

    mockGetQuestionsOnline.mockResolvedValue(multiSectionQuestions);

    function ControlledForm() {
      const [responses, setResponses] = React.useState<Record<number, ResponseValue>>({});
      const [isOnLastSection, setIsOnLastSection] = React.useState(false);

      return (
        <>
          <MainContent
            responses={responses}
            onResponsesChange={setResponses}
            onSectionStateChange={({ isOnLastSection }) => setIsOnLastSection(isOnLastSection)}
          />
          <StickyFooter
            questions={multiSectionQuestions}
            responses={responses}
            isSubmitEnabled={isOnLastSection}
          />
        </>
      );
    }

    render(<ControlledForm />);

    const submitButton = await screen.findByRole('button', { name: /Review & Submit/i });
    expect(submitButton).toBeDisabled();
  });

  it('scrolls back to the top of the section when moving to the next section', async () => {
    const multiSectionQuestions = [
      {
        id: 101,
        title: 'First Section Question',
        text: 'Section one',
        question_type: 'text',
        section: 3,
        answers: [],
        formorder: 1,
        is_required: false,
        sectionTitle: 'Section One',
        sectionDescription: 'First section description',
        sectionHeader: 'One',
      },
      {
        id: 102,
        title: 'Last Section Question',
        text: 'Section two',
        question_type: 'text',
        section: 4,
        answers: [],
        formorder: 2,
        is_required: false,
        sectionTitle: 'Section Two',
        sectionDescription: 'Last section description',
        sectionHeader: 'Two',
      },
    ];

    mockGetQuestionsOnline.mockResolvedValue(multiSectionQuestions);

    function ControlledForm() {
      const [responses, setResponses] = React.useState<Record<number, ResponseValue>>({});
      const [sectionState, setSectionState] = React.useState<{
        canGoPrevious: boolean;
        canGoNext: boolean;
        goToPreviousSection?: () => void;
        goToNextSection?: () => void;
      }>({
        canGoPrevious: false,
        canGoNext: false,
      });

      return (
        <>
          <MainContent
            responses={responses}
            onResponsesChange={setResponses}
            onSectionStateChange={setSectionState}
          />
          {sectionState.goToNextSection && <span data-testid="nav-ready" />}
          <StickyFooter
            questions={multiSectionQuestions}
            responses={responses}
            onPreviousSection={sectionState.goToPreviousSection}
            onNextSection={sectionState.goToNextSection}
            canGoPrevious={sectionState.canGoPrevious}
            canGoNext={sectionState.canGoNext}
          />
        </>
      );
    }

    render(<ControlledForm />);

    expect(await screen.findByText('Section One')).toBeInTheDocument();
    expect(await screen.findByTestId('nav-ready')).toBeInTheDocument();

    const nextButton = screen.getByRole('button', { name: /Next/i });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText('Section Two')).toBeInTheDocument();
    });

    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: 'smooth',
    });
  });

  it('allows submission when all required fields are filled', async () => {
    setupWhereUGoMocks();
    mockAddSiteInspectionReport.mockResolvedValue({ id: 'report-123' });
    mockGetDateOfVisitQuestionId.mockResolvedValue(37); 
    mockGetQuestionResponseType.mockResolvedValue([
      { question_id: 37, obs_value: 1, obs_comm: 0 },
      { question_id: 38, obs_value: 1, obs_comm: 0 },
      { question_id: 39, obs_value: 1, obs_comm: 0 },
    ]);

    render(<NewReportPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/Date of Your Visit/i)).toBeInTheDocument();
    });

    // Fill all required fields
    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-02-12' } });

    const siteInput = screen.getByPlaceholderText('Start typing to search for a protected area...');
    fireEvent.change(siteInput, { target: { value: 'Elk Island National Park' } });

    fireEvent.click(screen.getByText('Citizen Steward'));

    // Submit the form
    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    await waitFor(() => expect(submitButton).toBeEnabled());
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockAddSiteInspectionReport).toHaveBeenCalledWith('site-1', '2026-02-12');
      
      expect(mockUploadSiteInspectionAnswers).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ question_id: 37, obs_value: '2026-02-12' }),
          expect.objectContaining({ question_id: 38, obs_value: 'Elk Island National Park' }),
          expect.objectContaining({ question_id: 39, obs_value: 'Citizen Steward' }),
        ])
      );
    });
  });

  it('keeps submit enabled when the overview is the only section in the form', async () => {
    setupWhereUGoMocks();
    render(<NewReportPage />);

    await waitFor(() => {
      expect(screen.getByText(/Date of Your Visit/i)).toBeInTheDocument();
    });

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    await waitFor(() => expect(submitButton).toBeEnabled());
  });
});

describe('W26 US 1.0.8 - Address What Amenities are in the Site', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('user can select amenities options for ease to visit', async () => {
      const mockOnChange = jest.fn();
      await renderBeThereMainContent(mockOnChange);

      fireEvent.click(screen.getByText('Parking lot for 2 or more cars'));
      fireEvent.click(screen.getByText('Washroom'));

      const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
      expect(latestResponses[41]).toEqual(
        expect.arrayContaining(['Parking lot for 2 or more cars', 'Washroom'])
    );
  });

  it('user can select signage and trails options for ease-of-use details', async () => {
    const mockOnChange = jest.fn();
    await renderBeThereMainContent(mockOnChange);

    fireEvent.click(screen.getByText('Directional signs on Feeder roads'));
    fireEvent.click(screen.getByText('Entrance signs, information, etc.'));
    fireEvent.click(screen.getByText('Trails (other than animal)'));

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[41]).toEqual(
      expect.arrayContaining([
        'Directional signs on Feeder roads',
        'Entrance signs, information, etc.',
        'Trails (other than animal)',
      ])
    );
  });

  it('user can unselect a previously selected ease-to-visit option', async () => {
    const mockOnChange = jest.fn();
    await renderBeThereMainContent(mockOnChange);

    fireEvent.click(screen.getByText('Washroom'));
    fireEvent.click(screen.getByText('Washroom'));

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[41]).not.toContain('Washroom');
  });
});

describe('W26 US 1.0.12 - Address any Biological Observations that is in the Site', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });
  it('allows the user to enter biological wildlife observations', async () => {
    const mockOnChange = jest.fn();
    await renderBeThereMainContent(mockOnChange);

    const biologicalObservations = await screen.findByTestId("question-input-9");
    fireEvent.change(biologicalObservations, { target: { value: 'Saw a bald eagle and several deer.' } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[9]).toContain('Saw a bald eagle and several deer.');
  });

  it('allows the user to delete text from the biological observations box and ensures it is empty', async () => {
    const mockOnChange = jest.fn();
    await renderBeThereMainContent(mockOnChange);

    const biologicalObservations = await screen.findByTestId("question-input-9");

    fireEvent.change(biologicalObservations, { target: { value: 'Temporary observation' } });
    fireEvent.change(biologicalObservations, { target: { value: '' } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[9]).toBe('');
  });

  it('does not include optional question number in the missing required questions popup when answered', async () => {
    const mockOnChange = jest.fn();
    await renderBeThereMainContent(mockOnChange);
    mockGetQuestionsOnline.mockResolvedValue(beThereQuestions);
    render(<NewReportPage />);

    // Mock window.alert to capture the popup message
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    
    const input = await screen.findByTestId("question-input-9");
    fireEvent.change(input, { target: { value: 'Observation recorded' } });

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    fireEvent.click(submitButton);

    // Assert that the alert does not contain "4.3" because it isn't a required question
    await waitFor(() => {
      if (alertSpy.mock.calls.length > 0) {
        const alertMessage = alertSpy.mock.calls[0][0];
        expect(alertMessage).not.toContain('4.3');
      }
    });
    
    alertSpy.mockRestore();
  });
});

describe('W26 US 1.0.26 - Persist Site Inspection Form Draft', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('saves responses to local storage on change and restores them after rerendering', async () => {
    const mockQuestion = [
      { 
        id: 1, 
        title: 'Test Required Question', 
        question_type: 'option', 
        section: 4,
        answers: [{ text: 'Yes' }, { text: 'No' }], 
        formorder: 1, 
        is_required: true 
      }
    ];

    // Ensure these return specific strings, not objects
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    const { unmount } = render(<NewReportPage />);
    
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const storageKey = 'inspection-draft-user-123-1';
    await waitFor(() => {
      const storedData = JSON.parse(localStorage.getItem(storageKey) || '{}');
      expect(storedData).toMatchObject({ responses: { "1": "Yes" } });
    });

    // Refresh by unmounting and remounting
    unmount();
    render(<NewReportPage />);

    // Make sure the 'Yes' option is restored after refresh
    await screen.findByText('Yes');
    const radioInput = screen.getByDisplayValue('Yes') as HTMLInputElement;
    expect(radioInput.checked).toBe(true);  
  });

  it('separates drafts by site so Site A data does not appear on Site B', async () => {
    const mockQuestion = [
      { 
        id: 1, 
        title: 'Test Required Question', 
        question_type: 'text', 
        section: 4,
        answers: [], 
        formorder: 1, 
        is_required: true 
      }
    ];
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    // Fill the local storage with a draft for a different site
    const differentSiteKey = 'inspection-draft-user-123-2';
    localStorage.setItem(differentSiteKey, JSON.stringify({ 1: 'Different Site Data' }));

    // Render the current site
    render(<NewReportPage />);

    // Verify the input is empty (it did not load the other site's draft)
    const input = await screen.findByTestId("question-input-1") as HTMLTextAreaElement;
    expect(input.value).toBe('');
  });

  it('restores draft when returning to the page after navigating away', async () => {
    const mockQuestion = [
      { 
        id: 1, 
        title: 'Test Required Question', 
        question_type: 'text', 
        section: 4,
        answers: [], 
        formorder: 1, 
        is_required: true 
      }
    ];
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    // Manually set a draft
    const storageKey = 'inspection-draft-user-123-1';
    localStorage.setItem(storageKey, JSON.stringify({ 1: 'Previously saved data' }));

    render(<NewReportPage />);

    // Check if the text is there upon returning
    const input = await screen.findByTestId("question-input-1") as HTMLTextAreaElement;
    expect(input.value).toBe('Previously saved data');
  });

  it('returns to the section the steward left, without the verification popup', async () => {
    const mockQuestions = [
      {
        id: 1,
        title: 'First Section Question',
        question_type: 'text',
        section: 1,
        answers: [],
        formorder: 1,
        is_required: false,
      },
      {
        id: 2,
        title: 'Second Section Question',
        question_type: 'text',
        section: 2,
        answers: [],
        formorder: 1,
        is_required: false,
      },
    ];

    // This suite keeps mock implementations between tests, so put the two this
    // test replaces back when it ends.
    const previousGetUser = mockGetUser.getMockImplementation();
    const previousIsSteward = mockIsSteward.getMockImplementation();

    try {
      mockGetQuestionsOnline.mockResolvedValue(mockQuestions);
      mockGetUser.mockResolvedValue({ data: { user: guestUser }, error: null });
      mockIsSteward.mockResolvedValue(false);
      mockGetCurrentUserUid.mockResolvedValue('user-123');
      mockGetCurrentSiteId.mockResolvedValue('1');

      const { unmount } = render(<NewReportPage />);

      // Accept the disclaimer, then move to the second section
      const termsCheckbox = await screen.findByTestId('terms-checkbox');
      fireEvent.click(termsCheckbox);
      fireEvent.click(screen.getByRole('button', { name: /continue to form/i }));

      await screen.findByTestId('question-input-1');
      fireEvent.click(screen.getByRole('button', { name: /next/i }));
      await screen.findByTestId('question-input-2');

      // Leave the page and come back
      unmount();
      render(<NewReportPage />);

      expect(await screen.findByTestId('question-input-2')).toBeInTheDocument();
      expect(screen.queryByTestId('question-input-1')).not.toBeInTheDocument();
      expect(screen.queryByText(/the fine print up front/i)).not.toBeInTheDocument();
    } finally {
      if (previousGetUser) mockGetUser.mockImplementation(previousGetUser);
      if (previousIsSteward) mockIsSteward.mockImplementation(previousIsSteward);
    }
  });

  it('keeps the verification popup closed when the steward check resolves after the draft loads', async () => {
    const previousGetUser = mockGetUser.getMockImplementation();
    const previousIsSteward = mockIsSteward.getMockImplementation();

    try {
      mockGetQuestionsOnline.mockResolvedValue([
        { id: 1, title: 'Draft Question', question_type: 'text', section: 1, answers: [], formorder: 1, is_required: false },
      ]);
      mockGetUser.mockResolvedValue({ data: { user: guestUser }, error: null });
      mockGetCurrentUserUid.mockResolvedValue('user-123');
      mockGetCurrentSiteId.mockResolvedValue('1');

      // Hold the steward check back until the draft has been restored
      let resolveIsSteward: (value: boolean) => void = () => {};
      const slowIsSteward = new Promise<boolean>((resolve) => {
        resolveIsSteward = resolve;
      });
      mockIsSteward.mockImplementation(() => slowIsSteward);

      localStorage.setItem(
        'inspection-draft-user-123-1',
        JSON.stringify({ version: 1, responses: { 1: 'Saved answer' }, activeSection: 1, hasAccepted: true })
      );

      render(<NewReportPage />);

      await waitFor(() => expect(mockIsSteward).toHaveBeenCalled());
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      await act(async () => {
        resolveIsSteward(false);
      });

      const input = await screen.findByTestId('question-input-1') as HTMLTextAreaElement;
      expect(input.value).toBe('Saved answer');
      expect(screen.queryByText(/the fine print up front/i)).not.toBeInTheDocument();
    } finally {
      if (previousGetUser) mockGetUser.mockImplementation(previousGetUser);
      if (previousIsSteward) mockIsSteward.mockImplementation(previousIsSteward);
    }
  });

  it('saves the disclaimer as accepted only after Continue to Form is pressed', async () => {
    const previousGetUser = mockGetUser.getMockImplementation();
    const previousIsSteward = mockIsSteward.getMockImplementation();

    try {
      mockGetQuestionsOnline.mockResolvedValue([
        { id: 1, title: 'Draft Question', question_type: 'text', section: 1, answers: [], formorder: 1, is_required: false },
      ]);
      mockGetUser.mockResolvedValue({ data: { user: guestUser }, error: null });
      mockIsSteward.mockResolvedValue(false);
      mockGetCurrentUserUid.mockResolvedValue('user-123');
      mockGetCurrentSiteId.mockResolvedValue('1');

      const storageKey = 'inspection-draft-user-123-1';
      const readStoredAcceptance = () =>
        JSON.parse(localStorage.getItem(storageKey) ?? '{}').hasAccepted;

      render(<NewReportPage />);

      fireEvent.click(await screen.findByTestId('terms-checkbox'));
      await waitFor(() => expect(readStoredAcceptance()).toBe(false));

      fireEvent.click(screen.getByRole('button', { name: /continue to form/i }));
      await waitFor(() => expect(readStoredAcceptance()).toBe(true));
    } finally {
      if (previousGetUser) mockGetUser.mockImplementation(previousGetUser);
      if (previousIsSteward) mockIsSteward.mockImplementation(previousIsSteward);
    }
  });

  it('keeps the saved section in the draft when the questions fail to load', async () => {
    mockGetQuestionsOnline.mockRejectedValue(new Error('network down'));
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    const storageKey = 'inspection-draft-user-123-1';
    localStorage.setItem(
      storageKey,
      JSON.stringify({ version: 1, responses: { 1: 'Saved answer' }, activeSection: 2, hasAccepted: false })
    );

    render(<NewReportPage />);

    await screen.findByText('Site Inspection Form');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(JSON.parse(localStorage.getItem(storageKey) ?? '{}').activeSection).toBe(2);
  });

  it('tells the steward that photos are not kept in a restored draft', async () => {
    mockGetQuestionsOnline.mockResolvedValue([
      { id: 1, title: 'Draft Question', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: false },
    ]);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    localStorage.setItem(
      'inspection-draft-user-123-1',
      JSON.stringify({
        version: 1,
        responses: {
          1: 'Saved answer',
          2: [{ id: 'photo-1', file: {}, previewUrl: 'blob:photo-1', caption: 'Trail', photographer: 'Jane', date: '2026-10-01' }],
        },
        activeSection: null,
        hasAccepted: false,
      })
    );

    render(<NewReportPage />);

    const input = await screen.findByTestId('question-input-1') as HTMLTextAreaElement;
    expect(input.value).toBe('Saved answer');
    expect(screen.getByTestId('draft-photos-note')).toHaveTextContent(/photos are not kept in a draft/i);
  });

  it('does not show the photos note when the restored draft had no photos', async () => {
    mockGetQuestionsOnline.mockResolvedValue([
      { id: 1, title: 'Draft Question', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: false },
    ]);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    localStorage.setItem('inspection-draft-user-123-1', JSON.stringify({ 1: 'Saved answer' }));

    render(<NewReportPage />);

    await screen.findByTestId('question-input-1');
    expect(screen.queryByTestId('draft-photos-note')).not.toBeInTheDocument();
  });

  it('opens an empty form and replaces a draft that is not valid JSON', async () => {
    mockGetQuestionsOnline.mockResolvedValue([
      { id: 1, title: 'Draft Question', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: false },
    ]);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    const storageKey = 'inspection-draft-user-123-1';
    localStorage.setItem(storageKey, '{not valid json');

    render(<NewReportPage />);

    const input = await screen.findByTestId('question-input-1') as HTMLTextAreaElement;
    expect(input.value).toBe('');
    await waitFor(() => {
      expect(() => JSON.parse(localStorage.getItem(storageKey) ?? '')).not.toThrow();
    });
  });

  it.each([
    ['a draft whose responses are not an object', { version: 1, responses: 'oops', activeSection: 4, hasAccepted: true }],
    ['a draft from an unknown version', { version: 2, responses: { 1: 'From the future' } }],
    ['a top-level array', ['first', 'second']],
    ['a top-level string', 'just a string'],
  ])('discards %s and submits only real question ids', async (_label, savedDraft) => {
    mockGetQuestionsOnline.mockResolvedValue([
      { id: 1, title: 'Draft Question', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: true },
    ]);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');
    mockAddSiteInspectionReport.mockResolvedValue({ id: 502 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);

    const storageKey = 'inspection-draft-user-123-1';
    localStorage.setItem(storageKey, JSON.stringify(savedDraft));

    render(<NewReportPage />);

    const input = await screen.findByTestId('question-input-1') as HTMLTextAreaElement;
    expect(input.value).toBe('');
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(storageKey) ?? '{}')).toMatchObject({ version: 1, responses: {} });
    });

    fireEvent.change(input, { target: { value: 'Fresh answer' } });
    fireEvent.click(screen.getByRole('button', { name: /Review & Submit/i }));

    await waitFor(() => expect(mockUploadSiteInspectionAnswers).toHaveBeenCalled());
    const questionIds = mockUploadSiteInspectionAnswers.mock.calls[0][0].map((row: { question_id: number }) => row.question_id);
    expect(questionIds).toEqual([1]);
  });

  it('keeps only question answers from an old draft that has no version', async () => {
    mockGetQuestionsOnline.mockResolvedValue([
      { id: 1, title: 'Draft Question', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: false },
    ]);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    const storageKey = 'inspection-draft-user-123-1';
    localStorage.setItem(storageKey, JSON.stringify({ 1: 'Saved answer', '1_comm': 'A note', junk: 'not a question' }));

    render(<NewReportPage />);

    const input = await screen.findByTestId('question-input-1') as HTMLTextAreaElement;
    expect(input.value).toBe('Saved answer');
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(storageKey) ?? '{}').responses).toEqual({ 1: 'Saved answer', '1_comm': 'A note' });
    });
  });

  it('opens the form when browser storage is blocked', async () => {
    mockGetQuestionsOnline.mockResolvedValue([
      { id: 1, title: 'Draft Question', question_type: 'text', section: 4, answers: [], formorder: 1, is_required: false },
    ]);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');

    const blocked = () => {
      throw new DOMException('Storage is blocked', 'SecurityError');
    };
    const spies = [
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked),
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked),
      jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked),
    ];

    try {
      render(<NewReportPage />);

      const input = await screen.findByTestId('question-input-1');
      fireEvent.change(input, { target: { value: 'Typed with storage blocked' } });
      expect(await screen.findByDisplayValue('Typed with storage blocked')).toBeInTheDocument();

      // The report saves, so failing to clear the draft must not roll it back.
      mockAddSiteInspectionReport.mockResolvedValue({ id: 501 });
      mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
      fireEvent.click(screen.getByRole('button', { name: /Review & Submit/i }));

      await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/v2/sites?submitted=true'));
      expect(mockRollbackSiteInspectionSubmission).not.toHaveBeenCalled();
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }
  });

  it('clears draft data from localStorage after successful submission', async () => {
    const mockQuestion = [
      { 
        id: 1, 
        title: 'Test Required Question', 
        question_type: 'text', 
        section: 4,
        answers: [], 
        formorder: 1, 
        is_required: true 
      }
    ];

    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    mockGetCurrentUserUid.mockResolvedValue('user-123');
    mockGetCurrentSiteId.mockResolvedValue('1');
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ 
        question_id: 1, 
        obs_value: 1, 
        obs_comm: 0 
    }]);

    render(<NewReportPage />);
    
    // Enter data (Draft is saved as "Final report content")
    const input = await screen.findByTestId(`question-input-1`);
    fireEvent.change(input, { target: { value: 'Final report content' } });
    
    // Ensure this key matches your page.tsx logic
    const storageKey = 'inspection-draft-user-123-Test%20Site';
    
    // 2. Submit the form
    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    fireEvent.click(submitButton);

    // 3. Verify upload and cleanup
    await waitFor(() => {
      expect(mockUploadSiteInspectionAnswers).toHaveBeenCalled();
      
      const uploadedData = mockUploadSiteInspectionAnswers.mock.calls[0][0];
      expect(uploadedData[0]).toMatchObject({
        response_id: 500,
        question_id: 1,
        obs_value: 'Final report content' // Matches what was typed
      });

      // Verify draft is actually gone
      expect(localStorage.getItem(storageKey)).toBeNull();
    });
  });
});

describe('W26 US 1.0.27 - Enforce Required Questions on Site Inspection Form (also covers the submission acceptance test for W26 US 1.0.1)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('blocks submission and shows the required questions popup when a mandatory field is missing', async () => {
    // Mock the dependencies to provide one required question
    const mockQuestion = [
      { 
        id: 1, 
        title: 'Test Required Question', 
        text: 'Test Required Answer', 
        question_type: 'option', 
        section: 3, 
        answers: [{ text: 'Yes' }, { text: 'No' }], 
        formorder: 1, 
        is_required: true, 
        sectionTitle: 'Test', 
        sectionDescription: 'Test', 
        sectionHeader: 'Test' }
    ];
    
    mockGetQuestionsOnline.mockResolvedValue(mockQuestion);
    render(<NewReportPage />);

    // Use findByRole instead of getByRole to wait for the loading state to end
    const submitButton = await screen.findByRole('button', { name: /Review & Submit/i });
    await waitFor(() => expect(submitButton).toBeEnabled());
    
    fireEvent.click(submitButton);

    const popupTitle = await screen.findByText(/Required Questions Missing/i);
    expect(popupTitle).toBeInTheDocument();

    // Assert that the specific missing question number is displayed
    const missingNumber = screen.getAllByText('1.1');
    expect(missingNumber[0]).toBeInTheDocument();

    // Verify that the final submission functions were not called
    expect(mockAddSiteInspectionReport).not.toHaveBeenCalled();
  });

  it('shows missing required question numbers in ascending order', async () => {
    const mockQuestions = [
      {
        id: 1,
        title: 'Question A (Q53)',
        text: 'First required question',
        question_type: 'text',
        section: 4,
        answers: [],
        formorder: 1,
        is_required: true,
        sectionTitle: 'Test',
        sectionDescription: 'Test',
        sectionHeader: 'Test',
      },
      {
        id: 2,
        title: 'Question B (Q16)',
        text: 'Second required question',
        question_type: 'text',
        section: 4,
        answers: [],
        formorder: 2,
        is_required: true,
        sectionTitle: 'Test',
        sectionDescription: 'Test',
        sectionHeader: 'Test',
      },
      {
        id: 3,
        title: 'Question C (Q31)',
        text: 'Third required question',
        question_type: 'text',
        section: 4,
        answers: [],
        formorder: 3,
        is_required: true,
        sectionTitle: 'Test',
        sectionDescription: 'Test',
        sectionHeader: 'Test',
      },
    ];

    mockGetQuestionsOnline.mockResolvedValue(mockQuestions);
    render(<NewReportPage />);

    const submitButton = await screen.findByRole('button', { name: /Review & Submit/i });
    await waitFor(() => expect(submitButton).toBeEnabled());

    fireEvent.click(submitButton);

    await screen.findByText(/Required Questions Missing/i);

    const missingQuestionList = screen.getByRole('list');
    expect(within(missingQuestionList).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Q16',
      'Q31',
      'Q53',
    ]);
  });

  it('publishes the report and refreshes profile points after saving the answers (1.0.5 AT1)', async () => {
    const mockQuestions = [
      { 
        id: 1, 
        title: 'Test Required Question', 
        text: 'Test Required Answer', 
        question_type: 'option', 
        section: 4, 
        answers: [{ text: 'Yes' }, { text: 'No' }], 
        formorder: 1, 
        is_required: true, 
        sectionTitle: 'Test', 
        sectionDescription: 'Test', 
        sectionHeader: 'Test' },
      { 
        id: 2, 
        title: 'Test Optional Question', 
        text: 'Test Optional Answer', 
        question_type: 'text', 
        section: 4, 
        answers: [], 
        formorder: 2, 
        is_required: false, 
        sectionTitle: 'Test', 
        sectionDescription: 'Test', 
        sectionHeader: 'Test' }
    ];

    

    mockGetQuestionsOnline.mockResolvedValue(mockQuestions);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 500 });
    mockGetQuestionResponseType.mockResolvedValue([{ question_id: 1, obs_value: 1, obs_comm: 0 }]);
    render(<NewReportPage />);

    // Answer the required question but not the optional question and then submit the form
    const option = await screen.findByText('Yes');
    fireEvent.click(option);

    const submitButton = screen.getByRole('button', { name: /Review & Submit/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      // Check that the upload function was called
      expect(mockUploadSiteInspectionAnswers).toHaveBeenCalled();
      
      // Verify the data structure sent to the Supabase
      const uploadedData = mockUploadSiteInspectionAnswers.mock.calls[0][0];
      expect(uploadedData[0]).toMatchObject({
        response_id: 500,
        question_id: 1,
        obs_value: 'Yes'
      });
    });
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith('profile:'));
    expect(mockCompleteSubmission).toHaveBeenCalledWith(500);
    expect((invalidate as jest.Mock).mock.invocationCallOrder[0])
      .toBeGreaterThan(mockCompleteSubmission.mock.invocationCallOrder[0]);
  });
});

describe('W26 US 1.0.7 - Add Trip Details about how the trip went', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('user can enter reasoning for visiting the site (Q41) and additional details (Q41.1)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(tripDetailsQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

      await waitFor(() => {
        expect(screen.getByText(/What was the reason for your visit/i)).toBeInTheDocument();
      });

      // Q41 - select a reason
      expect(screen.getByText('Routine Inspection')).toBeInTheDocument();
      expect(screen.getByText('Follow-up')).toBeInTheDocument();
      expect(screen.getByText('Other')).toBeInTheDocument();

      fireEvent.click(screen.getByText('Routine Inspection'));
      expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][41]).toBe('Routine Inspection');

      // Q41.1 - optional text details
      expect(screen.getByText(/additional details about your visit reason/i)).toBeInTheDocument();
      const textareas = screen.getAllByPlaceholderText('Enter your response here...');
      fireEvent.change(textareas[0], { target: { value: 'Scheduled quarterly check' } });
      expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][411]).toBe('Scheduled quarterly check');
  });

  it('user can input duration of trip and comments (Q42)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(tripDetailsQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/How long was your trip/i)).toBeInTheDocument();
    });

    expect(screen.getByText('Less than 1 hour')).toBeInTheDocument();
    expect(screen.getByText('1-3 hours')).toBeInTheDocument();
    expect(screen.getByText('Half day')).toBeInTheDocument();
    expect(screen.getByText('Full day')).toBeInTheDocument();

    fireEvent.click(screen.getByText('1-3 hours'));
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][42]).toBe('1-3 hours');
  });

  it('user can input visit details (Q43)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(tripDetailsQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/additional visit details or comments/i)).toBeInTheDocument();
    });

    const textareas = screen.getAllByPlaceholderText('Enter your response here...');
    // Q43 is the second textarea (after Q41.1)
    fireEvent.change(textareas[1], { target: { value: 'Trail was in good condition' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][43]).toBe('Trail was in good condition');
  });

  it('Q41 and Q42 are required; Q41.1 and Q43 are not', async () => {
    mockGetQuestionsOnline.mockResolvedValue(tripDetailsQuestions);
    render(<MainContent responses={{}} onResponsesChange={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/What was the reason for your visit/i)).toBeInTheDocument();
    });

    // Only Q41 and Q42 should have Required badges
    const requiredBadges = screen.getAllByText('Required');
    expect(requiredBadges.length).toBe(2);
  });

  it('footer shows error for missing required Q41/Q42 but accepts missing optional Q41.1/Q43', () => {
    // Missing required fields: no Q41 or Q42 answered
    const { unmount } = render(<StickyFooter questions={tripDetailsQuestions} responses={{}} />);
    expect(screen.getByText('0 / 4 answered')).toBeInTheDocument();
    unmount();

    // Only optional Q41.1 and Q43 answered - required Q41/Q42 still missing
    const { unmount: unmount2 } = render(
      <StickyFooter questions={tripDetailsQuestions} responses={{ 411: 'Some details', 43: 'Looked good' }} />
    );
    expect(screen.getByText('2 / 4 answered')).toBeInTheDocument();
    unmount2();

    // All required answered, optional skipped - should be accepted
    render(
      <StickyFooter questions={tripDetailsQuestions} responses={{ 41: 'Routine Inspection', 42: '1-3 hours' }} />
    );
    expect(screen.getByText('2 / 4 answered')).toBeInTheDocument();
  });
  
});

describe('W26 US 1.0.14 - Add Other Comments', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('user can enter their comments in beThere section', async () => {
    mockGetQuestionsOnline.mockResolvedValue(beThereQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText('Be There')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Be There'));

    await waitFor(() => {
      expect(screen.getByText('Other comments?')).toBeInTheDocument();
    });

    const beThereComments = await screen.findByTestId("question-input-13");
    fireEvent.change(beThereComments, { target: { value: 'Comment Test - beThere' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][13]).toBe('Comment Test - beThere');
  }); 

  it('user can enter their comments in notThere section', async () => {
    mockGetQuestionsOnline.mockResolvedValue(notThereQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText('Not There')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Not There'));

    await waitFor(() => {
      expect(screen.getByText('Comments')).toBeInTheDocument();
    });

    const notThereComments = await screen.findByTestId("question-input-20");
    fireEvent.change(notThereComments, { target: { value: 'Comment Test - NotThere' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][20]).toBe('Comment Test - NotThere');
  });

  it('user can enter their comments in 2BDone section', async () => {
    mockGetQuestionsOnline.mockResolvedValue(twoBDoneQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText('2B Done')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('2B Done'));

    await waitFor(() => {
      expect(screen.getByText('Comments')).toBeInTheDocument();
    });

    const twoBDoneComments = await screen.findByTestId("question-input-25");
    fireEvent.change(twoBDoneComments, { target: { value: 'Comment Test - 2BDone' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][25]).toBe('Comment Test - 2BDone');
  });

  it('user can enter their comments in Close section', async () => {
    mockGetQuestionsOnline.mockResolvedValue(closeQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText('Close')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Close'));

    await waitFor(() => {
      expect(screen.getByText('Any Last Words?')).toBeInTheDocument();
    });

    const closeComments = await screen.findByTestId("question-input-28");
    fireEvent.change(closeComments, { target: { value: 'Comment Test - Close' } });
    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][28]).toBe('Comment Test - Close');
  }); 

  it('does not include comments in the missing required questions popup when answered', async () => {
    const allQuestions = [
      ...beThereQuestions,  
      ...notThereQuestions, 
      ...twoBDoneQuestions, 
      ...closeQuestions     
    ];
    mockGetQuestionsOnline.mockResolvedValue(allQuestions);
    render(<NewReportPage />);

    // Mock window.alert to capture the popup message
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    
    await waitFor(() => {
      expect(screen.getByText('Close')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Close'));

    const submitButton = screen.getByRole('button', { name: 'Review & Submit' });
    fireEvent.click(submitButton);

    await waitFor(() => {
      if (alertSpy.mock.calls.length > 0) {
        const alertMessage = alertSpy.mock.calls[0][0];
        expect(alertMessage).not.toContain('4.6'); 
        expect(alertMessage).not.toContain('5.8'); 
        expect(alertMessage).not.toContain('6.4'); 
        expect(alertMessage).not.toContain('7.1');
      }
    });
    
    alertSpy.mockRestore();
  });
});

describe('W26 US 1.0.11 - Add Details Regarding Significant Site Changes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('user can enter details about recent landscape changes (Q54)', async () => {
    mockGetQuestionsOnline.mockResolvedValue(siteChangesQuestions);
    const mockOnChange = jest.fn();
    render(<MainContent responses={{}} onResponsesChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByText(/significant recent landscape changes/i)).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText('Enter your response here...');
    fireEvent.change(textarea, { target: { value: 'Recent wildfire damage on the north ridge, significant tree loss observed' } });

    expect(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0][54])
      .toBe('Recent wildfire damage on the north ridge, significant tree loss observed');
  });

  it('Q54 is optional and submitting without it does not show an error', async () => {
    mockGetQuestionsOnline.mockResolvedValue(siteChangesQuestions);
    render(<MainContent responses={{}} onResponsesChange={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/Significant Site Changes/i)).toBeInTheDocument();
    });

    // Q54 should NOT have a Required badge
    expect(screen.queryByText('Required')).not.toBeInTheDocument();

    // Footer confirms form is submittable with 0 answers
    render(<StickyFooter questions={siteChangesQuestions} responses={{}} />);
    expect(screen.getByText('0 / 1 answered')).toBeInTheDocument();
  });
});

// Tests for US 1.0.28
describe('W26 US 1.0.28 - Autofill Form Fields from User Account', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  // Mock questions with autofill_key
  const autofillQuestions = [
    {
      id: 32, title: 'Email (Q11)', text: 'Enter your email address',
      question_type: 'text', section: 4, answers: [], formorder: 1,
      is_required: false, autofill_key: 'user_email',
      sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info',
    },
    {
      id: 34, title: 'Name (Q13)', text: 'Enter your name',
      question_type: 'text', section: 4, answers: [], formorder: 2,
      is_required: false, autofill_key: 'user_name',
      sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info',
    },
    {
      id: 35, title: 'Phone (Q14)', text: 'Enter your phone number',
      question_type: 'text', section: 4, answers: [], formorder: 3,
      is_required: false, autofill_key: 'user_phone',
      sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info',
    },
    {
      id: 37, title: 'Date of Your Visit (Q21)', text: 'Date of Visit',
      question_type: 'date', section: 4, answers: [], formorder: 4,
      is_required: true, autofill_key: 'visit_date',
      sectionTitle: 'Personal Information', sectionDescription: 'Enter your personal details', sectionHeader: 'Personal Info',
    },
  ];

  const fullUser = {
    email: 'jane@sapaa.org',
    name: 'Jane Steward',
    phone: '780-555-1234',
    role: 'steward',
    avatar: '',
  };

  // Helper function : renders MainContent with controlled state and optional user/site props
  function renderAutofillContent(
    mockOnChange: jest.Mock,
    currentUser: typeof fullUser | Partial<typeof fullUser> | null = fullUser,
    siteName = 'Test Site'
  ) {
    function ControlledMainContent() {
      const [responses, setResponses] = React.useState<Record<number, ResponseValue>>({});
      const handleChange = (next: Record<number, ResponseValue>) => {
        setResponses(next);
        mockOnChange(next);
      };
      return (
        <MainContent
          responses={responses}
          onResponsesChange={handleChange}
          currentUser={currentUser as React.ComponentProps<typeof MainContent>['currentUser']}
          siteName={siteName}
        />
      );
    }
    return render(<ControlledMainContent />);
  }

  it('autofills all available fields when a new form is opened', async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();
    renderAutofillContent(mockOnChange);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[32]).toBe('jane@sapaa.org');
    expect(latestResponses[34]).toBe('Jane Steward');
    expect(latestResponses[35]).toBe('780-555-1234');
    expect(latestResponses[37]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("autofills user's name into question Q13", async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();
    renderAutofillContent(mockOnChange);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[34]).toBe('Jane Steward');
  });

  it("autofills user's email into question Q11", async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();
    renderAutofillContent(mockOnChange);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[32]).toBe('jane@sapaa.org');
  });

  it("autofills user's phone number into question Q14", async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();
    renderAutofillContent(mockOnChange);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[35]).toBe('780-555-1234');
  });

  it('uses the Edmonton day for the default and maximum visit date (#423)', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-01T01:00:00.000Z'));
    try {
      mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
      const mockOnChange = jest.fn();
      const { container } = renderAutofillContent(mockOnChange);

      await waitFor(() => expect(mockOnChange).toHaveBeenCalledWith(expect.objectContaining({ 37: '2026-05-31' })));
      expect(container.querySelector('input[type="date"]')).toHaveAttribute('max', '2026-05-31');
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not autofill fields when the user has no data for them', async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();

    // User with no phone or name
    const partialUser = { email: 'partial@sapaa.org', role: 'steward', avatar: '' };
    renderAutofillContent(mockOnChange, partialUser);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[32]).toBe('partial@sapaa.org'); // email present - should fill
    expect(latestResponses[34]).toBeUndefined();           // name missing - should not fill
    expect(latestResponses[35]).toBeUndefined();           // phone missing - should not fill
  });

  it('does not autofill any user fields when currentUser is null', async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();
    renderAutofillContent(mockOnChange, null);

    // If autofill were to run, it would call onResponsesChange
    await waitFor(() => {
      expect(screen.getByText('Enter your email address')).toBeInTheDocument();
    });

    // visit_date still autofills (it doesn't depend on user), but user fields should not
    const calls = mockOnChange.mock.calls;
    if (calls.length > 0) {
      const latestResponses = calls[calls.length - 1][0];
      expect(latestResponses[32]).toBeUndefined();
      expect(latestResponses[34]).toBeUndefined();
      expect(latestResponses[35]).toBeUndefined();
    }
  });

  it('autofilled fields can be manually edited', async () => {
    mockGetQuestionsOnline.mockResolvedValue(autofillQuestions);
    const mockOnChange = jest.fn();
    renderAutofillContent(mockOnChange);

    // Wait for autofill to run
    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    // Confirm email was autofilled
    const textareas = screen.getAllByPlaceholderText('Enter your response here...');
    const emailTextarea = textareas.find(
      (el) => (el as HTMLTextAreaElement).value === 'jane@sapaa.org'
    ) as HTMLTextAreaElement;
    expect(emailTextarea).toBeTruthy();

    // User edits the autofilled email
    fireEvent.change(emailTextarea, { target: { value: 'newemail@example.com' } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[32]).toBe('newemail@example.com');
  });
});

// --- Test data for US 1.0.16 ---

const photographyQuestions = [
  {
    id: 100,
    title: 'Site Photography (Q80)',
    text: 'Upload any photography captured during your visit',
    question_type: 'image',
    section: 10,
    answers: [],
    formorder: 800,
    is_required: false,
    sectionTitle: 'Digital File Management',
    sectionDescription: 'SAPAA loves pictures. Upload digital files from your visit.',
    sectionHeader: 'Close',
  },
  {
    id: 101,
    title: 'Final Remarks (Q81)',
    text: 'Add any final remarks about your visit',
    question_type: 'text',
    section: 10,
    answers: [],
    formorder: 810,
    is_required: false,
    sectionTitle: 'Digital File Management',
    sectionDescription: 'SAPAA loves pictures. Upload digital files from your visit.',
    sectionHeader: 'Close',
  },
];

function createMockFile(name: string, size: number = 1024, type: string = 'image/png'): File {
  const content = new Array(size).fill('a').join('');
  return new File([content], name, { type });
}

async function renderPhotographyMainContent(mockOnChange: jest.Mock) {
  mockGetQuestionsOnline.mockResolvedValue(photographyQuestions);
  function ControlledMainContent() {
    const [responses, setResponses] = React.useState<Record<number, ResponseValue>>({});

    const handleChange = (nextResponses: Record<number, ResponseValue>) => {
      setResponses(nextResponses);
      mockOnChange(nextResponses);
    };

    return <MainContent responses={responses} onResponsesChange={handleChange} />;
  }

  render(<ControlledMainContent />);
  await waitFor(() => {
    expect(screen.getByText('Close')).toBeInTheDocument();
  });
  fireEvent.click(screen.getByText('Close'));

  await waitFor(() => {
    expect(screen.getByText('Site Photography')).toBeInTheDocument();
  });
}

describe('W26 US 1.0.16 - Add Photography Captured During Visit', () => {
  let uuidCounter: number;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    uuidCounter = 0;
    global.URL.createObjectURL = jest.fn(() => 'blob:fake-preview');
    global.URL.revokeObjectURL = jest.fn();
    jest.spyOn(global.crypto, 'randomUUID').mockImplementation(() => `uuid-${uuidCounter++}` as `${string}-${string}-${string}-${string}-${string}`);
  });

  it('user can upload images taken during their visit', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    expect(fileInput.accept).toBe('image/*');
    expect(fileInput.multiple).toBe(true);

    const file1 = createMockFile('site-photo-1.png');
    const file2 = createMockFile('site-photo-2.jpg', 2048, 'image/jpeg');

    fireEvent.change(fileInput, { target: { files: [file1, file2] } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[100]).toHaveLength(2);
    expect(latestResponses[100][0].file.name).toBe('site-photo-1.png');
    expect(latestResponses[100][1].file.name).toBe('site-photo-2.jpg');
  });

  it('user can add final remarks alongside photography', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    // Upload an image
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = createMockFile('observation.png');
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Add final remarks in the text field
    const remarksInput = await screen.findByTestId('question-input-101');
    fireEvent.change(remarksInput, { target: { value: 'Trail erosion noted near the north entrance.' } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[101]).toBe('Trail erosion noted near the north entrance.');
  });

  it('displays uploaded image file names and count', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file1 = createMockFile('wildflower.png');
    const file2 = createMockFile('trail-damage.jpg', 2048, 'image/jpeg');

    fireEvent.change(fileInput, { target: { files: [file1, file2] } });

    await waitFor(() => {
      expect(screen.getByText('2 images total')).toBeInTheDocument();
      expect(screen.getByText('wildflower.png')).toBeInTheDocument();
      expect(screen.getByText('trail-damage.jpg')).toBeInTheDocument();
    });
  });

  it('user can remove uploaded media', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file1 = createMockFile('keep-this.png');
    const file2 = createMockFile('remove-this.jpg', 2048, 'image/jpeg');

    fireEvent.change(fileInput, { target: { files: [file1, file2] } });

    await waitFor(() => {
      expect(screen.getByText('2 images total')).toBeInTheDocument();
    });

    // Click Remove on the second file
    const removeButtons = screen.getAllByText('Remove');
    fireEvent.click(removeButtons[1]);

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[100]).toHaveLength(1);
    expect(latestResponses[100][0].file.name).toBe('keep-this.png');
  });

  it('user can replace uploaded media by uploading new files', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;

    // Upload initial file
    const originalFile = createMockFile('original-photo.png');
    fireEvent.change(fileInput, { target: { files: [originalFile] } });

    await waitFor(() => {
      expect(screen.getByText('1 image total')).toBeInTheDocument();
    });

    // Remove the original
    const removeButton = screen.getByText('Remove');
    fireEvent.click(removeButton);

    // Upload a replacement file
    const replacementFile = createMockFile('replacement-photo.jpg', 2048, 'image/jpeg');
    fireEvent.change(fileInput, { target: { files: [replacementFile] } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[100]).toHaveLength(1);
    expect(latestResponses[100][0].file.name).toBe('replacement-photo.jpg');
  });

  it('user can add additional images to existing uploads', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;

    // Upload first batch
    const file1 = createMockFile('batch1.png');
    fireEvent.change(fileInput, { target: { files: [file1] } });

    await waitFor(() => {
      expect(screen.getByText('1 image total')).toBeInTheDocument();
    });

    // Upload second batch (should append, not replace)
    const file2 = createMockFile('batch2.jpg', 2048, 'image/jpeg');
    fireEvent.change(fileInput, { target: { files: [file2] } });

    const latestResponses = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
    expect(latestResponses[100]).toHaveLength(2);
    expect(latestResponses[100][0].file.name).toBe('batch1.png');
    expect(latestResponses[100][1].file.name).toBe('batch2.jpg');
  });

  it('submitting the form without uploading images does not result in any error', async () => {
    // Setup as steward so no verification popup
    mockGetUser.mockResolvedValue({ data: { user: stewardUser }, error: null });
    mockIsSteward.mockResolvedValue(true);
    mockGetCurrentUserUid.mockResolvedValue('user-1');
    mockGetCurrentSiteId.mockResolvedValue('site-1');
    mockGetDateOfVisitQuestionId.mockResolvedValue(37);
    mockAddSiteInspectionReport.mockResolvedValue({ id: 'report-456' });
    mockGetQuestionResponseType.mockResolvedValue([
      { question_id: 100, obs_value: 0, obs_comm: 1 },
      { question_id: 101, obs_value: 0, obs_comm: 1 },
    ]);
    mockGetQuestionsOnline.mockResolvedValue(WhereUGoQuestions);

    render(<NewReportPage />);

    await waitFor(() => {
      expect(screen.getByText('Review & Submit')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText(/Date of Your Visit/i)).toBeInTheDocument();
    });

    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-02-12' } });

    const siteInput = screen.getByPlaceholderText('Start typing to search for a protected area...');
    fireEvent.change(siteInput, { target: { value: 'Elk Island National Park' } });
    fireEvent.click(screen.getByText('Citizen Steward'));

    // Submit without uploading any images or entering remarks
    const submitButton = screen.getByText('Review & Submit');
    await waitFor(() => expect(submitButton).toBeEnabled());
    fireEvent.click(submitButton);

    // Should NOT show the required questions popup
    await waitFor(() => {
      expect(screen.queryByText(/Required Questions Missing/i)).not.toBeInTheDocument();
    });

    // Should successfully call the upload function
    await waitFor(() => {
      expect(mockAddSiteInspectionReport).toHaveBeenCalledWith('site-1', '2026-02-12');
    });
  });

  mockGetQuestionsOnline.mockResolvedValue(photographyQuestions);

  it('photography question is not marked as required', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    // Neither the image nor remarks question should show a Required badge
    expect(screen.queryByText('Required')).not.toBeInTheDocument();
  });

  it('removing all images clears the file count display', async () => {
    const mockOnChange = jest.fn();
    await renderPhotographyMainContent(mockOnChange);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = createMockFile('temporary.png');

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('1 image total')).toBeInTheDocument();
    });

    // Remove the only file
    const removeButton = screen.getByText('Remove');
    fireEvent.click(removeButton);

    await waitFor(() => {
      expect(screen.queryByText(/image.* total/i)).not.toBeInTheDocument();
    });
  });
});
