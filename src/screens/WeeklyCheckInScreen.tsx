import React, { useState } from 'react';
import { useArovia } from '../context/AroviaContext';
import { VIKRITI_CHECKIN_QUESTIONS } from '../data/education';
import { ScreenHeader } from '../components/ui/Primitives';

export const WeeklyCheckInScreen: React.FC = () => {
  const { submitWeeklyCheckIn, goBack, navigate } = useArovia();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    try {
      const saved = sessionStorage.getItem('arovia_weekly_draft');
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [notes, setNotes] = useState('');

  const q = VIKRITI_CHECKIN_QUESTIONS[step];
  const isLast = step === VIKRITI_CHECKIN_QUESTIONS.length - 1;
  const pct = ((step + 1) / VIKRITI_CHECKIN_QUESTIONS.length) * 100;

  const choose = (optId: string) => {
    const updated = { ...answers, [q.id]: optId };
    setAnswers(updated);
    try {
      sessionStorage.setItem('arovia_weekly_draft', JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (!isLast) {
      window.setTimeout(() => setStep((s) => s + 1), 160);
    }
  };

  const handleFinish = () => {
    submitWeeklyCheckIn(answers, notes.trim() || undefined);
    try {
      sessionStorage.removeItem('arovia_weekly_draft');
    } catch {
      // ignore
    }
    navigate({ name: 'vikriti_result' });
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-16 h-full animate-fade-in">
      <ScreenHeader
        title={`Check-in · ${step + 1} of ${VIKRITI_CHECKIN_QUESTIONS.length}`}
        onBack={() => (step > 0 ? setStep((s) => s - 1) : goBack())}
      />

      {/* Progress bar — no score shown mid-way per Spec §4.5 */}
      <div className="w-full h-1.5 rounded-full overflow-hidden shrink-0" style={{ background: 'var(--track)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: 'var(--brand-sage)' }}
        />
      </div>

      <div className="flex-1 overflow-y-auto scroll-clean flex flex-col gap-3">
        <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
          {q.title} · Last 7 days
        </div>
        <h2 className="text-[22px] font-bold leading-snug m-0">{q.prompt}</h2>
        <div className="text-muted-arovia">No score is calculated mid-way. Skip any question you prefer.</div>

        <div className="flex flex-col gap-2.5 pt-1">
          {q.options.map((opt) => {
            const selected = answers[q.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => choose(opt.id)}
                className="card-surface p-4 text-left border cursor-pointer flex flex-col gap-0.5 transition active:scale-[0.99]"
                style={{
                  borderColor: selected ? 'var(--brand-sage)' : 'transparent',
                  background: selected ? 'var(--brand-green-bg)' : 'var(--surface)',
                }}
              >
                <span className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {opt.label}
                </span>
                <span className="text-muted-arovia">{opt.detail}</span>
              </button>
            );
          })}
        </div>

        {isLast && (
          <div className="flex flex-col gap-1.5 pt-2">
            <label htmlFor="ci-notes" className="label-caps">
              Anything else worth noting? (Optional)
            </label>
            <textarea
              id="ci-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Travel, deadline week, weather shift..."
              className="card-inset p-3 text-[14px] border outline-none resize-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-2 shrink-0">
        {!isLast ? (
          <button
            type="button"
            className="btn-outline-sage flex-1"
            style={{ borderColor: 'var(--border)' }}
            onClick={() => setStep((s) => s + 1)}
          >
            Skip question
          </button>
        ) : (
          <button type="button" className="btn-primary-sage flex-1" onClick={handleFinish}>
            Save &amp; see Vikriti summary
          </button>
        )}
      </div>
    </div>
  );
};
