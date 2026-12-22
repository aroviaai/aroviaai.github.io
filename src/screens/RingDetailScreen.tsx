import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { DoshaRing, ScreenHeader, SegmentBars } from '../components/ui/Primitives';
import { computeRoutineCompletion, formatDeltaT } from '../lib/domain';

export const RingDetailScreen: React.FC<{ ring: 'readiness' | 'movement' | 'routine' }> = ({ ring }) => {
  const { state, currentDay, goBack, navigate, openAsk } = useArovia();
  const routine = computeRoutineCompletion(state.rhythmLogs['2026-12-19']);

  const config = {
    readiness: {
      title: 'Vata',
      value: 70,
      color: 'var(--dosha-vata)',
      badge: 'Elevated · +4 vs yesterday',
      summary:
        'Illustrative Vata imbalance estimate combining pulse variability, activity rhythm, skin-vs-air ΔT, and self-reported stress cues. Not a medical diagnosis.',
      items: [
        { label: 'Resting pulse', sub: 'Usual 56 to 60 bpm', val: currentDay.restingHr ? `${currentDay.restingHr} bpm` : '—', bars: 1 as const, metric: 'resting_hr' as const },
        { label: 'HRV trend', sub: 'Usual 58 to 64 ms', val: currentDay.hrvTrend ? `${currentDay.hrvTrend} ms` : '—', bars: 1 as const, metric: 'hrv_trend' as const },
        { label: 'Skin vs air (ΔT)', sub: 'Usual 5.8 to 7.8°C', val: formatDeltaT(currentDay.deltaT, state.unitSystem), bars: 1 as const, metric: 'delta_t' as const },
      ],
    },
    movement: {
      title: 'Pitta',
      value: currentDay.pittaPct,
      color: 'var(--dosha-pitta)',
      badge: 'Heat & metabolic pattern estimate',
      summary: 'Tracks warmth (TMP119 − SHT45), ambient air, resting pulse, and digestive/heat check-in cues associated with Pitta balance.',
      items: [
        { label: 'Skin vs air (ΔT)', sub: 'TMP119 − SHT45', val: formatDeltaT(currentDay.deltaT, state.unitSystem), bars: 1 as const, metric: 'delta_t' as const },
        { label: 'Steps', sub: 'Goal: 8,000 steps', val: currentDay.steps !== null ? currentDay.steps.toLocaleString('en-IN') : '—', bars: 2 as const, metric: 'steps' as const },
        { label: 'Activity rhythm', sub: 'Timing regularity', val: currentDay.activityPattern, bars: currentDay.activityPattern === 'Steady' ? (1 as const) : (3 as const), metric: 'activity_rhythm' as const },
      ],
    },
    routine: {
      title: 'Kapha',
      value: currentDay.kaphaPct,
      color: 'var(--dosha-kapha)',
      badge: 'Steadiness & routine estimate',
      summary: 'Reflects movement consistency, ambient humidity, and Dinacharya anchors linked with Kapha steadiness.',
      items: [
        { label: 'Logged anchors', sub: 'Daytime & nighttime', val: `${routine.done} / ${routine.total}`, bars: routine.pct >= 75 ? (1 as const) : (2 as const), metric: undefined },
        { label: 'Consistency streak', sub: 'Calm rhythm counter', val: `${state.user.routineStreakDays} days`, bars: 1 as const, metric: undefined },
        { label: 'Weekly check-in', sub: 'Last completed', val: state.vikriti.displayDate, bars: 1 as const, metric: undefined },
      ],
    },
  }[ring];

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title={config.title} onBack={goBack} />

      <div className="flex flex-col items-center py-2">
        <DoshaRing size={196} strokeWidth={4} value={config.value} color={config.color}>
          <div className="flex flex-col items-center gap-1">
            {config.value !== null ? (
              <div className="flex items-baseline tabular-nums leading-none">
                <span className="text-[52px] font-bold">{config.value}</span>
                <span className="text-[22px] font-bold">%</span>
              </div>
            ) : (
              <span className="text-[36px] font-bold" style={{ color: 'var(--text-muted)' }}>—</span>
            )}
            <span className="label-caps">{config.title}</span>
          </div>
        </DoshaRing>
        <div className="text-muted-arovia mt-2">{config.badge}</div>
      </div>

      <div className="card-surface px-4 py-1">
        {config.items.map((item, idx) => (
          <button
            key={item.label}
            type="button"
            onClick={() =>
              item.metric
                ? navigate({ name: 'trends', metric: item.metric })
                : ring === 'routine'
                ? navigate({ name: 'rhythm_log' })
                : undefined
            }
            className="w-full flex items-center gap-3 py-3.5 bg-transparent border-0 text-left cursor-pointer"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex-1">
              <div className="label-caps">{item.label}</div>
              <div className="text-muted-arovia">{item.sub}</div>
            </div>
            <SegmentBars activeCount={item.bars} color={config.color} width={16} />
            <div className="text-[16px] font-bold tabular-nums flex items-center gap-1">
              {item.val}
              <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
            </div>
          </button>
        ))}
      </div>


      {ring === 'readiness' && (
        <div className="card-surface p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between"><span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Wellness Suggestion</span><span className="text-[12px] font-semibold" style={{ color: 'var(--brand-terracotta)' }}>Vata elevated</span></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="card-inset p-2.5"><div className="text-muted-arovia">Vata score</div><div className="text-[20px] font-bold">70 <span className="text-[12px]">(+4 vs yesterday)</span></div></div>
            <div className="card-inset p-2.5"><div className="text-muted-arovia">Afternoon stress</div><div className="text-[20px] font-bold">64%</div></div>
            <div className="card-inset p-2.5"><div className="text-muted-arovia">Digestion</div><div className="text-[20px] font-bold">68%</div></div>
            <div className="card-inset p-2.5"><div className="text-muted-arovia">Sleep goal</div><div className="text-[20px] font-bold">10:30 PM</div></div>
          </div>
          <p className="text-[13px] leading-relaxed m-0">The sample insight in this demo shows a higher Vata estimate alongside mild afternoon stress. Keep the recommendation connected to the signals below. A warm herbal tea is suggested as a gentle evening ritual. These are illustrative demo signals, not a diagnosis or a treatment recommendation.</p>
          <div className="rounded-xl p-3 flex flex-col gap-1" style={{ background: 'var(--brand-green-bg)' }}>
            <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--brand-sage)' }}>Primary recommendation</span>
            <span className="font-bold">TruSoul Ashwagandha · 60 Veg Capsules</span>
            <span className="text-[12px] text-muted-arovia">Shown first for the demo's elevated Vata / stress pattern.</span>
            <a href="https://www.trusoul.co.in/products/ashwagandha-capsule" target="_blank" rel="noreferrer" className="text-[13px] font-semibold underline" style={{ color: 'var(--brand-sage)' }}>View on TruSoul ↗</a>
          </div>
          <div className="flex flex-col gap-2">
            <span className="label-caps">Optional add-ons</span>
            <div className="flex flex-col gap-2 text-[13px]">
              <div><strong>TruSoul Sleep Shots</strong><div><a href="https://www.trusoul.co.in/pages/sitemap" target="_blank" rel="noreferrer" className="underline" style={{ color: 'var(--brand-sage)' }}>View product information ↗</a></div></div>
              <div><strong>TruSoul Sleep &amp; Relax Green Tea</strong><div><a href="https://www.trusoul.co.in/products/trusoul-by-baidyanath-natural-herbal-sleep-and-relax-green-tea-25-bags" target="_blank" rel="noreferrer" className="underline" style={{ color: 'var(--brand-sage)' }}>View on TruSoul ↗</a></div></div>
              <div><strong>Baidyanath Digest Guard</strong><div><a href="https://www.baidyanath.com/products/goodcare-digest-guard-digestive-juice" target="_blank" rel="noreferrer" className="underline" style={{ color: 'var(--brand-sage)' }}>View on Baidyanath ↗</a></div></div>
              <div><strong>TruSoul Gut Health Green Tea</strong><div><a href="https://www.trusoul.co.in/products/trusoul-natural-herbal-gut-health-green-tea-25-bags" target="_blank" rel="noreferrer" className="underline" style={{ color: 'var(--brand-sage)' }}>View on TruSoul ↗</a></div></div>
            </div>
          </div>
        </div>
      )}

      <div className="card-accent p-4 flex flex-col gap-2.5">
        <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-primary)' }}>
          {config.summary}
        </p>
        <button
          type="button"
          className="btn-outline-sage self-start"
          onClick={() => openAsk({ label: `${config.title}, ${currentDay.label}`, screenName: 'ring_detail' })}
        >
          Ask about {config.title.toLowerCase()}
        </button>
      </div>
    </div>
  );
};
