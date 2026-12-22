import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { LESSONS } from '../data/education';
import { TrendChart } from '../components/charts/TrendChart';
import { ScreenHeader } from '../components/ui/Primitives';
import type { MetricId, MetricSample, TimeRange } from '../types/arovia';

function buildSparkSegments(samples: MetricSample[], w = 132, h = 28): string[] {
  const vals = samples.filter((s) => s.value !== null).map((s) => s.value as number);
  if (vals.length === 0) return [];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const segs: string[] = [];
  let cur: string[] = [];
  samples.forEach((s, i) => {
    if (s.value === null) {
      if (cur.length) {
        segs.push(cur.join(' '));
        cur = [];
      }
      return;
    }
    const x = samples.length <= 1 ? w / 2 : (i / (samples.length - 1)) * (w - 6) + 3;
    const y = h - 4 - ((s.value - min) / span) * (h - 8);
    cur.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  });
  if (cur.length) segs.push(cur.join(' '));
  return segs;
}

const METRIC_ORDER: MetricId[] = [
  'delta_t',
  'skin_temp',
  'ambient_temp',
  'ambient_humidity',
  'ambient_light',
  'resting_hr',
  'hrv_trend',
  'steps',
  'activity_rhythm',
  'strap_contact',
  'vata_est',
  'pitta_est',
  'kapha_est',
];

const RANGE_LABELS: Record<TimeRange, string[]> = {
  W: ['29 Nov to 5 Dec', '6 to 12 Dec', '13 to 19 Dec'],
  M: ['Oct 2026', 'Nov 2026', '20 Nov to 19 Dec'],
  '6M': ['Jan to Jun', 'Apr to Sep', 'Jul to Dec 2026'],
};

export const TrendsScreen: React.FC<{ initialMetric?: MetricId; initialRange?: TimeRange }> = ({
  initialMetric = 'delta_t',
  initialRange = 'W',
}) => {
  const { bundle, state, logHydration, navigate, openAsk } = useArovia();
  const [selectedMetric, setSelectedMetric] = useState<MetricId>(initialMetric);
  const [range, setRange] = useState<TimeRange>(initialRange);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [periodIdx, setPeriodIdx] = useState(2);

  const series = bundle.series[selectedMetric];
  const samples = series[range];

  const isTempMetric = series.unit === '°C';
  const displayUnit = isTempMetric && state.unitSystem === 'imperial' ? '°F' : series.unit;
  const convertTemp = (v: number, isDelta = false) =>
    state.unitSystem === 'imperial'
      ? Number((isDelta ? v * 1.8 : (v * 9) / 5 + 32).toFixed(1))
      : v;

  const avgValue = useMemo(() => {
    const valid = samples.filter((s) => s.value !== null).map((s) => s.value as number);
    if (valid.length === 0) return null;
    const raw = valid.reduce((a, b) => a + b, 0) / valid.length;
    const base =
      series.unit === 'steps' || series.unit === 'bpm' || series.unit === 'ms' || series.unit === '%'
        ? Math.round(raw)
        : Number(raw.toFixed(1));
    return isTempMetric ? convertTemp(base, selectedMetric === 'delta_t') : base;
  }, [samples, series.unit, isTempMetric, selectedMetric, state.unitSystem]);

  const deltaLabel = useMemo(() => {
    if (avgValue === null) return 'Insufficient data';
    const rawPrior = range === 'W' ? series.priorWeekAvg : series.priorMonthAvg;
    if (rawPrior === null) return 'No prior comparison';
    const prior = isTempMetric ? convertTemp(rawPrior, selectedMetric === 'delta_t') : rawPrior;
    const diff = avgValue - prior;
    if (Math.abs(diff) < 0.05) return 'Steady vs prior';
    const dir = diff > 0 ? 'above' : 'below';
    const fmt =
      series.unit === 'steps'
        ? `${Math.abs(Math.round(diff)).toLocaleString('en-IN')}`
        : isTempMetric
        ? `${Math.abs(diff).toFixed(1)}${displayUnit}`
        : `${Math.abs(Math.round(diff))} ${series.unit}`;
    return `${fmt} ${dir} prior ${range === 'W' ? 'week' : 'period'}`;
  }, [avgValue, range, series.priorMonthAvg, series.priorWeekAvg, series.unit, isTempMetric, displayUnit, selectedMetric, state.unitSystem]);

  const narrative = range === 'W' ? series.narrativeW : range === 'M' ? series.narrativeM : series.narrative6M;
  const lesson = LESSONS.find((l) => l.id === series.learnLessonId);

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-36 animate-fade-in">
      <ScreenHeader
        title="Trend View"
        rightAction={
          <button
            type="button"
            onClick={() => navigate({ name: 'metric_detail', metric: selectedMetric })}
            className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer px-2"
            style={{ color: 'var(--brand-sage)' }}
          >
            Details
          </button>
        }
      />

      {/* Metric Dropdown matching UI v1 page 4 */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          className="card-surface w-full h-12 px-4 flex items-center justify-between border-0 cursor-pointer label-caps"
          style={{ color: 'var(--text-primary)' }}
          aria-expanded={dropdownOpen}
        >
          <span>{series.title}</span>
          <ChevronDown
            size={18}
            className="transition-transform"
            style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </button>

        {dropdownOpen && (
          <div
            className="absolute left-0 right-0 top-[54px] z-40 rounded-2xl p-2 shadow-2xl max-h-[300px] overflow-y-auto scroll-clean"
            style={{ background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}
          >
            {METRIC_ORDER.map((id) => {
              const s = bundle.series[id];
              const active = id === selectedMetric;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelectedMetric(id);
                    setDropdownOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left border-0 cursor-pointer"
                  style={{
                    background: active ? 'var(--brand-green-bg)' : 'transparent',
                    color: active ? 'var(--brand-sage)' : 'var(--text-primary)',
                  }}
                >
                  <div>
                    <div className="text-[13px] font-semibold">{s.title}</div>
                    <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      {s.sensorLabel}
                    </div>
                  </div>
                  <span className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {s.unit}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* W / M / 6M Segmented Control with sliding pill */}
      <div className="card-inset flex p-1 rounded-full relative">
        {(['W', 'M', '6M'] as TimeRange[]).map((r) => {
          const active = range === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRange(r);
                setPeriodIdx(2);
              }}
              className="relative flex-1 py-2 rounded-full text-[13px] font-bold border-0 cursor-pointer bg-transparent transition"
              style={{ color: active ? '#FFFFFF' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="trendRangePill"
                  transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <span className="relative z-10">{r}</span>
            </button>
          );
        })}
      </div>

      {/* Date Range Stepper */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Earlier period"
          disabled={periodIdx <= 0}
          onClick={() => setPeriodIdx((p) => Math.max(0, p - 1))}
          className="w-11 h-9 flex items-center justify-center bg-transparent border-0 cursor-pointer disabled:opacity-35"
          style={{ color: 'var(--text-primary)' }}
        >
          <ChevronLeft size={20} strokeWidth={1.8} />
        </button>
        <span className="label-caps tabular-nums">{RANGE_LABELS[range][periodIdx]}</span>
        <button
          type="button"
          aria-label="Later period"
          disabled={periodIdx >= 2}
          onClick={() => setPeriodIdx((p) => Math.min(2, p + 1))}
          className="w-11 h-9 flex items-center justify-center bg-transparent border-0 cursor-pointer disabled:opacity-35"
          style={{ color: 'var(--text-primary)' }}
        >
          <ChevronRight size={20} strokeWidth={1.8} />
        </button>
      </div>

      {/* Headline Value + Delta Pill */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[42px] font-bold leading-none tabular-nums">
            {avgValue !== null ? avgValue.toLocaleString('en-IN') : '—'}
          </span>
          <span className="text-[14px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {displayUnit === 'steps' ? 'avg' : `${displayUnit} avg`}
          </span>
        </div>
        <span
          className="card-inset ml-auto rounded-full px-3 py-1.5 text-[12px] font-semibold tabular-nums"
          style={{ color: avgValue !== null ? 'var(--brand-sage)' : 'var(--text-muted)' }}
        >
          {deltaLabel}
        </span>
      </div>

      {/* Narrative */}
      <p className="text-[14px] leading-[1.52] m-0" style={{ color: 'var(--text-secondary)' }}>
        {narrative}
      </p>

      {/* Interactive Chart */}
      <TrendChart series={series} range={range} height={176} />

      {/* Ask About This Chart */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          className="btn-outline-sage"
          onClick={() =>
            openAsk({
              label: `${series.title} (${range})`,
              screenName: 'trends',
              metric: selectedMetric,
            })
          }
        >
          Ask about this chart
        </button>
        <button
          type="button"
          className="btn-outline-sage"
          style={{ borderColor: 'var(--border)' }}
          onClick={() => navigate({ name: 'metric_detail', metric: selectedMetric })}
        >
          Sensor &amp; quality log
        </button>
      </div>

      {/* Learn More Card */}
      {lesson && (
        <button
          type="button"
          onClick={() => navigate({ name: 'lesson', lessonId: lesson.id })}
          className="card-surface p-4 text-left border-0 cursor-pointer flex flex-col gap-1"
        >
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Learn more · {lesson.code}
          </span>
          <span className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {selectedMetric === 'delta_t' ? 'Why skin vs air?' : lesson.title}
          </span>
          <span className="text-muted-arovia">{series.disclaimer}</span>
        </button>
      )}

      {/* Dosha Estimates Multi-Line Overlay (interpretive, strictly broken at missing gaps!) */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="label-caps" style={{ color: 'var(--text-primary)' }}>
              Dosha Estimates · {range}
            </span>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Interpretive · beta · never direct measurements
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--dosha-vata)' }} />
              V
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--dosha-pitta)' }} />
              P
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--dosha-kapha)' }} />
              K
            </span>
          </div>
        </div>
        <svg viewBox="0 0 310 66" className="w-full h-[66px] overflow-visible" role="img" aria-label="Vata, Pitta and Kapha interpretive estimate trends">
          <line x1="2" y1="33" x2="308" y2="33" stroke="var(--grid-stroke)" strokeDasharray="3 3" />
          {(
            [
              { id: 'vata_est' as MetricId, color: 'var(--dosha-vata)' },
              { id: 'pitta_est' as MetricId, color: 'var(--dosha-pitta)' },
              { id: 'kapha_est' as MetricId, color: 'var(--dosha-kapha)' },
            ]
          ).map(({ id, color }) =>
            buildSparkSegments(bundle.series[id][range], 310, 62).map((pts, idx) => (
              <polyline
                key={`${id}-${idx}`}
                fill="none"
                stroke={color}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pts}
              />
            ))
          )}
        </svg>
      </div>

      {/* Hydration Manual Log Card (inspired by intern's UX, clearly tagged Manual log) */}
      <div className="card-surface p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
          >
            <Droplets size={18} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold">Hydration</span>
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--surface-inset)', color: 'var(--text-muted)' }}>
                Manual log
              </span>
            </div>
            <div className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {(state.hydrationMl / 1000).toFixed(2)} L of 2.5 L daily anchor
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => logHydration(250)}
          className="btn-outline-sage px-3 py-1.5 min-h-[36px] shrink-0"
        >
          +250 ml
        </button>
      </div>

      {/* Quick Category Browse with Inline Mini Sparklines */}
      <div className="flex flex-col gap-2 pt-1">
        <span className="label-caps px-1">All V1 signals</span>
        <div className="grid grid-cols-2 gap-2.5">
          {(['resting_hr', 'hrv_trend', 'steps', 'skin_temp', 'ambient_temp', 'ambient_light'] as MetricId[]).map(
            (id) => {
              const s = bundle.series[id];
              const validLast = [...s.W].reverse().find((x) => x.value !== null);
              const segs = buildSparkSegments(s.W, 132, 26);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedMetric(id)}
                  className="card-surface p-3 text-left border cursor-pointer flex flex-col gap-1 transition active:scale-[0.98]"
                  style={{ borderColor: selectedMetric === id ? 'var(--brand-sage)' : 'var(--border)' }}
                >
                  <span className="text-[11.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {s.shortTitle}
                  </span>
                  <span className="text-[18px] font-bold tabular-nums leading-tight" style={{ color: 'var(--text-primary)' }}>
                    {validLast?.value !== null && validLast?.value !== undefined
                      ? `${validLast.value.toLocaleString('en-IN')}${s.unit === 'steps' ? '' : ` ${s.unit}`}`
                      : '—'}
                  </span>
                  <svg viewBox="0 0 132 26" className="w-full h-[26px] my-0.5 overflow-visible" aria-hidden="true">
                    {segs.map((pts, idx) => (
                      <polyline
                        key={idx}
                        fill="none"
                        stroke={s.colorVar}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={0.88}
                        points={pts}
                      />
                    ))}
                  </svg>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {s.sensorLabel}
                  </span>
                </button>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
};
