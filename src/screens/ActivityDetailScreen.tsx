import React, { useMemo } from 'react';
import { Flame, MessageSquare, Trash2, Waves } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { estimateActivityCalories, getActivityCardioPct, getActivityMode } from '../data/activityModes';
import { SportGlyph } from '../components/icons/SportIcons';
import { ScreenHeader } from '../components/ui/Primitives';

function addMinutes(hhmm: string, minutes: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return '';
  const tot = Number(m[1]) * 60 + Number(m[2]) + minutes;
  return `${String(Math.floor((tot / 60) % 24)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
}

function fmtMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ActivityDetailScreen: React.FC<{ activityId: string }> = ({ activityId }) => {
  const { state, goBack, deleteActivity, openAsk } = useArovia();
  const act = state.activities.find((a) => a.id === activityId);

  const metrics = useMemo(() => {
    if (!act) return null;
    const mode = getActivityMode(act.category);
    const estKcal = act.caloriesEst ?? estimateActivityCalories(act.category, act.durationMin, act.intensity);
    const avgHr = act.avgHr ?? Math.round((mode.hrRange[0] + mode.hrRange[1]) / 2);
    const cardioPct = getActivityCardioPct(act.category);
    const muscularPct = 100 - cardioPct;
    const durSec = act.durationMin * 60;

    // Generate deterministic HR curve (28 points) within sport's target band
    const pts = Array.from({ length: 28 }, (_, i) => {
      const t = i / 27;
      const ramp = t < 0.14 ? t / 0.14 : t > 0.9 ? (1 - t) / 0.1 : 1;
      const wave = Math.sin(i * 0.92 + act.durationMin) * 0.45 + Math.cos(i * 0.41) * 0.35;
      const base = mode.hrRange[0] + (avgHr - mode.hrRange[0]) * (0.65 + 0.35 * ramp);
      return Math.round(Math.max(58, Math.min(192, base + wave * (mode.hrRange[1] - mode.hrRange[0]) * 0.45)));
    });

    // Bucket into Zones 0-5 (approx max HR = 190 bpm)
    const buckets = [0, 0, 0, 0, 0, 0];
    for (const bpm of pts) {
      if (bpm < 110) buckets[0]++;
      else if (bpm < 130) buckets[1]++;
      else if (bpm < 146) buckets[2]++;
      else if (bpm < 160) buckets[3]++;
      else if (bpm < 174) buckets[4]++;
      else buckets[5]++;
    }
    const zones = [
      { label: 'ZONE 5', range: '174+ bpm', color: '#D65A4A', pct: Math.round((buckets[5] / pts.length) * 100) },
      { label: 'ZONE 4', range: '160–173', color: '#C87D44', pct: Math.round((buckets[4] / pts.length) * 100) },
      { label: 'ZONE 3', range: '146–159', color: '#D9B382', pct: Math.round((buckets[3] / pts.length) * 100) },
      { label: 'ZONE 2', range: '130–145', color: '#6FA287', pct: Math.round((buckets[2] / pts.length) * 100) },
      { label: 'ZONE 1', range: '110–129', color: '#5F93B0', pct: Math.round((buckets[1] / pts.length) * 100) },
      { label: 'ZONE 0', range: '<110 bpm', color: '#7D8885', pct: Math.round((buckets[0] / pts.length) * 100) },
    ].map((z) => ({ ...z, sec: Math.round((z.pct / 100) * durSec) }));

    const minHr = Math.min(...pts);
    const maxHr = Math.max(...pts);
    const endTime = addMinutes(act.timeRange, act.durationMin);

    return { mode, estKcal, avgHr, cardioPct, muscularPct, pts, zones, minHr, maxHr, endTime };
  }, [act]);

  if (!act || !metrics) {
    return (
      <div className="flex flex-col gap-4 px-4 pt-3 pb-24">
        <ScreenHeader title="Activity Detail" onBack={goBack} />
        <div className="card-surface p-6 text-center text-muted-arovia">Activity not found or removed.</div>
      </div>
    );
  }

  const chartMin = Math.max(50, metrics.minHr - 8);
  const chartMax = Math.min(198, metrics.maxHr + 8);
  const toY = (v: number) => 92 - ((v - chartMin) / Math.max(10, chartMax - chartMin)) * 78;
  const linePts = metrics.pts
    .map((v, i) => `${((i / (metrics.pts.length - 1)) * 308 + 26).toFixed(1)},${toY(v).toFixed(1)}`)
    .join(' ');
  const areaPts = `26,96 ${linePts} 334,96`;

  const accentColor =
    metrics.mode.chipTone === 'terracotta'
      ? 'var(--brand-terracotta)'
      : metrics.mode.chipTone === 'sand'
      ? 'var(--brand-sand)'
      : 'var(--brand-sage)';

  const sportMetricLabel = act.laps
    ? `${act.laps} laps (${((act.laps * 25) / 1000).toFixed(2)} km)`
    : act.setsCount
    ? `${act.setsCount} sets`
    : act.gamesCount
    ? `${act.gamesCount} games`
    : act.distanceKm
    ? state.unitSystem === 'imperial'
      ? `${(act.distanceKm * 0.621371).toFixed(2)} mi`
      : `${act.distanceKm.toFixed(2)} km`
    : null;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-28 animate-fade-in">
      <ScreenHeader
        title={metrics.mode.label.toUpperCase()}
        onBack={goBack}
        rightAction={
          <button
            type="button"
            aria-label={`Delete ${act.title}`}
            onClick={() => {
              deleteActivity(act.id);
              goBack();
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer"
            style={{ color: 'var(--brand-terracotta)' }}
          >
            <Trash2 size={17} />
          </button>
        }
      />

      {/* Hero Load & Cardio vs Muscular Bar */}
      <div className="card-accent p-4 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 border"
              style={{ borderColor: 'var(--border)', color: accentColor }}
            >
              <SportGlyph category={act.category} size={22} />
            </span>
            <div className="min-w-0">
              <div className="text-[18px] font-bold leading-tight truncate">{act.title}</div>
              <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {act.timeRange}–{metrics.endTime || `${act.durationMin}m`} · {act.durationMin} min
                {act.intensity ? ` · ${act.intensity}` : ''}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[22px] font-bold tabular-nums leading-none" style={{ color: accentColor }}>
              ~{metrics.estKcal}
            </div>
            <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              kcal est.
            </div>
          </div>
        </div>

        {/* Cardio vs Muscular Split (inspired by reference #22) */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[11px] font-bold tabular-nums">
            <span style={{ color: '#5F93B0' }}>CARDIO {metrics.cardioPct}%</span>
            <span style={{ color: 'var(--brand-sand)' }}>MUSCULAR {metrics.muscularPct}%</span>
          </div>
          <div className="flex w-full h-2 rounded-full overflow-hidden gap-[2px]">
            <div style={{ width: `${metrics.cardioPct}%`, background: '#5F93B0' }} />
            <div style={{ width: `${metrics.muscularPct}%`, background: 'var(--brand-sand)' }} />
          </div>
        </div>

        {metrics.mode.waterNote && (
          <div className="flex items-start gap-2 text-[11px] px-2.5 py-2 rounded-xl" style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}>
            <Waves size={14} className="shrink-0 mt-0.5" />
            <span>Optical HR is simulated/estimated — underwater PPG is degraded &amp; IP68 seal is pending CAD validation.</span>
          </div>
        )}
      </div>

      {/* Heart Rate Timeline Chart */}
      <div className="card-surface p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--text-primary)' }}>
            Heart Rate Curve (est.)
          </span>
          <span className="text-[11.5px] font-semibold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
            Avg {metrics.avgHr} · Peak {metrics.maxHr} bpm
          </span>
        </div>
        <svg viewBox="0 0 344 108" className="w-full h-[116px]" aria-label="Estimated session heart rate timeline">
          {[0.2, 0.5, 0.8].map((f) => {
            const val = Math.round(chartMin + (chartMax - chartMin) * (1 - f));
            const y = 14 + f * 78;
            return (
              <g key={f}>
                <line x1="26" y1={y} x2="334" y2={y} stroke="var(--grid-stroke)" strokeDasharray="3 3" strokeWidth="1" />
                <text x="0" y={y + 3} fontSize="8.5" fill="var(--text-muted)">{val}</text>
              </g>
            );
          })}
          <defs>
            <linearGradient id="hrAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5F93B0" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#5F93B0" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <polygon points={areaPts} fill="url(#hrAreaGrad)" />
          <polyline points={linePts} fill="none" stroke="#5F93B0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="26" y="106" fontSize="8.5" fill="var(--text-muted)">{act.timeRange}</text>
          <text x="334" y="106" textAnchor="end" fontSize="8.5" fill="var(--text-muted)">{metrics.endTime || 'End'}</text>
        </svg>
      </div>

      {/* Heart Rate Zones Breakdown (inspired by reference #24 / #25) */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="label-caps">HR Zones (est.)</span>
          <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Duration {fmtMMSS(act.durationMin * 60)}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {metrics.zones.map((z) => (
            <div key={z.label} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold" style={{ color: z.color }}>{z.label}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{z.range}</span>
                  <span className="font-semibold">{z.pct}%</span>
                </div>
                <span style={{ color: 'var(--text-secondary)' }}>{fmtMMSS(z.sec)}</span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
                <div className="h-full rounded-full" style={{ width: `${Math.max(z.pct > 0 ? 3 : 0, z.pct)}%`, background: z.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Key Stats + Ayurvedic Context */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="card-surface p-3.5">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Energy Burnt (est.)</div>
          <div className="text-[20px] font-bold tabular-nums flex items-center gap-1 mt-0.5">
            <Flame size={16} style={{ color: 'var(--brand-terracotta)' }} />
            {metrics.estKcal} kcal
          </div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{sportMetricLabel ? 'Session Volume' : 'Avg HR (est.)'}</div>
          <div className="text-[17px] font-bold tabular-nums mt-0.5 truncate">
            {sportMetricLabel ?? `${metrics.avgHr} bpm`}
          </div>
        </div>
      </div>

      <div className="card-surface p-3.5 flex flex-col gap-1">
        <span className="label-caps" style={{ color: 'var(--brand-sand)', fontSize: 10 }}>
          Ayurvedic Balance Note
        </span>
        <div className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
          {metrics.mode.doshaNote}.{act.notes ? ` Your note: “${act.notes}”` : ''}
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          openAsk({
            label: `${metrics.mode.shortLabel} recovery`,
            screenName: 'activities',
            prefillPrompt: `How should I recover after a ${act.durationMin}-minute ${metrics.mode.label.toLowerCase()} session?`,
          })
        }
        className="btn-outline-sage w-full"
      >
        <MessageSquare size={15} />
        Ask Arovia about this workout
      </button>
    </div>
  );
};
