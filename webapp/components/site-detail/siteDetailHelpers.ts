import { formatDate, isIsoDate } from '@/lib/dates';
import type { FormAnswer, FormResponse } from '@/utils/supabase/reports';

export type InspectionViewMode = 'by-date' | 'by-question' | 'image-gallery';

export interface QuestionComparison {
  questionId: string;
  questionText: string;
  section_id: number | null;
  section_title: string | null;
  answers: Array<{
    inspectionId: number;
    date: string;
    displayDate: string;
    answer: string;
    isHidden: boolean;
  }>;
}

export interface QuestionComparisonSection {
  sectionId: number | null;
  sectionTitle: string | null;
  questions: QuestionComparison[];
}

export type GalleryItem = {
  id: string;
  kind?: 'attachments' | 'homepage_image_uploads';
  site_id?: string | number | null;
  site_name?: string | null;
  filename: string;
  storage_key: string;
  file_size_bytes?: number | null;
  imageUrl: string;
  caption?: string | null;
  identifier?: string | null;
  response_id?: string | null;
  question_id?: string | null;
  content_type?: string | null;
  date?: string | null;
  photographer?: string | null;
  is_hidden?: boolean;
};

export function getInspectionDate(response: FormResponse): string | null {
  return response.inspection_date ?? response.created_at ?? null;
}

export function formatInspectionExportDate(dateString: string | null): string {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-US', {
    timeZone: isIsoDate(dateString) ? 'UTC' : undefined,
  });
}

export function groupAnswersBySection(answers: FormAnswer[]) {
  const sections: Array<{
    sectionId: number | null;
    sectionTitle: string | null;
    answers: FormAnswer[];
  }> = [];
  const seen = new Map<number | string, number>();

  for (const answer of answers) {
    const key = answer.section_id ?? 'null';
    if (!seen.has(key)) {
      seen.set(key, sections.length);
      sections.push({ sectionId: answer.section_id, sectionTitle: answer.section_title, answers: [] });
    }
    sections[seen.get(key)!].answers.push(answer);
  }

  return sections;
}

export function computeAverageNaturalness(
  items: Array<Pick<FormResponse, 'naturalness_score'>>
): { average: number | null; text: string } {
  const scores: number[] = [];
  const re = /^(\d+(\.\d+)?)/;

  for (const item of items) {
    if (typeof item.naturalness_score !== 'string') continue;
    const match = item.naturalness_score.trim().match(re);
    if (match) scores.push(parseFloat(match[1]));
  }

  if (scores.length === 0) return { average: null, text: 'N/A' };

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const rounded = Math.round(avg * 10) / 10;

  let label = 'N/A';
  if (rounded >= 3.5) label = 'Excellent';
  else if (rounded >= 2.5) label = 'Good';
  else if (rounded >= 1.5) label = 'Fair';
  else label = 'Poor';

  return { average: rounded, text: label };
}

export function normalizeScore(score: string | null): string {
  if (!score || score.trim() === '') return 'N/A';
  const trimmed = score.trim();
  if (trimmed.toLowerCase() === 'cannot answer') return 'Cannot Answer';
  return trimmed;
}

export function formatAgeBadge(days: number): string {
  if (!days || days < 0) return 'New';
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}yr ago`;
}

export function buildQuestionComparisons(
  inspections: FormResponse[],
  missingDateLabel = 'N/A'
): QuestionComparison[] {
  const questionMap = new Map<string, {
    label: string;
    section_id: number | null;
    section_title: string | null;
    answers: QuestionComparison['answers'];
  }>();

  inspections.forEach((response) => {
    response.answers.forEach((answer) => {
      const key = String(answer.question_id);
      if (!questionMap.has(key)) {
        questionMap.set(key, {
          label: answer.question_text,
          section_id: answer.section_id,
          section_title: answer.section_title,
          answers: [],
        });
      }
      const value = answer.obs_value ?? answer.obs_comm ?? '';
      const inspectionDate = getInspectionDate(response);
      if (value) {
        questionMap.get(key)!.answers.push({
          inspectionId: response.id,
          date: inspectionDate ?? '',
          displayDate: formatDate(inspectionDate, 'medium', { missingLabel: missingDateLabel }),
          answer: isIsoDate(value) ? formatDate(value) : value,
          isHidden: answer.is_hidden === true,
        });
      }
    });
  });

  return Array.from(questionMap.entries())
    .map(([questionId, { label, section_id, section_title, answers }]) => ({
      questionId,
      questionText: label,
      section_id,
      section_title,
      answers: answers.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    }))
    .sort((a, b) => parseInt(a.questionId) - parseInt(b.questionId));
}

export function groupQuestionsBySection(questionComparisons: QuestionComparison[]): QuestionComparisonSection[] {
  const sections: QuestionComparisonSection[] = [];
  const seen = new Map<number | string, number>();

  for (const comparison of questionComparisons) {
    const key = comparison.section_id ?? 'null';
    if (!seen.has(key)) {
      seen.set(key, sections.length);
      sections.push({
        sectionId: comparison.section_id,
        sectionTitle: comparison.section_title,
        questions: [],
      });
    }
    sections[seen.get(key)!].questions.push(comparison);
  }

  return sections;
}

export async function fetchSiteGallery(siteId: number): Promise<GalleryItem[]> {
  const galleryResponse = await fetch(`/api/sites/${siteId}/gallery`);
  const galleryData = await galleryResponse.json();
  if (!galleryResponse.ok) {
    throw new Error(galleryData.error || 'Failed to load gallery');
  }

  const homepageResponse = await fetch(`/api/homepage-images/${siteId}`);
  const homepageData = await homepageResponse.json();
  if (!homepageResponse.ok) {
    throw new Error(homepageData.error || 'Failed to load homepage-images');
  }

  return [
    ...(galleryData.items || []).map((item: GalleryItem & { created_at?: string | null }) => ({
      ...item,
      kind: 'attachments' as const,
      sortDate: item.created_at ?? item.date ?? '',
    })),
    ...(homepageData.items || []).map((item: GalleryItem & { created_at?: string | null }) => ({
      ...item,
      kind: 'homepage_image_uploads' as const,
      sortDate: item.date ?? item.created_at ?? '',
    })),
  ].sort((a, b) => new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime());
}
