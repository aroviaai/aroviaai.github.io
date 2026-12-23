import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';
import { ScreenHeader } from '../components/ui/Primitives';

interface DeckStep {
  kind: 'hook' | 'idea' | 'takeaway' | 'quiz';
  badge: string;
  text?: string;
  bullets?: string[];
}

export const LessonScreen: React.FC<{ lessonId: string }> = ({ lessonId }) => {
  const { state, completeLesson, goBack, navigate, openGlossaryTooltip } = useArovia();
  const lessonIndex = Math.max(0, LESSONS.findIndex((l) => l.id === lessonId));
  const lesson = LESSONS[lessonIndex] ?? LESSONS[0];
  const nextLesson = LESSONS[lessonIndex + 1] ?? null;

  const progress = state.lessonProgress[lesson.id];
  const [stepIdx, setStepIdx] = useState(0);
  const [readAll, setReadAll] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(progress?.quizAnswered ?? null);
  const [submitted, setSubmitted] = useState<boolean>(Boolean(progress?.completed));

  // Build bite-sized swipe/tap steps instead of a wall of text
  const steps: DeckStep[] = useMemo(() => {
    const out: DeckStep[] = [
      { kind: 'hook', badge: `${lesson.category} · ${lesson.durationLabel}`, text: lesson.summary },
    ];
    lesson.bodyParagraphs.forEach((p, idx) => {
      out.push({ kind: 'idea', badge: `Idea ${idx + 1}`, text: p });
    });
    if (lesson.keyTakeaways.length > 0) {
      out.push({ kind: 'takeaway', badge: 'Remember', bullets: lesson.keyTakeaways });
    }
    out.push({ kind: 'quiz', badge: 'Quick Check' });
    return out;
  }, [lesson]);

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];
  const isCorrect = selectedOpt === lesson.quiz.correctIndex;

  const handleCheck = () => {
    if (selectedOpt === null) return;
    setSubmitted(true);
    completeLesson(lesson.id, selectedOpt, selectedOpt === lesson.quiz.correctIndex);
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title={`${lesson.code} · Cards`}
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => setReadAll((v) => !v)}
            className="text-[11.5px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer"
            style={{
              background: readAll ? 'var(--brand-deep)' : 'var(--surface-solid)',
              borderColor: readAll ? 'var(--brand-deep)' : 'var(--border)',
              color: readAll ? '#FAF7F2' : 'var(--text-primary)',
            }}
          >
            {readAll ? 'Card mode' : 'All text'}
          </button>
        }
      />

      {!readAll ? (
        <>
          {/* Progress dots */}
          <div className="flex items-center gap-1.5 px-0.5">
            {steps.map((s, i) => (
              <button
                key={`${s.kind}-${i}`}
                type="button"
                aria-label={`Step ${i + 1}`}
                onClick={() => setStepIdx(i)}
                className="h-[6px] flex-1 rounded-full border-0 p-0 cursor-pointer transition-all"
                style={{
                  background: i <= stepIdx ? 'var(--brand-sage)' : 'var(--track)',
                  opacity: i === stepIdx ? 1 : i < stepIdx ? 0.6 : 0.7,
                }}
              />
            ))}
          </div>

          <div className="flex items-center justify-between px-0.5 text-[11.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            <span>{currentStep.badge}</span>
            <span className="tabular-nums">
              {stepIdx + 1} / {steps.length}
            </span>
          </div>

          {/* Interactive Step Card */}
          {currentStep.kind === 'hook' && (
            <div
              className="rounded-[22px] p-6 min-h-[240px] flex flex-col justify-between gap-4"
              style={{
                background: 'linear-gradient(125deg, #8F734B 0%, #416E5E 55%, #1F4B43 100%)',
                color: '#FAF7F2',
                boxShadow: '0 10px 26px rgba(31, 75, 67, 0.2)',
              }}
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.09em] opacity-90 flex items-center gap-1.5">
                <Sparkles size={13} /> {lesson.code} · Quick Deck
              </span>
              <div className="flex flex-col gap-2">
                <h2 className="text-[25px] font-bold leading-tight m-0 tracking-[-0.02em]">{lesson.title}</h2>
                <p className="text-[15px] leading-relaxed m-0 opacity-95">{currentStep.text}</p>
              </div>
              <div className="text-[11.5px] opacity-80">{lesson.status}</div>
            </div>
          )}

          {currentStep.kind === 'idea' && (
            <div className="card-surface rounded-[22px] p-6 min-h-[240px] flex flex-col justify-between gap-3">
              <span
                className="self-start px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
              >
                {currentStep.badge}
              </span>
              <p className="text-[17.5px] leading-[1.55] font-medium m-0" style={{ color: 'var(--text-primary)' }}>
                {currentStep.text}
              </p>
              <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {lesson.title}
              </div>
            </div>
          )}

          {currentStep.kind === 'takeaway' && (
            <div className="card-accent rounded-[22px] p-5 min-h-[240px] flex flex-col justify-between gap-3">
              <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                Key takeaways
              </span>
              <div className="flex flex-col gap-2">
                {currentStep.bullets?.map((b) => (
                  <div
                    key={b}
                    className="card-surface px-3.5 py-2.5 rounded-[14px] text-[13.5px] font-medium leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {b}
                  </div>
                ))}
              </div>
              {lesson.relatedTerms.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {lesson.relatedTerms.map((termId) => {
                    const g = GLOSSARY_TERMS.find((t) => t.id === termId);
                    if (!g) return null;
                    return (
                      <button
                        key={termId}
                        type="button"
                        onClick={() => openGlossaryTooltip(termId)}
                        className="card-inset px-2.5 py-1 rounded-full text-[11.5px] font-semibold border-0 cursor-pointer"
                        style={{ color: 'var(--brand-sand)' }}
                      >
                        {g.term}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {currentStep.kind === 'quiz' && (
            <div className="card-surface rounded-[22px] p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                  Quick check
                </span>
                {submitted && (
                  <span className="flex items-center gap-1 text-[12px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
                    <CheckCircle2 size={14} /> Done
                  </span>
                )}
              </div>
              <div className="text-[16px] font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                {lesson.quiz.question}
              </div>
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
                      className="p-3.5 rounded-[14px] text-left text-[13.5px] leading-snug border cursor-pointer"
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
                        borderWidth: correctMark || wrongMark || active ? 1.5 : 1,
                        fontWeight: correctMark || wrongMark ? 600 : 400,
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
                <div className="flex flex-col gap-2.5">
                  <div className="card-inset p-3 text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: isCorrect ? 'var(--brand-sage)' : 'var(--brand-sand)' }}>
                      {isCorrect ? 'Spot on! ' : 'Good try — '}
                    </strong>
                    {lesson.quiz.explanation}
                  </div>
                  {nextLesson && (
                    <button
                      type="button"
                      className="btn-primary-sage w-full"
                      onClick={() => {
                        setStepIdx(0);
                        setSelectedOpt(null);
                        setSubmitted(false);
                        navigate({ name: 'lesson', lessonId: nextLesson.id });
                      }}
                    >
                      Next: {nextLesson.code} · {nextLesson.title}
                      <ArrowRight size={15} />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step Navigation Controls */}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="btn-outline-sage flex-1 disabled:opacity-40"
            >
              <ArrowLeft size={15} /> Back
            </button>
            {stepIdx < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                className="btn-primary-sage flex-1"
              >
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ name: 'flashcards', initialTab: 'study' })}
                className="btn-outline-sage flex-1"
              >
                More cards
              </button>
            )}
          </div>
        </>
      ) : (
        /* Optional Full-text reading view */
        <div className="flex flex-col gap-3">
          <h2 className="text-[22px] font-bold m-0 leading-tight">{lesson.title}</h2>
          <div className="card-surface p-4 flex flex-col gap-3">
            {lesson.bodyParagraphs.map((p, i) => (
              <p key={i} className="text-[14px] leading-[1.6] m-0" style={{ color: 'var(--text-secondary)' }}>
                {p}
              </p>
            ))}
          </div>
          <div className="card-accent p-4 flex flex-col gap-1.5">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              Key takeaways
            </span>
            <ul className="m-0 pl-4 flex flex-col gap-1.5 text-[13.5px]" style={{ color: 'var(--text-primary)' }}>
              {lesson.keyTakeaways.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
