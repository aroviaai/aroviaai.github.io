import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Download, Layers, Printer, RotateCcw } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  BLUEPRINT_CHECKLIST,
  BLUEPRINT_RELEASE_PHASES,
  computeDoshaFactors,
} from '../data/blueprint';
import { ScreenHeader } from '../components/ui/Primitives';
import { formatDeltaT, formatTemp } from '../lib/domain';
import { buildReportsCsv, triggerFileDownload } from '../lib/export';

export const ReportsScreen: React.FC<{ initialPeriod?: 'weekly' | 'monthly' }> = ({
  initialPeriod = 'weekly',
}) => {
  const { state, bundle, currentDay, openAsk, goBack, showToast } = useArovia();
  const [period, setPeriod] = useState<'weekly' | 'monthly'>(initialPeriod);

  const vataCount = computeDoshaFactors('vata', currentDay, state.foodLogs, state.morningCheckIn, state.eveningCheckIn).length;
  const pittaCount = computeDoshaFactors('pitta', currentDay, state.foodLogs, state.morningCheckIn, state.eveningCheckIn).length;
  const kaphaCount = computeDoshaFactors('kapha', currentDay, state.foodLogs, state.morningCheckIn, state.eveningCheckIn).length;

  const isWeekly = period === 'weekly';
  const sliceKey = isWeekly ? 'W' : 'M';
  const avgOf = (id: keyof typeof bundle.series): number | null => {
    const vals = bundle.series[id][sliceKey].filter((s) => s.value !== null).map((s) => s.value as number);
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };
  const rhrAvg = avgOf('resting_hr');
  const hrvAvg = avgOf('hrv_trend');
  const stepsAvg = avgOf('steps');
  const dtAvg = avgOf('delta_t');
  const ambAvg = avgOf('ambient_temp');
  const rhAvg = avgOf('ambient_humidity');
  const luxAvg = avgOf('ambient_light');
  const wornCount = bundle.series.resting_hr[sliceKey].filter((s) => s.value !== null).length;
  const totalSlots = bundle.series.resting_hr[sliceKey].length;
  const totalActMin = state.activities.reduce((sum, a) => sum + a.durationMin, 0);
  const sleepLabel = state.manualSleepOverride
    ? `${state.manualSleepOverride.durationHours.toFixed(1)}h (manual log)`
    : `${Math.round((wornCount / Math.max(1, totalSlots)) * 100)}% worn`;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Reports" onBack={goBack} />

      <div className="card-inset flex p-1 rounded-full">
        {(['weekly', 'monthly'] as const).map((p) => {
          const active = period === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className="relative flex-1 py-2 rounded-full text-[13px] font-bold border-0 cursor-pointer bg-transparent capitalize"
              style={{ color: active ? '#F3EDE3' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="reportPeriodPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <span className="relative z-10">{p}</span>
            </button>
          );
        })}
      </div>

      {/* Dosha-Associated Factor Frequency */}
      <div className="card-accent p-4 flex flex-col gap-3">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          {isWeekly ? '7-day' : '30-day'} factor frequency (traditional associations)
        </span>
        {[
          { label: 'Vata-associated factors', val: isWeekly ? Math.max(2, vataCount * 2) : Math.max(6, vataCount * 6), max: isWeekly ? 14 : 42, color: 'var(--dosha-vata)' },
          { label: 'Pitta-associated factors', val: isWeekly ? Math.max(1, pittaCount * 2) : Math.max(4, pittaCount * 5), max: isWeekly ? 14 : 42, color: 'var(--dosha-pitta)' },
          { label: 'Kapha-associated factors', val: isWeekly ? Math.max(1, kaphaCount + 1) : Math.max(4, kaphaCount * 4), max: isWeekly ? 14 : 42, color: 'var(--dosha-kapha)' },
        ].map((row) => (
          <div key={row.label} className="flex flex-col gap-1">
            <div className="flex justify-between text-[12.5px] font-semibold">
              <span>{row.label}</span>
              <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>{row.val} occurrences</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (row.val / row.max) * 100)}%`, background: row.color }} />
            </div>
          </div>
        ))}
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Counts observed cues and self-reports — never a scientific percentage of dosha imbalance.
        </div>
      </div>

      {/* 8 Live Blueprint Report Domains */}
      <div className="grid grid-cols-1 gap-2.5">
        {[
          {
            title: 'Sleep report (est.)',
            val: `${sleepLabel} · target ${state.sleepTargetTime}`,
            src: state.manualSleepOverride ? 'Manual log' : 'BMI270 + PPG',
          },
          {
            title: 'Cardiovascular report',
            val: `RHR ${rhrAvg !== null ? Math.round(rhrAvg) : '—'} bpm · HRV ${hrvAvg !== null ? Math.round(hrvAvg) : '—'} ms`,
            src: 'MAX86141 (gated)',
          },
          {
            title: 'Activity & sessions',
            val: `${stepsAvg !== null ? Math.round(stepsAvg).toLocaleString('en-IN') : '—'} steps/day · ${totalActMin}m logged`,
            src: 'BMI270 IMU',
          },
          {
            title: 'Temperature & ΔT',
            val: `ΔT ${formatDeltaT(dtAvg !== null ? Number(dtAvg.toFixed(1)) : null, state.unitSystem)} avg (${wornCount}/${totalSlots} valid)`,
            src: 'TMP119 − SHT45',
          },
          {
            title: 'Environment & light',
            val: `${formatTemp(ambAvg, state.unitSystem)} · ${rhAvg !== null ? Math.round(rhAvg) : '—'}% RH · ${luxAvg !== null ? Math.round(luxAvg) : '—'} lux`,
            src: 'SHT45 + VEML7700*',
          },
          {
            title: 'Nutrition & hydration',
            val: `${state.foodLogs.length} meals logged · ${(state.hydrationMl / 1000).toFixed(2)} L`,
            src: 'Manual diary',
          },
          {
            title: 'Mood & stress report',
            val: `Stress ${state.eveningCheckIn?.stress ?? '—'}/10 · Anxiety ${state.eveningCheckIn?.anxiety ?? '—'}/5`,
            src: 'Self-reported',
          },
          {
            title: 'Routine consistency',
            val: `${state.user.routineStreakDays}-day calm anchor streak`,
            src: 'Daily Rhythm',
          },
        ].map((card) => (
          <div key={card.title} className="card-surface p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold">{card.title}</div>
              <div className="text-muted-arovia tabular-nums mt-0.5">{card.val}</div>
            </div>
            <span
              className="text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0"
              style={{ background: 'var(--surface-inset)', color: 'var(--text-muted)' }}
            >
              {card.src}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-outline-sage text-[12.5px]"
          onClick={() => {
            const csv = buildReportsCsv(state, bundle.days);
            triggerFileDownload(`arovia-${period}-report.csv`, csv, 'text/csv;charset=utf-8');
            showToast(`Exported ${period} CSV report`);
          }}
        >
          <Download size={15} />
          Export CSV
        </button>
        <button
          type="button"
          className="btn-outline-sage text-[12.5px]"
          style={{ borderColor: 'var(--border)' }}
          onClick={() => window.print()}
        >
          <Printer size={15} />
          Print / PDF
        </button>
      </div>

      <button
        type="button"
        className="btn-primary-sage w-full"
        onClick={() => openAsk({ label: `${period} wellness report`, screenName: 'reports' })}
      >
        Ask about this {period} report
      </button>
    </div>
  );
};

export const BlueprintScreen: React.FC = () => {
  const { state, toggleBlueprintItem, resetBlueprintChecklist, goBack, navigate } = useArovia();
  const [tab, setTab] = useState<'checklist' | 'roadmap'>('checklist');

  const total = BLUEPRINT_CHECKLIST.reduce((s, c) => s + c.items.length, 0);
  const done = BLUEPRINT_CHECKLIST.reduce(
    (s, c) => s + c.items.filter((i) => state.blueprintChecked[i.id]).length,
    0
  );

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Product Blueprint"
        onBack={goBack}
        rightAction={
          tab === 'checklist' ? (
            <button
              type="button"
              onClick={resetBlueprintChecklist}
              aria-label="Reset checklist"
              className="w-10 h-10 rounded-full flex items-center justify-center border-0 cursor-pointer"
              style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
            >
              <RotateCcw size={16} />
            </button>
          ) : (
            <div className="w-10" />
          )
        }
      />

      {/* Three-layer Vision Card */}
      <div className="card-accent p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Layers size={15} style={{ color: 'var(--brand-sage)' }} />
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Where Science Meets Soul
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[11px] pt-1">
          <div className="card-inset p-2 text-center font-semibold">Physical Signals</div>
          <div className="card-inset p-2 text-center font-semibold">Lifestyle Logs</div>
          <div className="card-inset p-2 text-center font-semibold">Ayurvedic Lens</div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button type="button" onClick={() => navigate({ name: 'hardware_cad' })} className="btn-outline-sage min-h-[34px] py-1 text-[11px]">
            Open 3D CAD Twin
          </button>
          <button type="button" onClick={() => navigate({ name: 'engineering_lab', tab: 'replay' })} className="btn-outline-sage min-h-[34px] py-1 text-[11px]">
            Open Sim Lab
          </button>
        </div>
      </div>

      {/* Checklist vs Roadmap */}
      <div className="card-inset flex p-1 rounded-full">
        {(['checklist', 'roadmap'] as const).map((t) => {
          const active = tab === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="relative flex-1 py-2 rounded-full text-[12.5px] font-bold border-0 cursor-pointer bg-transparent capitalize"
              style={{ color: active ? '#F3EDE3' : 'var(--text-muted)' }}
            >
              {active && <span className="absolute inset-0 rounded-full pill-selected" />}
              <span className="relative z-10">{t === 'checklist' ? `Checklist (${done}/${total})` : 'V1 / V1.5 / V2'}</span>
            </button>
          );
        })}
      </div>

      {tab === 'checklist' ? (
        <>
          <div className="card-surface p-3.5 flex flex-col gap-2">
            <div className="flex justify-between text-[13px] font-bold tabular-nums">
              <span>Requirements reviewed</span>
              <span style={{ color: 'var(--brand-sage)' }}>{done} / {total}</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${(done / total) * 100}%`, background: 'var(--brand-deep)' }} />
            </div>
          </div>

          {BLUEPRINT_CHECKLIST.map((cat) => {
            const catDone = cat.items.filter((i) => state.blueprintChecked[i.id]).length;
            return (
              <div key={cat.id} className="card-surface px-4 py-2 flex flex-col">
                <div className="flex items-center justify-between py-2">
                  <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>{cat.title}</span>
                  <span className="text-[11.5px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {catDone}/{cat.items.length}
                  </span>
                </div>
                {cat.items.map((item, idx) => {
                  const checked = Boolean(state.blueprintChecked[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBlueprintItem(item.id)}
                      className="w-full py-2.5 flex items-center gap-3 text-left bg-transparent border-0 cursor-pointer"
                      style={{ borderTop: idx === 0 ? '1px solid var(--border-subtle)' : '1px solid var(--border)' }}
                    >
                      <span
                        className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition"
                        style={{
                          background: checked ? 'var(--brand-deep)' : 'transparent',
                          border: checked ? 'none' : '1.5px solid var(--border)',
                          color: '#F3EDE3',
                        }}
                      >
                        {checked && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span className={`flex-1 text-[13px] ${checked ? 'line-through opacity-55' : 'font-medium'}`}>
                        {item.label}
                      </span>
                      <span
                        className="text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0"
                        style={{
                          background: item.phase === 'V1' ? 'var(--brand-green-bg)' : item.phase === 'V1.5' ? 'var(--brand-amber-bg)' : 'var(--surface-inset)',
                          color: item.phase === 'V1' ? 'var(--brand-sage)' : 'var(--text-muted)',
                        }}
                      >
                        {item.phase}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {BLUEPRINT_RELEASE_PHASES.map((rel) => (
            <div key={rel.phase} className="card-surface p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[17px] font-bold">{rel.phase} · {rel.title}</span>
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                  style={{
                    background: rel.phase === 'V1' ? 'var(--brand-green-bg)' : rel.phase === 'V1.5' ? 'var(--brand-amber-bg)' : 'var(--surface-inset)',
                    color: rel.phase === 'V1' ? 'var(--brand-sage)' : rel.phase === 'V1.5' ? 'var(--brand-sand)' : 'var(--text-muted)',
                  }}
                >
                  {rel.phase === 'V1' ? 'Active scope' : 'Roadmap'}
                </span>
              </div>
              <p className="text-muted-arovia m-0">{rel.summary}</p>
              <ul className="m-0 pl-4 flex flex-col gap-1 text-[13px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {rel.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
