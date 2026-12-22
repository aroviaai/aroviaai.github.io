import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  AroviaMark,
  DoshaRing,
  ScreenHeader,
  SegmentBars,
  TooltipTerm,
} from '../components/ui/Primitives';
import { TrendChart } from '../components/charts/TrendChart';
import { computeDoshaFactors, DOSHA_CHARACTERISTICS } from '../data/blueprint';
import { classifyDoshaSeverity, formatSeverityLabel } from '../lib/domain';
import type { DoshaKey, MetricId } from '../types/arovia';

const DOSHA_META: Record<DoshaKey, { name: string; color: string; colorEnd: string; aura: string; metric: MetricId; summaryFallback: string }> = {
  vata: {
    name: 'Vata',
    color: 'var(--dosha-vata)',
    colorEnd: 'var(--dosha-vata-bright)',
    aura: 'var(--aura-vata)',
    metric: 'vata_est',
    summaryFallback: 'Your Vata looks mildly elevated today, mainly from an uneven activity pattern. This is an interpretive estimate, not a measurement of Vata or a diagnosis.',
  },
  pitta: {
    name: 'Pitta',
    color: 'var(--dosha-pitta)',
    colorEnd: 'var(--dosha-pitta-bright)',
    aura: 'var(--aura-pitta)',
    metric: 'pitta_est',
    summaryFallback: 'Your Pitta estimate stays balanced inside your usual range. Arovia always weighs vented ambient air alongside wrist skin temperature.',
  },
  kapha: {
    name: 'Kapha',
    color: 'var(--dosha-kapha)',
    colorEnd: 'var(--dosha-kapha-bright)',
    aura: 'var(--aura-kapha)',
    metric: 'kapha_est',
    summaryFallback: 'Your Kapha estimate sits in a calm low-mild zone, reflecting regular movement and steady resting pulse trends.',
  },
};

const TONE_COLOR = {
  sage: 'var(--brand-sage)',
  sand: 'var(--brand-sand)',
  terracotta: 'var(--brand-terracotta)',
  muted: 'var(--text-disabled)',
};

export const DoshaDetailScreen: React.FC<{ dosha: DoshaKey }> = ({ dosha }) => {
  const { bundle, currentDay, state, goBack, navigate, openAsk } = useArovia();
  const meta = DOSHA_META[dosha];
  const value = dosha === 'vata' ? currentDay.vataPct : dosha === 'pitta' ? currentDay.pittaPct : currentDay.kaphaPct;
  const severity = value !== null ? classifyDoshaSeverity(value) : null;
  const severityIdx: 0 | 1 | 2 = severity === 'elevated' ? 2 : severity === 'mild' ? 1 : 0;
  const contributors = bundle.contributors[dosha];
  const traits = DOSHA_CHARACTERISTICS[dosha];
  const activeFactors = computeDoshaFactors(
    dosha,
    currentDay,
    state.foodLogs,
    state.morningCheckIn,
    state.eveningCheckIn
  );

  const isPittaHot = dosha === 'pitta' && state.scenario === 'warm_skin_cool_ambient';
  const summaryText = isPittaHot
    ? 'Your recent skin-temperature trend is above your personal baseline while the surrounding air stayed cool. This may be relevant to a Pitta-related wellness discussion, but temperature alone cannot establish Pitta aggravation.'
    : value === null
    ? 'Not enough clean data yet to calculate an interpretive estimate. Check strap fit, sync status, or baseline progress.'
    : meta.summaryFallback;

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title={currentDay.label}
        onBack={goBack}
        onInfo={() => navigate({ name: 'insight_detail', insightId: 'insight-primary' })}
      />

      {/* Hero Ring with ambient aura and dial tick marks */}
      <div className="flex flex-col items-center py-2 relative">
        <div
          aria-hidden="true"
          className="absolute w-52 h-52 rounded-full blur-3xl pointer-events-none"
          style={{ background: meta.aura, top: '50%', left: '50%', transform: 'translate(-50%, -52%)' }}
        />
        <DoshaRing
          id={`detail-${dosha}`}
          size={218}
          strokeWidth={4}
          value={value}
          color={meta.color}
          colorEnd={meta.colorEnd}
          showTicks
        >
          <div className="flex flex-col items-center gap-1.5">
            <AroviaMark size={34} tone={state.theme === 'dark' ? 'light' : 'dark'} />
            {value !== null ? (
              <div className="flex items-baseline tabular-nums leading-none">
                <span className="text-[54px] font-bold tracking-[-0.03em]">{value}</span>
                <span className="text-[22px] font-bold opacity-80">%</span>
              </div>
            ) : (
              <span className="text-[40px] font-bold leading-none" style={{ color: 'var(--text-muted)' }}>
                —
              </span>
            )}
            <div className="label-caps text-center leading-tight">
              {meta.name} imbalance
              <br />
              Estimate
            </div>
            <div className="pt-0.5">
              <SegmentBars
                activeCount={1}
                singlePosition={value !== null ? severityIdx : undefined}
                color={meta.color}
                width={20}
              />
            </div>
          </div>
        </DoshaRing>
        <div className="text-muted-arovia mt-2">
          {value !== null && severity ? `${formatSeverityLabel(severity)} · ` : ''}
          <TooltipTerm termId={dosha}>What is {meta.name}?</TooltipTerm>
        </div>
        <div className="text-[11px] mt-1 text-center px-4 leading-snug" style={{ color: 'var(--text-muted)' }}>
          {traits.elements} · {traits.qualities}
        </div>
      </div>

      {/* Live Daily Aggravating Factors (Measured vs Reported vs Environment) */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Daily aggravating factors
          </span>
          <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            {activeFactors.length} observed
          </span>
        </div>
        {activeFactors.length > 0 ? (
          <div className="flex flex-col gap-2">
            {activeFactors.map((f) => (
              <div key={f.id} className="card-inset px-3 py-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold">{f.label}</div>
                  <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>{f.detail}</div>
                </div>
                <span
                  className="text-[10.5px] font-bold px-2 py-0.5 rounded-full capitalize shrink-0"
                  style={{
                    background:
                      f.source === 'wearable'
                        ? 'var(--brand-green-bg)'
                        : f.source === 'environment'
                        ? 'var(--brand-amber-bg)'
                        : 'var(--surface-solid)',
                    color:
                      f.source === 'wearable'
                        ? 'var(--brand-sage)'
                        : f.source === 'environment'
                        ? 'var(--brand-sand)'
                        : 'var(--text-primary)',
                  }}
                >
                  {f.source}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-muted-arovia">
            No standout aggravating factors flagged from today’s logs or readings.
          </div>
        )}
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Traditional Ayurvedic associations — not experimentally proven causal proof.
        </div>
      </div>

      {/* Contributors List */}
      <div className="card-surface px-4 py-1">
        {contributors.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              item.linkedMetric
                ? navigate({ name: 'trends', metric: item.linkedMetric })
                : navigate({ name: 'weekly_checkin' })
            }
            className="w-full flex items-center gap-2.5 py-3.5 bg-transparent border-0 cursor-pointer text-left"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex-1 min-w-0">
              <div className="label-caps truncate" style={{ color: 'var(--text-primary)' }}>
                {item.label}
              </div>
              <div className="text-muted-arovia truncate">{item.subtitle}</div>
            </div>
            <SegmentBars activeCount={item.bars} color={TONE_COLOR[item.tone]} width={18} />
            <div
              className="w-[78px] text-right text-[16px] font-bold tabular-nums shrink-0 flex items-center justify-end gap-1"
              style={{ color: 'var(--text-primary)' }}
            >
              <span>{item.valueLabel}</span>
              <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
            </div>
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="card-inset flex items-center justify-around py-3 px-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-1 rounded-sm" style={{ background: 'var(--brand-sage)' }} />
          Balanced
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-1 rounded-sm" style={{ background: 'var(--brand-sand)' }} />
          Mild
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-1 rounded-sm" style={{ background: 'var(--brand-terracotta)' }} />
          Elevated
        </span>
      </div>

      {/* Summary & Ask Card */}
      <div className="card-accent p-4 flex flex-col gap-2.5">
        <p className="text-[14px] leading-[1.55] m-0" style={{ color: 'var(--text-primary)' }}>
          {summaryText}
        </p>
        <div className="text-muted-arovia">
          Signal confidence: {state.device.usablePpgPercent >= 80 ? 'good' : 'low'} · {state.device.usablePpgPercent}% of pulse data usable
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            className="btn-outline-sage"
            onClick={() =>
              openAsk({
                label: `${meta.name} imbalance, ${currentDay.label}`,
                screenName: 'dosha_detail',
                dosha,
              })
            }
          >
            Ask about this
          </button>
          <button
            type="button"
            className="btn-outline-sage"
            style={{ borderColor: 'var(--border)' }}
            onClick={() => navigate({ name: 'insight_detail', insightId: 'insight-primary' })}
          >
            Why am I seeing this?
          </button>
        </div>
      </div>

      {/* Weekly Trend Preview */}
      <div className="flex flex-col gap-2 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps">Weekly trend</span>
          <button
            type="button"
            className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer"
            style={{ color: 'var(--brand-sage)' }}
            onClick={() => navigate({ name: 'trends', metric: meta.metric })}
          >
            Open Trend View
          </button>
        </div>
        <TrendChart series={bundle.series[meta.metric]} range="W" height={152} />
      </div>

      {/* Separate Reminder: Prakriti stays separate */}
      <div className="card-surface p-3.5 flex items-center justify-between gap-2">
        <div className="text-muted-arovia">
          Baseline constitution (<strong style={{ color: 'var(--brand-sand)' }}>Prakriti: {state.prakriti.typeLabel}</strong>) is separate and comes only from your questionnaire.
        </div>
        <button
          type="button"
          className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer whitespace-nowrap"
          style={{ color: 'var(--brand-sage)' }}
          onClick={() => navigate({ name: 'prakriti_result' })}
        >
          View
        </button>
      </div>
    </div>
  );
};