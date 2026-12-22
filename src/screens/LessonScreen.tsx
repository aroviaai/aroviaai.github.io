import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';
import { ScreenHeader } from '../components/ui/Primitives';

export const LessonScreen: React.FC<{ lessonId: string }> = ({ lessonId }) => {
  const { state, completeLesson, goBack, openGlossaryTooltip } = useArovia();
  const lesson = LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0];
  const progress = state.lessonProgress[lesson.id];
  const [selectedOpt, setSelectedOpt] = useState<number | null>(progress?.quizAnswered ?? null);
  const [submitted, setSubmitted] = useState<boolean>(Boolean(progress?.completed));

  const isCorrect = selectedOpt === lesson.quiz.correctIndex;

  const handleCheck = () => {
    if (selectedOpt === null) return;
    setSubmitted(true);
    completeLesson(lesson.id, selectedOpt, selectedOpt === lesson.quiz.correctIndex);
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title={lesson.code} onBack={goBack} />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="px-2.5 py-1 rounded-full text-[12px] font-semibold"
            style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
          >
            {lesson.category} · {lesson.durationLabel}
          </span>
          <span
            className="px-2.5 py-1 rounded-full text-[12px] font-medium"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            {lesson.status}
          </span>
        </div>
        <h2 className="text-[24px] font-bold m-0 leading-tight">{lesson.title}</h2>
        <div className="text-muted-arovia">Shown on: {lesson.triggerLabel}</div>
      </div>

      <div className="card-surface p-4 flex flex-col gap-3">
        {lesson.bodyParagraphs.map((p, i) => (
          <p key={i} className="text-[14.5px] leading-[1.6] m-0" style={{ color: 'var(--text-secondary)' }}>
            {p}
          </p>
        ))}
      </div>

      <div className="card-accent p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          Key takeaways
        </span>
        <ul className="m-0 pl-4 flex flex-col gap-1.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-primary)' }}>
          {lesson.keyTakeaways.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>

      {/* Related terms */}
      {lesson.relatedTerms.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {lesson.relatedTerms.map((termId) => {
            const g = GLOSSARY_TERMS.find((t) => t.id === termId);
            if (!g) return null;
            return (
              <button
                key={termId}
                type="button"
                onClick={() => openGlossaryTooltip(termId)}
                className="card-inset px-3 py-1.5 rounded-full text-[12px] font-semibold border-0 cursor-pointer"
                style={{ color: 'var(--brand-sand)' }}
              >
                {g.term}
              </button>
            );
          })}
        </div>
      )}

      {/* One-question micro-check */}
      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Quick check
          </span>
          {submitted && (
            <span className="flex items-center gap-1 text-[12px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
              <CheckCircle2 size={14} /> Completed
            </span>
          )}
        </div>
        <div className="text-[14.5px] font-semibold leading-snug">{lesson.quiz.question}</div>
        <div className="flex flex-col gap-2">
          {lesson.quiz.options.map((opt, idx) => {
            const active = selectedOpt === idx;
            const correctMark = submitted && idx === lesson.quiz.correctIndex;
            const wrongMark = submitted && active && idx !== lesson.quiz.correctIndex;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSelectedOpt(idx);
                  if (submitted) setSubmitted(false);
                }}
                className="p-3.5 rounded-xl text-left text-[13.5px] leading-snug border cursor-pointer"
                style={{
                  background: correctMark
                    ? 'var(--brand-green-bg)'
                    : wrongMark
                    ? 'var(--brand-pitta-bg)'
                    : active
                    ? 'var(--surface-inset)'
                    : 'transparent',
                  borderColor: correctMark
                    ? 'var(--brand-sage)'
                    : wrongMark
                    ? 'var(--brand-terracotta)'
                    : active
                    ? 'var(--brand-sage)'
                    : 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {!submitted ? (
          <button
            type="button"
            disabled={selectedOpt === null}
            onClick={handleCheck}
            className="btn-primary-sage w-full"
          >
            Check answer
          </button>
        ) : (
          <div className="card-inset p-3 text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: isCorrect ? 'var(--brand-sage)' : 'var(--brand-sand)' }}>
              {isCorrect ? 'Spot on. ' : 'Good try. '}
            </strong>
            {lesson.quiz.explanation}
          </div>
        )}
      </div>
    </div>
  );
};
