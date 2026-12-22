import React from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { ConfidenceBadge, PrakritiBar, ScreenHeader, TooltipTerm } from '../components/ui/Primitives';
import type { DoshaKey } from '../types/arovia';

export const VikritiResultScreen: React.FC = () => {
  const { state, goBack, navigate, openAsk } = useArovia();
  const v = state.vikriti;

  const rows: { key: DoshaKey; label: string; color: string }[] = [
    { key: 'vata', label: 'Vata', color: 'var(--dosha-vata)' },
    { key: 'pitta', label: 'Pitta', color: 'var(--dosha-pitta)' },
    { key: 'kapha', label: 'Kapha', color: 'var(--dosha-kapha)' },
  ];

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="This Week (Vikriti)" onBack={goBack} />

      <div className="card-accent p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Compared with your constitution
          </span>
          <ConfidenceBadge level={v.confidence} />
        </div>
        <h2 className="text-[20px] font-bold m-0">
          {v.status === 'still_learning' ? 'Still learning' : `Check-in · ${v.displayDate}`}
        </h2>
        <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {v.summary}
        </p>
        <div className="text-muted-arovia">{v.confidenceReason}</div>
      </div>

      {/* Directions — kept distinct from Prakriti proportions */}
      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="label-caps">Relative direction</span>
          <TooltipTerm termId="vikriti">About Vikriti</TooltipTerm>
        </div>
        {rows.map(({ key, label, color }) => {
          const dir = v.directions[key];
          const Icon = dir === 'rising' ? ArrowUpRight : dir === 'easing' ? ArrowDownRight : ArrowRight;
          return (
            <div key={key} className="card-inset p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full" style={{ background: color }} />
                <span className="text-[15px] font-bold">{label}</span>
              </div>
              <span className="flex items-center gap-1.5 text-[13px] font-semibold capitalize" style={{ color }}>
                <Icon size={16} />
                {v.status === 'still_learning' ? 'Still learning' : dir}
              </span>
            </div>
          );
        })}
      </div>

      {/* Evidence trail */}
      <div className="card-surface p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          What contributed
        </span>
        <div className="text-[13px] font-semibold">From your check-in</div>
        <ul className="m-0 pl-4 text-muted-arovia flex flex-col gap-1">
          {v.contributingAnswers.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <div className="text-[13px] font-semibold pt-1">Supporting band trends</div>
        <ul className="m-0 pl-4 text-muted-arovia flex flex-col gap-1">
          {v.contributingBandTrends.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </div>

      {/* Separate Prakriti Card */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
            Separate · Your constitution (Prakriti)
          </span>
          <span className="text-muted-arovia">{state.prakriti.takenLabel}</span>
        </div>
        <PrakritiBar vata={state.prakriti.vata} pitta={state.prakriti.pitta} kapha={state.prakriti.kapha} />
        <div className="text-muted-arovia">Never derived from live band sensors.</div>
      </div>

      <div className="text-muted-arovia text-center px-2">{v.limits}</div>

      <div className="flex gap-2">
        <button
          type="button"
          className="btn-primary-sage flex-1"
          onClick={() => openAsk({ label: 'Vikriti result', screenName: 'vikriti_result' })}
        >
          Ask about this result
        </button>
        <button
          type="button"
          className="btn-outline-sage"
          onClick={() => navigate({ name: 'weekly_checkin' })}
        >
          Retake
        </button>
      </div>
    </div>
  );
};
