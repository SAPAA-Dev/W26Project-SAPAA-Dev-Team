import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import FormEditorPage from '../../app/admin/form-editor/page';
import * as formActions from '../../utils/form-actions';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), back: jest.fn() })),
  usePathname: jest.fn(() => '/admin/form-editor'),
  useParams: jest.fn(() => ({ namesite: 'Test%20Site', responseId: '42' })),
}));

// Mock next/image
jest.mock('next/image', () => function MockImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element -- test mock of next/image
  return <img {...props} alt={props.alt} />;
});

// Mock components
jest.mock('../../app/admin/AdminNavBar', () => function MockAdminNavBar() { return <div>AdminNavBarMock</div>; });
jest.mock('../../components/ProtectedRoute', () => function MockProtectedRoute({ children }: { children: React.ReactNode }) { return <div>{children}</div>; });

// Mock @dnd-kit
jest.mock('@dnd-kit/core', () => ({
  DndContext: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  rectIntersection: jest.fn(),
  PointerSensor: jest.fn(),
  useSensor: jest.fn(() => ({})),
  useSensors: jest.fn(() => []),
  useDroppable: jest.fn(() => ({ setNodeRef: jest.fn(), isOver: false })),
}));

jest.mock('@dnd-kit/sortable', () => ({
  SortableContext: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  verticalListSortingStrategy: jest.fn(),
  useSortable: jest.fn(() => ({
    attributes: {},
    listeners: {},
    setNodeRef: jest.fn(),
    transform: null,
    transition: null,
    isDragging: false,
  })),
  arrayMove: jest.fn((arr: unknown[], from: number, to: number) => {
    const result = [...arr];
    const [item] = result.splice(from, 1);
    result.splice(to, 0, item);
    return result;
  }),
}));

jest.mock('@dnd-kit/utilities', () => ({
  CSS: { Transform: { toString: jest.fn(() => '') } },
}));

// Mock admin functions
jest.mock('../../utils/form-actions', () => ({
  fetchFormSections: jest.fn(),
  fetchFormQuestions: jest.fn(),
  saveQuestion: jest.fn(),
  toggleQuestionActive: jest.fn(),
  addQuestion: jest.fn(),
  reorderQuestions: jest.fn(),
}));

// ─── Test Data ────────────────────────────────────────────────────────

const mockSections: formActions.FormSection[] = [
  { id: 1, title: 'General Information', description: 'Basic site details', header: 'General' },
];

// All questions as they appear in the admin form editor (includes is_active flag)
const allAdminQuestions: formActions.FormQuestion[] = [
  {
    id: 101,
    form_question: 'Site Name (Q1)',
    subtext: 'Enter the official site name',
    question_type: 'text',
    is_required: true,
    is_active: true,
    section_id: 1,
    autofill_key: null,
    question_key_id: 1,
    formorder: 1,
    options: [],
  },
  {
    id: 102,
    form_question: 'Water Quality (Q2)',
    subtext: 'Rate the water quality',
    question_type: 'option',
    is_required: true,
    is_active: true,
    section_id: 1,
    autofill_key: null,
    question_key_id: 2,
    formorder: 2,
    options: [
      { id: 1, option_text: 'Good', is_active: true },
      { id: 2, option_text: 'Fair', is_active: true },
      { id: 3, option_text: 'Poor', is_active: true },
    ],
  },
  {
    id: 103,
    form_question: 'Additional Notes (Q3)',
    subtext: null,
    question_type: 'text',
    is_required: false,
    is_active: true,
    section_id: 1,
    autofill_key: null,
    question_key_id: 3,
    formorder: 3,
    options: [],
  },
];

describe('Admin Hide/Show Questions on Site Inspection Form', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (formActions.fetchFormSections as jest.Mock).mockResolvedValue(mockSections);
    (formActions.fetchFormQuestions as jest.Mock).mockResolvedValue(allAdminQuestions);
    (formActions.toggleQuestionActive as jest.Mock).mockResolvedValue(undefined);
  });

  const questionsWithHidden = allAdminQuestions.map(question =>
    question.id === 102 ? { ...question, is_active: false } : question
  );

  it('shows the Hidden badge and Show button for a hidden question', async () => {
    (formActions.fetchFormQuestions as jest.Mock).mockResolvedValue(questionsWithHidden);
    render(<FormEditorPage />);

    expect(await screen.findByTestId('Water Quality (Q2) Show Button')).toBeInTheDocument();
    expect(screen.getByText('Hidden')).toBeInTheDocument();
  });

  it('shows the Hide button for a visible question', async () => {
    render(<FormEditorPage />);

    expect(await screen.findByTestId('Water Quality (Q2) Hide Button')).toBeInTheDocument();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
  });

  it('requests hiding a question and updates its status (W26 US 1.0.25 AT1, AT2)', async () => {
    render(<FormEditorPage />);
    fireEvent.click(await screen.findByTestId('Water Quality (Q2) Hide Button'));

    expect(formActions.toggleQuestionActive).toHaveBeenCalledWith(102, true);
    expect(await screen.findByTestId('Water Quality (Q2) Show Button')).toBeInTheDocument();
    expect(screen.getByText('Hidden')).toBeInTheDocument();
  });

  it('requests showing a question and updates its status (W26 US 1.0.25 AT4, AT5)', async () => {
    (formActions.fetchFormQuestions as jest.Mock).mockResolvedValue(questionsWithHidden);
    render(<FormEditorPage />);
    fireEvent.click(await screen.findByTestId('Water Quality (Q2) Show Button'));

    expect(formActions.toggleQuestionActive).toHaveBeenCalledWith(102, false);
    expect(await screen.findByTestId('Water Quality (Q2) Hide Button')).toBeInTheDocument();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
  });

  it('shows an error and restores the saved status when hiding fails (W26 US 1.0.25 AT1, AT2)', async () => {
    const alert = jest.spyOn(window, 'alert').mockImplementation(() => undefined);
    try {
      (formActions.toggleQuestionActive as jest.Mock).mockRejectedValueOnce(new Error('Save failed'));
      render(<FormEditorPage />);
      fireEvent.click(await screen.findByTestId('Water Quality (Q2) Hide Button'));

      expect(formActions.toggleQuestionActive).toHaveBeenCalledWith(102, true);
      expect(await screen.findByTestId('Water Quality (Q2) Hide Button')).toBeInTheDocument();
      expect(alert).toHaveBeenCalledWith('Could not update question status.');
      expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    } finally {
      alert.mockRestore();
    }
  });
});
