'use server';

import { createServerSupabase } from './server';
import { requireApprovedCaller } from '../auth-checks';
import { READ_DENIED } from './queryErrors';

export interface InspectionForm {
  id: number;
  namesite: string;
  questions: Array<question> | null;
  sections: Array<string>
  inspectdate: string | null;
}

export interface question {
  id: number;
  section: number;
  title: string | null;
  text: string | null;
  question_type: string;
  is_required: boolean | null;
  answers: Array<string>;
  formorder?: number | null; 
  sectionTitle?: string | null;
  sectionDescription?: string | null;
  sectionHeader?: string | null;
}

export async function getQuestionResponseType() {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('questions')
    .select('id, obs_value, obs_comm')
    .eq('is_active', true);

  if (error) {
    throw new Error(error.message || 'Failed to fetch question response types');
  }

  return (data ?? []).map((q) => ({
    question_id: q.id,
    obs_value: q.obs_value,
    obs_comm: q.obs_comm,
  }));
}

export async function getQuestionsOnline(): Promise<question[]> {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from('questions')
    .select(`
      id,
      subtext,
      question_type,
      is_required,
      section_id,
      form_question,
      autofill_key,
      question_options (
        option_text
      ),
      formorder,
      form_sections!questions_section_id_fkey (
        title,
        description,
        header
      )
    `)
    .eq('is_active', true)
    .eq('question_options.is_active', true)
    .order('position', { referencedTable: 'question_options', ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to fetch questions');
  }

  interface QuestionOnlineRow {
    id: number;
    subtext: string | null;
    question_type: string;
    is_required: boolean | null;
    section_id: number;
    form_question: string | null;
    autofill_key: string | null;
    question_options: Array<{ option_text: string }> | null;
    formorder: number | null;
    form_sections: { title: string | null; description: string | null; header: string | null } | null;
  }

  // The untyped client types a many-to-one embed as an array; at runtime it is one object.
  return ((data ?? []) as unknown as QuestionOnlineRow[]).map((q) => ({
    id: q.id,
    text: q.subtext,
    title: q.form_question,
    question_type: q.question_type,
    is_required: q.is_required ?? null,
    section: q.section_id,
    autofill_key: q.autofill_key ?? null,
    // question.answers is declared non-null, but a question without options still yields null here.
    answers: (q.question_options?.map((opt) => opt.option_text) ?? null) as string[],
    formorder: q.formorder ?? null,
    sectionTitle: q.form_sections?.title ?? null,
    sectionDescription: q.form_sections?.description ?? null,
    sectionHeader: q.form_sections?.header ?? null,
  }));
}

export async function getDateOfVisitQuestionId() {
  await requireApprovedCaller(READ_DENIED);
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from('questions')
    .select('id')
    .eq('question key', "Q21_Date_Of_Visit")
    .single();
  if (error || !data) return null;
  return data.id;
}
