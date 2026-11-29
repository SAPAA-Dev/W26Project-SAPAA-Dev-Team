"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from 'next/navigation';
import { takeBackDestination } from '@/lib/navigationStack';
import {
  Plus,
  GripVertical,
  Pencil,
  Save,
  X,
  Loader2,
  Eye,
  EyeOff,
  FileText,
  Type,
  List,
  CheckSquare,
  Image as ImageIcon,
  Calendar,
  AlertCircle,
  ArrowLeft
} from "lucide-react";
import RichTextEditor from "@/components/RichTextEditor";
import MarkdownText from "@/components/MarkdownText";
import Image from "next/image";
import {
  DndContext,
  rectIntersection,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import AdminNavBar from "../AdminNavBar";
import ProtectedRoute from "@/components/ProtectedRoute";
import {
  fetchFormSections,
  fetchFormQuestions,
  saveQuestion,
  toggleQuestionActive,
  addQuestion,
  reorderQuestions,
  type FormSection,
  type FormQuestion,
} from "@/utils/form-actions";

const QUESTION_TYPES = [
  { value: "option", label: "Radio", icon: List },
  { value: "selectall", label: "Checkbox", icon: CheckSquare },
  { value: "text", label: "Text", icon: Type },
  { value: "image", label: "Image", icon: ImageIcon },
  { value: "date", label: "Date", icon: Calendar },
];

function getTypeIcon(type: string) {
  const found = QUESTION_TYPES.find((t) => t.value === type.trim());
  return found?.icon ?? FileText;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function getTypeLabel(type: string) {
  const found = QUESTION_TYPES.find((t) => t.value === type.trim());
  return found?.label ?? type;
}

// Format: "Question Test (Q70)" - title text ending with (Q<number>)
const QUESTION_TITLE_REGEX = /\(Q(\d+)\)$/;
function isValidQuestionTitle(title: string): boolean {
  const t = title.trim();
  return t.length > 0 && QUESTION_TITLE_REGEX.test(t);
}

/** Extract Q number from title, e.g. "Question Test (Q70)" -> "70", or null if invalid. */
function getQNumberFromTitle(title: string): string | null {
  const m = title.trim().match(QUESTION_TITLE_REGEX);
  return m ? m[1]! : null;
}

// Format: "Q70_QuestionTest" - Q<number>_ then only letters and numbers (no spaces, no underscores after)
const QUESTION_KEY_REGEX = /^Q(\d+)_[a-zA-Z0-9]+$/;
function isValidQuestionKey(key: string): boolean {
  const k = key.trim();
  return k.length > 0 && QUESTION_KEY_REGEX.test(k);
}

/** Extract Q number from key, e.g. "Q70_QuestionTest" -> "70", or null if invalid. */
function getQNumberFromKey(key: string): string | null {
  const m = key.trim().match(QUESTION_KEY_REGEX);
  return m ? m[1]! : null;
}

/** True if both title and key are valid and their Q numbers match. */
function qNumbersMatch(title: string, key: string): boolean {
  const t = getQNumberFromTitle(title);
  const k = getQNumberFromKey(key);
  return t !== null && k !== null && t === k;
}

// ─── Main Page Component ─────────────────────────────────────────────
export default function FormEditorPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sections, setSections] = useState<FormSection[]>([]);
  const [questions, setQuestions] = useState<FormQuestion[]>([]);
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<FormQuestion | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<FormQuestion | null>(null);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const handleUpdatePreview = useCallback((draft: Partial<FormQuestion>) => {
    setSelectedQuestion(draft as FormQuestion);
  }, []);

  // ─── Data Fetching ───────────────────────────────────────────────
  // Counts question loads. Only the newest load may set the questions, so an older
  // response that arrives late cannot overwrite newer state, such as an optimistic toggle.
  const questionsRequest = useRef(0);

  const loadQuestions = useCallback(async () => {
    const request = ++questionsRequest.current;
    try {
      const data = await fetchFormQuestions();
      if (request === questionsRequest.current) setQuestions(data);
    } catch (err) {
      if (request === questionsRequest.current) setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSections() {
      try {
        const data = await fetchFormSections();
        if (cancelled) return;
        setSections(data);
        if (data.length > 0) setActiveSection((current) => current ?? data[0].id);
      } catch (err) {
        if (!cancelled) setError(errorMessage(err));
      }
    }
    async function loadData() {
      setLoading(true);
      await Promise.all([loadSections(), loadQuestions()]);
      if (!cancelled) setLoading(false);
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [loadQuestions]);

  // ─── Derived State ───────────────────────────────────────────────
  const currentQuestions = questions
    .filter((q) => q.section_id === activeSection)
    .sort((a, b) => (a.formorder ?? 0) - (b.formorder ?? 0));

  const currentSection = sections.find((s) => s.id === activeSection);

  // ─── Question CRUD ───────────────────────────────────────────────
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleSaveQuestion = async (question: FormQuestion) => {
    setSaving(true);
    setError(null);
    try {
      if (question.subtext == '') {
        question.subtext = null;
      }
      const result = await saveQuestion(question);
      if (!result.success) {
        // Keep the editor open so the admin can try again.
        setError("Failed to save question: " + result.error);
        return;
      }
      await loadQuestions();
      setEditingQuestion(null);
      showSuccess("Question saved successfully");
    } catch (err) {
      setError("Failed to save question: " + errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (id: number, currentStatus: boolean) => {
    try {
      // A load that started before this toggle returns the old status, so drop it.
      questionsRequest.current++;
      // Optimistic Update
      setQuestions(prev => 
        prev.map(q => q.id === id ? { ...q, is_active: !currentStatus } : q)
      );
      
      await toggleQuestionActive(id, currentStatus);
    } catch {
      // Revert on error
      loadQuestions(); 
      alert("Could not update question status.");
    }
  };

  const handleAddQuestion = async (newQuestion: {
    form_question: string;
    subtext: string;
    question_type: string;
    is_required: boolean;
    options: string[];
    question_key: string;
  }) => {
    if (!activeSection) return;
    setSaving(true);
    setError(null);
    try {
      const result = await addQuestion(activeSection, newQuestion);
      if (!result.success) {
        setError("Failed to add question: " + result.error);
        return;
      }
      await loadQuestions();
      setShowAddQuestion(false);
      showSuccess("Question added successfully");
    } catch (err) {
      setError("Failed to add question: " + errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ─── Drag-and-Drop ─────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const overId = String(over.id);
    if (overId.startsWith("section-")) return;

    const oldIndex = currentQuestions.findIndex((q) => q.id === active.id);
    const newIndex = currentQuestions.findIndex((q) => q.id === over.id);

    if (oldIndex < 0 || newIndex < 0) return;

    const reorderedSectionQuestions = arrayMove(currentQuestions, oldIndex, newIndex);

    const reorderedSectionIds = reorderedSectionQuestions.map((q) => q.id);
    const reorderedSectionMap = new Map(
      reorderedSectionQuestions.map((q) => [q.id, q])
    );

    let sectionInsertIndex = 0;
    const mergedQuestions = questions.map((q) => {
      if (q.section_id !== activeSection) return q;

      const replacement = reorderedSectionMap.get(reorderedSectionIds[sectionInsertIndex]);
      sectionInsertIndex++;
      return replacement ?? q;
    });

    const globallyOrderedQuestions = mergedQuestions.map((q, index) => ({
      ...q,
      formorder: index + 1,
    }));

    const prevQuestions = [...questions];
    setQuestions(globallyOrderedQuestions);

    try {
      const updates = globallyOrderedQuestions.map((q) => ({
        questionId: q.id,
        questionName: q.form_question,
        newOrder: q.formorder as number,
      }));

      await reorderQuestions(updates);
    } catch (err) {
      setQuestions(prevQuestions);
      setError("Failed to reorder: " + errorMessage(err));
    }
  };

  // ─── Handle Back Button Navigation ────────────────────────────────────────────────
  const handleBack = () => router.push(takeBackDestination());

  // ─── Loading State ───────────────────────────────────────────────
  if (loading) {
    return (
      <ProtectedRoute requireAdmin>
        <div className="min-h-screen classic-page-gradient flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
          <p className="text-text-muted font-medium">Loading form editor...</p>
        </div>
      </ProtectedRoute>
    );
  }

  // ─── Render ──────────────────────────────────────────────────────
  return (
    <ProtectedRoute requireAdmin>
    <div className="min-h-screen classic-page-gradient">
      <div className="classic-header-gradient text-white px-4 sm:px-6 py-4 shadow-lg">
          <div className="max-w-7xl mx-auto">
            {/* Back button */}
            <button
              onClick = {handleBack}
              className="flex items-center gap-1.5 text-on-brand hover:text-white transition-colors mb-4 group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="text-sm font-medium">Back</span>
            </button>
            
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-3">
              {/* Left: icon + title + subtitle */}
              <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                <Image
                  src="/images/sapaa-icon-white.png"
                  alt="SAPAA"
                  width={140}
                  height={140}
                  priority
                  className="h-12 sm:h-16 w-auto flex-shrink-0 opacity-100 mt-1"
                />
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-3 leading-tight">Form Editor</h1>
                  <p className="text-border-soft text-sm sm:text-base mt-0.5 max-w-md">
                    Manage inspection form sections and questions
                  </p>
                </div>
              </div>
              {/* Right: navbar - rendered inline, bg overridden to transparent */}
              <div className="w-full sm:w-auto [&>nav]:bg-none [&>nav]:bg-transparent [&>nav]:shadow-none [&>nav]:px-0 [&>nav]:py-0">
                <AdminNavBar />
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="max-w-7xl mx-auto px-6 pt-4">
            <div className="bg-error-surface border-2 border-error-border text-error px-4 py-3 rounded-xl flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">{error}</span>
              <button onClick={() => setError(null)} className="ml-auto">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {successMessage && (
          <div className="max-w-7xl mx-auto px-6 pt-4">
            <div className="bg-positive-surface border-2 border-positive-border text-positive-ink px-4 py-3 rounded-xl flex items-center gap-3">
              <span className="text-sm font-medium">{successMessage}</span>
            </div>
          </div>
        )}

        {/* Main Layout */}
        <div className="max-w-7xl mx-auto px-6 py-6">
          <DndContext
            sensors={sensors}
            collisionDetection={rectIntersection}
            onDragEnd={handleDragEnd}
          >
          <div className="flex gap-8 min-h-[calc(100vh-260px)]">
            {/* ── Sidebar: Sections ── */}
            <div className="w-[220px] flex-shrink-0">
              <div className="bg-white rounded-2xl border-2 border-border-soft p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-brand-deep uppercase tracking-wide">
                    Sections
                  </h3>
                </div>

                <div className="space-y-2">
                  {sections.map((section) => {
                    const count = questions.filter(
                      (q) => q.section_id === section.id
                    ).length;
                    return (
                      <SectionButton
                        key={section.id}
                        data-testid={`section-button-${section.id}`}
                        section={section}
                        count={count}
                        isActive={activeSection === section.id}
                        onClick={() => {
                          setActiveSection(section.id);
                          setSelectedQuestion(null);
                          setEditingQuestion(null);
                          setShowAddQuestion(false);
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── Center: Question List + Editor ── */}
            <div className="flex-1 min-w-0">
              {/* Section Header + Toolbar */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-brand-deep">
                    {currentSection?.title ?? "Select a section"}
                  </h2>
                  {currentSection?.description && (
                    <MarkdownText content={currentSection.description} className="text-sm text-text-muted mt-1" />
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setShowAddQuestion(true);
                      setEditingQuestion(null);
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 classic-action-gradient text-white text-sm font-semibold rounded-xl hover:shadow-lg transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    Add Question
                  </button>
                </div>
              </div>

              {/* Type Filter Chips */}
              <div className="flex gap-2 mb-4 flex-wrap">
                {QUESTION_TYPES.map((type) => {
                  const Icon = type.icon;
                  const count = currentQuestions.filter(
                    (q) => q.question_type.trim() === type.value
                  ).length;
                  return (
                    <div
                      key={type.value}
                      className="flex items-center gap-1.5 px-3 py-1.5 border-2 border-border-soft rounded-lg text-xs font-medium text-text-muted bg-white"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {type.label}
                      {count > 0 && (
                        <span className="bg-border-soft text-brand-deep px-1.5 py-0.5 rounded-full text-[10px] font-bold">
                          {count}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add Question Form */}
              {showAddQuestion && (
                <AddQuestionForm
                  sectionId={activeSection!}
                  saving={saving}
                  onSave={handleAddQuestion}
                  onCancel={() => {
                    setShowAddQuestion(false);
                    setSelectedQuestion(null); // Clear preview on cancel
                  }}
                  // Update the preview panel as the user types
                  onUpdate={handleUpdatePreview}
                />
              )}

              {/* Questions List */}
              {currentQuestions.length === 0 && !showAddQuestion ? (
                <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-border-soft">
                  <FileText className="w-12 h-12 text-border-soft mx-auto mb-3" />
                  <p className="text-text-muted font-medium">
                    No questions in this section yet.
                  </p>
                  <button
                    onClick={() => setShowAddQuestion(true)}
                    className="mt-4 text-sm text-brand-primary font-semibold hover:underline"
                  >
                    + Add a question
                  </button>
                </div>
              ) : (
                <SortableContext
                  items={currentQuestions.map((q) => q.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {currentQuestions.map((question) => (
                      <SortableQuestionCard
                        key={question.id}
                        data-testid={`question-card-${question.id}`}
                        question={question}
                        isSelected={selectedQuestion?.id === question.id}
                        isEditing={editingQuestion?.id === question.id}
                        saving={saving}
                        onSelect={() => setSelectedQuestion(question)}
                        onEdit={() => {
                          setSelectedQuestion(question);
                          setEditingQuestion({ ...question });
                          setShowAddQuestion(false);
                        }}
                        onToggleActive={() => handleToggleActive(question.id, question.is_active)}
                        onSave={handleSaveQuestion}
                        onCancelEdit={() => setEditingQuestion(null)}
                        editingQuestion={
                          editingQuestion?.id === question.id
                            ? editingQuestion
                            : null
                        }
                        onEditingChange={(q) => {
                          setEditingQuestion(q);
                          setSelectedQuestion(q);
                        }}
                      />
                    ))}
                  </div>
                </SortableContext>
              )}
            </div>

            {/* ── Right: Preview Panel ── */}
            <div className="w-[340px] flex-shrink-0 hidden lg:block">
              <div className="bg-page-cream rounded-2xl border-2 border-border-soft p-5 sticky top-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider">
                    Preview
                  </h3>
                  {/* Badge to show user they are looking at the 'Add Question' draft */}
                  {selectedQuestion?.id === -1 && (
                    <span className="text-[10px] bg-brand-primary text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
                      LIVE DRAFT
                    </span>
                  )}
                </div>

                {selectedQuestion ? (
                  <PreviewPanel question={selectedQuestion} />
                ) : (
                  <div className="text-center py-12">
                    <Eye className="w-10 h-10 text-border-soft mx-auto mb-3" />
                    <p className="text-sm text-text-muted">
                      Select a question or start adding one to see a preview
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
          </DndContext>
        </div>
      </div>
    </ProtectedRoute>
  );
}

// ─── SectionButton Component ─────────────────────────────────────────
function SectionButton({
  section,
  count,
  isActive,
  onClick,
  "data-testid": dataTestId,
}: {
  section: FormSection;
  count: number;
  isActive: boolean;
  onClick: () => void;
  "data-testid"?: string;
}) {
  return (
    <button
      onClick={onClick}
      data-testid={dataTestId}
      className={`w-full text-left px-3 py-3 rounded-xl text-sm font-medium transition-all flex items-center justify-between ${
        isActive
          ? "bg-success-surface-soft text-brand-primary border-2 border-brand-primary"
          : "text-text-muted border-2 border-border-soft hover:border-brand-sage"
      }`}
    >
      <span className="truncate">
        {section.header || section.title}
      </span>
      <span
        className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
          isActive
            ? "bg-brand-primary text-white"
            : "bg-border-soft text-text-muted"
        }`}
        data-testid={`section-count-${section.id}`}
      >
        {count}
      </span>
    </button>
  );
}

// ─── SortableQuestionCard Component ──────────────────────────────────
function SortableQuestionCard({
  question,
  isSelected,
  isEditing,
  saving,
  onSelect,
  onEdit,
  onToggleActive,
  onSave,
  onCancelEdit,
  editingQuestion,
  onEditingChange,
}: {
  question: FormQuestion;
  isSelected: boolean;
  isEditing: boolean;
  saving: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onToggleActive: (id: number, currentStatus: boolean) => Promise<void>;
  onSave: (q: FormQuestion) => void;
  onCancelEdit: () => void;
  editingQuestion: FormQuestion | null;
  onEditingChange: (q: FormQuestion | null) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  if (isEditing && editingQuestion) {
    return (
      <div ref={setNodeRef} style={style}>
        <EditQuestionForm
          question={editingQuestion}
          saving={saving}
          onChange={onEditingChange}
          onSave={() => onSave(editingQuestion)}
          onCancel={onCancelEdit}
        />
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`bg-white border-2 rounded-xl p-4 flex items-center justify-between cursor-pointer transition-all hover:shadow-sm ${
        isDragging ? "shadow-lg scale-[1.02]" : ""
      } ${
        isSelected
          ? "border-brand-primary shadow-sm"
          : "border-border-soft hover:border-brand-sage"
      } ${
        !question.is_active ? "opacity-60 bg-gray-50/50 border-dashed" : "" // Visual changes for hidden questions
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          {...attributes}
          {...listeners}
          className="touch-none flex-shrink-0 cursor-grab active:cursor-grabbing p-0.5 rounded hover:bg-border-soft transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-text-muted" />
        </button>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
            !question.is_active 
            ? "bg-gray-200 text-gray-500" // Dimmed icon background
            : isSelected
              ? "bg-brand-primary text-white"
              : "bg-border-soft text-brand-primary"
          }`}
        >
          {React.createElement(getTypeIcon(question.question_type), { className: "w-4 h-4" })}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brand-deep truncate">
            {question.form_question || "Untitled Question"}
          </p>
          {!question.is_active && (
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-200 text-gray-600 rounded-full font-bold uppercase tracking-tight">
              Hidden
            </span>
          )}
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-text-muted">
              {getTypeLabel(question.question_type)}
            </span>
            {question.is_required && (
              <span className="text-[10px] px-1.5 py-0.5 bg-error-surface text-error rounded-full font-semibold">
                Required
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-brand-primary hover:bg-success-surface-soft transition-all"
          title="Edit"
          data-testid="edit-question-button"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleActive(question.id, question.is_active);
          }}
          className={`p-1.5 rounded-md transition-colors ${
            question.is_active 
              ? "text-text-muted hover:text-brand-deep hover:bg-page-cream"
              : "text-amber-600 bg-amber-50 hover:bg-amber-100"
          }`}
          title={question.is_active ? "Hide Question" : "Show Question"}
          data-testid={question.is_active ? question.form_question + " Hide Button" : question.form_question + " Show Button"}
          >
          {question.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

// ─── EditQuestionForm Component ──────────────────────────────────────
function EditQuestionForm({
  question,
  saving,
  onChange,
  onSave,
  onCancel,
}: {
  question: FormQuestion;
  saving: boolean;
  onChange: (q: FormQuestion) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const needsOptions = ["option", "selectall"].includes(
    question.question_type.trim()
  );

  const titleValid = isValidQuestionTitle(question.form_question || "");
  const missingOptions = needsOptions && !question.options.some(
    (option) => option.is_active && option.option_text.trim()
  );
  const blankActiveOption = needsOptions && question.options.some(
    (option) => option.is_active && !option.option_text.trim()
  );
  const canSave = titleValid && !missingOptions && !blankActiveOption;

  return (
    <div className="bg-white border-2 border-brand-primary rounded-xl p-5 shadow-md">
      <h4 className="text-sm font-bold text-brand-deep mb-4">Edit Question</h4>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
            Question Title
          </label>
          <input
            type="text"
            data-testid="edit-question-title"
            value={question.form_question || ""}
            onChange={(e) =>
              onChange({ ...question, form_question: e.target.value })
            }
            className={`w-full mt-1 px-3 py-2.5 border-2 rounded-xl text-sm focus:outline-none transition-colors ${
              (question.form_question || "").trim() && !titleValid
                ? "border-red-500 focus:border-red-500"
                : "border-input-border-strong focus:border-brand-primary"
            }`}
          />
          {(question.form_question || "").trim() && !titleValid && (
            <p className="mt-1 text-xs text-red-600 flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Must be in this format: Question Test (Q70)
            </p>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
            Description / Subtext
          </label>
          <RichTextEditor
            testId="edit-question-subtext"
            value={question.subtext || ""}
            onChange={(val) => onChange({ ...question, subtext: val })}
            rows={2}
            className="mt-1"
          />
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
              Question Type
            </label>
            <div className="grid grid-cols-5 gap-2 opacity-60 cursor-not-allowed">
              {QUESTION_TYPES.map((type) => {
                const Icon = type.icon;
                const isSelected = question.question_type === type.value;
                return (
                  <div
                    key={type.value}
                    className={`flex flex-col items-center gap-1 p-1 rounded-xl border-2 transition-all ${
                      isSelected
                        ? "border-brand-primary bg-brand-primary/5 text-brand-primary"
                        : "border-border-soft text-text-muted"
                    }`}
                  >
                    <Icon size={15} />
                    <span className="text-[10px] font-medium">{type.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 px-3 py-2.5 border-2 border-border-soft rounded-xl cursor-pointer hover:border-brand-sage transition-colors">
              <input
                type="checkbox"
                checked={question.is_required}
                onChange={(e) =>
                  onChange({ ...question, is_required: e.target.checked })
                }
                className="w-4 h-4 text-brand-primary rounded focus:ring-brand-primary"
              />
              <span className="text-sm font-medium text-brand-deep">
                Required
              </span>
            </label>
          </div>
        </div>

        {/* Options Editor */}
        {needsOptions && (
          <div>
            <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
              Options
            </label>
            <div className="mt-2 space-y-2">
              {question.options.map((opt, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={opt.option_text}
                    onChange={(e) => {
                      const newOpts = [...question.options];
                      newOpts[i] = { ...opt, option_text: e.target.value };
                      onChange({ ...question, options: newOpts });
                    }}
                    className="flex-1 px-3 py-2 border-2 border-input-border-strong rounded-lg text-sm focus:outline-none focus:border-brand-primary transition-colors"
                  />
                  <button
                    onClick={() => {
                      const newOpts = question.options.filter(
                        (_, idx) => idx !== i
                      );
                      onChange({ ...question, options: newOpts });
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-error hover:bg-error-surface transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                onClick={() =>
                  onChange({
                    ...question,
                    options: [
                      ...question.options,
                      { id: -Date.now(), option_text: "", is_active: true },
                    ],
                  })
                }
                className="text-sm text-brand-primary font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add option
              </button>
            </div>
            {(missingOptions || blankActiveOption) && (
              <p className="mt-2 text-xs text-error" role="alert">
                {missingOptions ? "Add at least one answer option." : "Enter text for every active answer option."}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-5 pt-4 border-t-2 border-border-soft">
        <button
          onClick={() => canSave && onSave()}
          disabled={saving || !canSave}
          className="flex items-center gap-2 px-4 py-2.5 classic-action-gradient text-white text-sm font-semibold rounded-xl disabled:opacity-50 hover:shadow-lg transition-all"
          data-testid="save-question-button"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2.5 border-2 border-border-soft text-text-muted text-sm font-semibold rounded-xl hover:bg-border-soft transition-all"
          data-testid="cancel-button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── AddQuestionForm Component ───────────────────────────────────────
function AddQuestionForm({
  sectionId,
  saving,
  onSave,
  onCancel,
  onUpdate,
} : {
  sectionId: number;
  saving: boolean;
  onSave: (q: {
    form_question: string;
    subtext: string;
    question_type: string;
    is_required: boolean;
    options: string[];
    question_key: string;
  }) => void;
  onCancel: () => void;
  onUpdate: (q: Partial<FormQuestion>) => void; // New prop
}) {
  const [title, setTitle] = useState("");
  const [subtext, setSubtext] = useState("");
  const [type, setType] = useState("option");
  const [required, setRequired] = useState(false);
  const [options, setOptions] = useState(["", ""]);
  const [optionsEdited, setOptionsEdited] = useState(false);
  const [questionKey, setQuestionKey] = useState("");

  const needsOptions = ["option", "selectall"].includes(type);

  const titleValid = isValidQuestionTitle(title);
  const keyValid = isValidQuestionKey(questionKey);
  const qMatch = qNumbersMatch(title, questionKey);
  const answerOptions = options.filter((option) => option.trim());
  const missingOptions = needsOptions && !answerOptions.length;
  const canSubmit = titleValid && keyValid && qMatch && !missingOptions;

  const updateOptions = (nextOptions: string[]) => {
    setOptions(nextOptions);
    setOptionsEdited(true);
  };

  // Sync with preview panel whenever local state changes
  useEffect(() => {
  onUpdate({
    id: -1, // Temporary ID to mark as draft
    form_question: title || "Untitled Question", // Fallback for preview
    subtext,
    question_type: type,
    is_required: required,
    options: options.map((opt, i) => ({ 
      id: i, 
      option_text: opt || `Option ${i + 1}`, // Shows "Option 1" in preview if empty
      is_active: true 
    })),
    section_id: sectionId,
  });
}, [title, subtext, type, required, options, sectionId, onUpdate]);

  return (
    <div className="bg-white border-2 border-brand-primary rounded-xl p-5 shadow-md mb-4">
      <h4 className="text-sm font-bold text-brand-deep mb-4">
        New Question
      </h4>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
            Question Title
          </label>
          <input
            type="text"
            value={title}
            title="add-question-title"
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Must be in this format -> Question Test (Q70)"
            className={`w-full mt-1 px-3 py-2.5 border-2 rounded-xl text-sm focus:outline-none transition-colors placeholder:text-text-muted ${
              (title.trim() && !titleValid) || (titleValid && keyValid && !qMatch)
                ? "border-red-500 focus:border-red-500"
                : "border-input-border-strong focus:border-brand-primary"
            }`}
            data-testid="add-question-title"
          />
          {title.trim() && !titleValid && (
            <p className="mt-1 text-xs text-red-600 flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Must be in this format: Question Test (Q70)
            </p>
          )}
          {titleValid && keyValid && !qMatch && (
            <p className="mt-1 text-xs text-red-600 flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Q number in title must match question key
            </p>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
            Description / Subtext
          </label>
          <RichTextEditor
            testId="add-question-subtext"
            value={subtext}
            onChange={setSubtext}
            placeholder="Additional context for the question (optional)"
            rows={2}
            className="mt-1"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
            Question Key
          </label>
          <input
            type="text"
            title="add-question-key"
            value={questionKey}
            onChange={(e) => setQuestionKey(e.target.value)}
            placeholder="Q70_QuestionTest (letters and numbers only after underscore)"
            className={`w-full mt-1 px-3 py-2.5 border-2 rounded-xl text-sm focus:outline-none transition-colors placeholder:text-text-muted ${
              questionKey.trim() && (!keyValid || (titleValid && keyValid && !qMatch))
                ? "border-red-500 focus:border-red-500"
                : "border-input-border-strong focus:border-brand-primary"
            }`}
            data-testid="add-question-key"
          />
          {questionKey.trim() && !keyValid && (
            <p className="mt-1 text-xs text-red-600 flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Must be in format: Q70_QuestionTest (letters and numbers only after underscore, no spaces)
            </p>
          )}
          {titleValid && keyValid && !qMatch && (
            <p className="mt-1 text-xs text-red-600 flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Q number in title must match question key (e.g. Q{getQNumberFromTitle(title) ?? "?"} in both)
            </p>
          )}
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
              Type
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {QUESTION_TYPES.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.value}
                    onClick={() => setType(t.value)}
                    className={`flex items-center gap-1.5 px-3 py-2 border-2 rounded-lg text-xs font-medium transition-all ${
                      type === t.value
                        ? "border-brand-primary bg-success-surface-soft text-brand-primary"
                        : "border-border-soft text-text-muted hover:border-brand-sage"
                    }`}
                    data-testid={`question-type-${t.label}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="w-4 h-4 text-brand-primary rounded focus:ring-brand-primary"
          />
          <span className="text-sm font-medium text-brand-deep">
            Required question
          </span>
        </label>

        {/* Options */}
        {needsOptions && (
          <div>
            <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">
              Answer Options
            </label>
            <div className="mt-2 space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const newOpts = [...options];
                      newOpts[i] = e.target.value;
                      updateOptions(newOpts);
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 px-3 py-2 border-2 border-input-border-strong rounded-lg text-sm focus:outline-none focus:border-brand-primary transition-colors placeholder:text-text-muted"
                  />
                  {options.length > 2 && (
                    <button
                      onClick={() =>
                        updateOptions(options.filter((_, idx) => idx !== i))
                      }
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-error hover:bg-error-surface transition-all"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={() => updateOptions([...options, ""])}
                className="text-sm text-brand-primary font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add option
              </button>
            </div>
            {missingOptions && (
              <p
                key={optionsEdited ? "option-error" : "option-instruction"}
                className={`mt-2 text-xs ${optionsEdited ? "text-error" : "text-text-muted"}`}
                role={optionsEdited ? "alert" : undefined}
              >
                Add at least one answer option.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-5 pt-4 border-t-2 border-border-soft">
        <button
          onClick={() =>
            canSubmit &&
            onSave({
              form_question: title.trim(),
              subtext,
              question_type: type,
              is_required: required,
              options: needsOptions ? answerOptions : [],
              question_key: questionKey.trim(),
            })
          }
          disabled={saving || !canSubmit}
          className="flex items-center gap-2 px-4 py-2.5 classic-action-gradient text-white text-sm font-semibold rounded-xl disabled:opacity-50 hover:shadow-lg transition-all"
          data-testid="save-new-question"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          Add Question
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2.5 border-2 border-border-soft text-text-muted text-sm font-semibold rounded-xl hover:bg-border-soft transition-all"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── PreviewPanel Component ──────────────────────────────────────────
function PreviewPanel({ question }: { question: FormQuestion }) {
  const questionType = question.question_type.trim();

  return (
    <div className="bg-white rounded-xl border-2 border-border-soft p-5">
      {/* Question Header */}
      <div className="flex items-start gap-3 mb-4">
        <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-page-cream text-brand-primary flex items-center justify-center font-bold text-sm">
          Q
        </span>
        <div>
          <h4 className="font-bold text-brand-deep text-sm leading-tight">
            {question.form_question || "Untitled Question"}
          </h4>
          {question.subtext && (
            <MarkdownText content={question.subtext} className="text-xs text-text-muted mt-1" />
          )}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-page-cream text-text-muted font-medium">
              {getTypeLabel(questionType)}
            </span>
            {question.is_required && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-error-surface text-error font-semibold">
                Required
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Preview Body */}
      <div className="space-y-2">
        {questionType === "option" &&
          question.options.map((opt, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-3 py-2.5 border-2 border-border-soft rounded-xl text-sm text-brand-deep"
            >
              <div className="w-5 h-5 border-2 border-border-soft rounded-full flex-shrink-0" />
              {opt.option_text}
            </div>
          ))}

        {questionType === "selectall" &&
          question.options.map((opt, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-3 py-2.5 border-2 border-border-soft rounded-xl text-sm text-brand-deep"
            >
              <div className="w-5 h-5 border-2 border-border-soft rounded flex-shrink-0" />
              {opt.option_text}
            </div>
          ))}

        {(questionType === "text" || questionType === "text\n") && (
          <div className="w-full h-20 border-2 border-border-soft rounded-xl bg-page-cream/30 flex items-start p-3">
            <span className="text-xs text-text-muted">
              Text response area...
            </span>
          </div>
        )}

        {questionType === "date" && (
          <div className="w-full px-3 py-2.5 border-2 border-border-soft rounded-xl text-sm text-text-muted">
            mm/dd/yyyy
          </div>
        )}

        {questionType === "image" && (
          <div className="border-2 border-dashed border-border-soft rounded-xl p-6 text-center bg-page-cream/30">
            <ImageIcon className="w-8 h-8 text-border-soft mx-auto mb-2" />
            <p className="text-xs text-text-muted">
              Drag and drop or click to upload
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
