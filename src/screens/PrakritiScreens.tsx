import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { PRAKRITI_QUESTIONS } from '../data/education';
import { PrakritiBar, ScreenHeader, TooltipTerm } from '../components/ui/Primitives';

export const PrakritiQuizScreen: React.FC<{ isRetake?: boolean }> = ({ isRetake = false }) => {
  const { submitPrakriti, goBack, navigate } = useArovia();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    try {
      const saved = sessionStorage.getItem('arovia_prakriti_draft');
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const q = PRAKRITI_QUESTIONS[step];
  const isLast = step === PRAKRITI_QUESTIONS.length - 1;
  const pct = ((step + 1) / PRAKRITI_QUESTIONS.length) * 100;

  const choose = (optId: string) => {
    const updated = { ...answers, [q.id]: optId };
    setAnswers(updated);
    try {
      sessionStorage.setItem('arovia_prakriti_draft', JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (!isLast) {
      window.setTimeout(() => setStep((s) => s + 1), 150);
    }
  };

  const handleSubmit = () => {
    submitPrakriti(answers, isRetake);
    try {
      sessionStorage.removeItem('arovia_prakriti_draft');
    } catch {
      // ignore
    }
    navigate({ name: 'prakriti_result' });
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-16 h-full animate-fade-in">
      <ScreenHeader
        title={`Prakriti · ${step + 1}/${PRAKRITI_QUESTIONS.length}`}
        onBack={() => (step > 0 ? setStep((s) => s - 1) : goBack())}
      />
      <div className="w-full h-1.5 rounded-full overflow-hidden shrink-0" style={{ background: 'var(--track)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: 'var(--brand-sand)' }}
        />
      </div>

      <div className="flex-1 overflow-y-auto scroll-clean flex flex-col gap-3">
        <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
          {q.domain} · Constitution questionnaire
        </div>
        <h2 className="text-[21px] font-bold leading-snug m-0">{q.prompt}</h2>
        <div className="text-muted-arovia">
          Answer based on your natural long-term tendency, not just this week.
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {q.options.map((opt) => {
            const active = answers[q.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => choose(opt.id)}
                className="card-surface p-4 text-left border cursor-pointer flex flex-col gap-0.5"
                style={{
                  borderColor: active ? 'var(--brand-sand)' : 'transparent',
                  background: active ? 'var(--brand-amber-bg)' : 'var(--surface)',
                }}
              >
                <span className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {opt.label}
                </span>
                <span className="text-muted-arovia">{opt.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {isLast && (
        <button
          type="button"
          disabled={!answers[q.id]}
          onClick={handleSubmit}
          className="btn-primary-sage w-full shrink-0"
        >
          See Prakriti result
        </button>
      )}
    </div>
  );
};

export const PrakritiResultScreen: React.FC = () => {
  const { state, goBack, navigate, openAsk } = useArovia();
  const p = state.prakriti;
  const [showMethod, setShowMethod] = useState(false);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Your Constitution" onBack={goBack} />

      <div className="card-accent p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
            <TooltipTerm termId="prakriti">Prakriti</TooltipTerm> · Questionnaire
          </span>
          <span className="text-muted-arovia">{p.takenLabel} · {p.questionnaireVersion}</span>
        </div>

        <h2 className="text-[28px] font-bold m-0 tracking-[-0.02em]">{p.typeLabel}</h2>
        <PrakritiBar vata={p.vata} pitta={p.pitta} kapha={p.kapha} height={16} />

        <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {p.summary}
        </p>
        <div className="text-muted-arovia">
          Based solely on questionnaire responses · never uses live band sensors · not a medical diagnosis.
        </div>
      </div>

      {p.conflictNote && (
        <div
          className="card-surface p-4 flex items-start gap-3 border"
          style={{ borderColor: 'var(--brand-sand)' }}
        >
          <AlertCircle size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--brand-sand)' }} />
          <div>
            <div className="label-caps mb-1" style={{ color: 'var(--brand-sand)' }}>
              Retake shift flagged
            </div>
            <p className="text-[13px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {p.conflictNote}
            </p>
          </div>
        </div>
      )}

      <div className="card-surface p-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          className="label-caps bg-transparent border-0 p-0 text-left cursor-pointer flex items-center justify-between"
          style={{ color: 'var(--brand-sage)' }}
        >
          <span>How we worked this out</span>
          <span>{showMethod ? 'Hide' : 'Show'}</span>
        </button>
        {showMethod && (
          <div className="text-muted-arovia leading-relaxed pt-1 flex flex-col gap-1.5">
            <span>• 12 themed questions spanning body frame, skin &amp; hair, digestion, sleep, energy, and climate response.</span>
            <span>• Working assumption pending practitioner review: body frame &amp; skin carry highest weights (1.5×).</span>
            <span>• Single-dosha label applies at 60% or above; dual-dosha below 60%; Tridoshic if all three fall within 10 points.</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-primary-sage flex-1"
          onClick={() => navigate({ name: 'prakriti_quiz', isRetake: true })}
        >
          Retake assessment
        </button>
        <button
          type="button"
          className="btn-outline-sage"
          onClick={() => navigate({ name: 'balance_history' })}
        >
          History
        </button>
        <button
          type="button"
          className="btn-outline-sage"
          onClick={() => openAsk({ label: 'My Prakriti result', screenName: 'prakriti_result' })}
        >
          Ask
        </button>
      </div>

      <button
        type="button"
        onClick={() => navigate({ name: 'lesson', lessonId: 'E02' })}
        className="card-surface p-4 text-left border-0 cursor-pointer flex flex-col gap-0.5"
      >
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Lesson E02</span>
        <span className="text-[14px] font-semibold">Prakriti versus Vikriti</span>
        <span className="text-muted-arovia">Why your baseline constitution stays separate from this week.</span>
      </button>
    </div>
  );
};
