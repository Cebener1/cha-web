'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { QUESTION_TYPE_LABELS } from '@/lib/portal/utils';
import type { LearningQuestion, QuestionType } from '@/lib/portal/types';

interface BuilderQuestion extends LearningQuestion {
  _key: string;
}

const TYPES: QuestionType[] = ['multiple_choice', 'true_false', 'fill_gap', 'short_answer', 'calculation', 'essay'];

function makeKey() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `q-${Date.now()}-${Math.random()}`;
}

function blankQuestion(): BuilderQuestion {
  return {
    _key: makeKey(),
    id: makeKey(),
    type: 'multiple_choice',
    prompt: '',
    options: ['', '', '', ''],
    answer: '',
    marks: 1,
  };
}

export function QuestionsBuilder({
  name = 'questions',
  initial,
}: {
  name?: string;
  initial?: LearningQuestion[];
}) {
  const [questions, setQuestions] = useState<BuilderQuestion[]>(() =>
    (initial && initial.length > 0 ? initial : []).map((q) => ({
      ...q,
      _key: q.id || makeKey(),
      options: q.options && q.options.length > 0 ? q.options : q.type === 'true_false' ? ['True', 'False'] : q.type === 'multiple_choice' ? ['', '', '', ''] : [],
      marks: Number(q.marks) || 1,
    })),
  );

  function update(index: number, patch: Partial<BuilderQuestion>) {
    setQuestions((current) => current.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function changeType(index: number, type: QuestionType) {
    const options =
      type === 'multiple_choice'
        ? (questions[index].options?.filter((o) => o !== 'True' && o !== 'False') ?? []).length > 0
          ? questions[index].options ?? ['', '', '', '']
          : ['', '', '', '']
        : type === 'true_false'
          ? ['True', 'False']
          : [];
    update(index, { type, options, answer: type === 'true_false' ? 'True' : '' });
  }

  function updateOption(qIndex: number, oIndex: number, value: string) {
    const options = [...(questions[qIndex].options ?? [])];
    options[oIndex] = value;
    update(qIndex, { options });
  }

  function addOption(qIndex: number) {
    update(qIndex, { options: [...(questions[qIndex].options ?? []), ''] });
  }

  function removeOption(qIndex: number, oIndex: number) {
    const removed = questions[qIndex].options?.[oIndex];
    const options = (questions[qIndex].options ?? []).filter((_, i) => i !== oIndex);
    const answer = questions[qIndex].answer === removed ? '' : questions[qIndex].answer;
    update(qIndex, { options, answer });
  }

  function cleanQuestions() {
    return questions
      .filter((q) => q.prompt.trim())
      .map(({ _key, ...q }) => ({
        ...q,
        id: q.id || _key,
        prompt: q.prompt.trim(),
        marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
        options: q.type === 'multiple_choice' ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : q.type === 'true_false' ? ['True', 'False'] : undefined,
        answer: q.type === 'essay' ? '' : String(q.answer ?? '').trim(),
      }));
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(cleanQuestions())} />
      {questions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs text-slate-500">
          No questions yet. Add questions for an online quiz or assignment. You can also leave this empty for a written task.
        </p>
      ) : null}

      {questions.map((q, index) => (
        <div key={q._key} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-brand-blue px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Question {index + 1}
            </span>
            <div className="flex items-center gap-2">
              <select
                aria-label="Question type"
                value={q.type}
                onChange={(e) => changeType(index, e.target.value as QuestionType)}
                className="admin-input !w-auto !py-1.5 text-xs"
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {QUESTION_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              <input
                inputMode="numeric"
                aria-label="Marks"
                type="number"
                min={1}
                max={100}
                value={q.marks}
                onChange={(e) => update(index, { marks: Number(e.target.value) })}
                className="admin-input !w-20 !py-1.5 text-xs"
                title="Marks"
              />
              <button
                type="button"
                onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-500 hover:bg-red-50"
                aria-label="Remove question"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <label className="admin-label">Question</label>
          <textarea
            value={q.prompt}
            onChange={(e) => update(index, { prompt: e.target.value })}
            rows={2}
            className="admin-input"
            placeholder="Type the question here…"
          />

          {q.type === 'multiple_choice' ? (
            <div className="mt-3">
              <label className="admin-label">Options (tick the correct answer)</label>
              <div className="space-y-2">
                {(q.options ?? []).map((option, oIndex) => (
                  <div key={oIndex} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q._key}`}
                      checked={String(q.answer) === option && option.trim() !== ''}
                      onChange={() => update(index, { answer: option })}
                      className="h-4 w-4 accent-brand-blue"
                      aria-label={`Mark option ${oIndex + 1} correct`}
                    />
                    <input
                      inputMode="text"
                      value={option}
                      onChange={(e) => {
                        const old = q.options?.[oIndex] ?? '';
                        const options = [...(q.options ?? [])];
                        options[oIndex] = e.target.value;
                        update(index, {
                          options,
                          answer: String(q.answer) === old ? e.target.value : q.answer,
                        });
                      }}
                      className="admin-input !py-1.5"
                      placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                    />
                    {(q.options ?? []).length > 2 ? (
                      <button
                        type="button"
                        onClick={() => removeOption(index, oIndex)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500"
                        aria-label="Remove option"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {(q.options ?? []).length < 8 ? (
                <button
                  type="button"
                  onClick={() => addOption(index)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add option
                </button>
              ) : null}
            </div>
          ) : null}

          {q.type === 'true_false' ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div>
                <label className="admin-label">Correct answer</label>
                <select value={q.answer ?? 'True'} onChange={(e) => update(index, { answer: e.target.value })} className="admin-input">
                  <option value="True">True</option>
                  <option value="False">False</option>
                </select>
              </div>
            </div>
          ) : null}

          {q.type !== 'multiple_choice' && q.type !== 'true_false' && q.type !== 'essay' ? (
            <div className="mt-3">
              <label className="admin-label">Correct answer (auto-marking)</label>
              <input
                inputMode="text"
                value={q.answer ?? ''}
                onChange={(e) => update(index, { answer: e.target.value })}
                className="admin-input"
                placeholder={q.type === 'calculation' ? 'e.g. 42' : 'Expected answer'}
              />
              <p className="mt-1 text-[11px] text-slate-500">Answers are compared without case or extra spaces. Numbers accept commas and currency symbols.</p>
            </div>
          ) : null}

          {q.type === 'essay' ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              Essays are saved for manual marking. A provisional total is shown until a teacher grades the submission.
            </p>
          ) : null}
        </div>
      ))}

      <button
        type="button"
        onClick={() => setQuestions((current) => [...current, blankQuestion()])}
        className="inline-flex items-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blueSoft/50 px-4 py-2.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blueSoft"
      >
        <Plus className="h-4 w-4" /> Add question
      </button>
    </div>
  );
}
