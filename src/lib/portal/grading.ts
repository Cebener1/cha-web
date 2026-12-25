import type { LearningQuestion } from './types';

export interface GradeResult {
  score: number;
  total: number;
}

function normalise(value: unknown) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function numeric(value: unknown) {
  const cleaned = String(value ?? '').replace(/[\s,₦#]/g, '').replace(/^ngn/i, '');
  if (cleaned === '') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Grades one question. Objective types are marked against the answer key;
 * essays are left for a teacher unless an explicit key is supplied.
 */
export function gradeQuestion(question: LearningQuestion, answer: unknown): { earned: number; gradable: boolean } {
  const marks = Number.isFinite(Number(question.marks)) ? Number(question.marks) : 0;
  const key = question.answer;
  if (key === undefined || key === null || String(key).trim() === '') {
    return { earned: 0, gradable: false };
  }
  if (answer === undefined || answer === null || String(answer).trim() === '') {
    return { earned: 0, gradable: true };
  }

  if (question.type === 'calculation' || question.type === 'fill_gap') {
    const a = numeric(answer);
    const b = numeric(key);
    if (a !== null && b !== null) {
      return { earned: Math.abs(a - b) < 0.0001 ? marks : 0, gradable: true };
    }
  }

  const correct = normalise(answer) === normalise(key);
  return { earned: correct ? marks : 0, gradable: true };
}

export function autoGrade(questions: LearningQuestion[], answers: Record<string, unknown>): GradeResult {
  let score = 0;
  let total = 0;
  for (const q of questions) {
    const marks = Number.isFinite(Number(q.marks)) ? Number(q.marks) : 0;
    total += marks;
    score += gradeQuestion(q, answers[q.id]).earned;
  }
  return { score: Math.round(score * 100) / 100, total: Math.round(total * 100) / 100 };
}

/** Removes answer keys and teacher-only fields before sending questions to a learner. */
export function sanitiseQuestionsForStudent(questions: LearningQuestion[]) {
  return questions.map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    options: q.options,
    marks: q.marks,
  }));
}

export function parseQuestions(raw: unknown): LearningQuestion[] {
  if (!Array.isArray(raw)) return [];
  const allowedTypes = new Set(['multiple_choice', 'true_false', 'fill_gap', 'short_answer', 'calculation', 'essay']);
  const parsed: LearningQuestion[] = [];
  for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      const prompt = String(record.prompt ?? '').trim();
      if (!prompt) continue;
      const type = String(record.type ?? 'short_answer');
      const id = String(record.id ?? '').trim() || crypto.randomUUID();
      const marks = Math.max(0, Number(record.marks ?? 1)) || 1;
      const options = Array.isArray(record.options)
        ? record.options.map((o) => String(o ?? '').trim()).filter(Boolean).slice(0, 8)
        : [];
      const answer = record.answer === undefined || record.answer === null ? '' : String(record.answer);
      parsed.push({
        id,
        type: (allowedTypes.has(type) ? type : 'short_answer') as LearningQuestion['type'],
        prompt,
        options: type === 'multiple_choice' ? options : type === 'true_false' ? ['True', 'False'] : undefined,
        answer,
        marks,
      });
  }
  return parsed.slice(0, 100);
}
