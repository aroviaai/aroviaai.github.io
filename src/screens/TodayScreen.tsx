import React, { useEffect, useState } from 'react';
import {
  Activity,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  Footprints,
  MapPin,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  TriangleAlert,
  WifiOff,
  Wind,
  X,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  AroviaWordmark,
  BandStatusIcon,
  DoshaRing,
  QualityBadge,
  TooltipTerm,
} from '../components/ui/Primitives';
import {
  buildEstimatedSleepCycles,
  classifyDoshaSeverity,
  computeRoutineCompletion,
  estimateCaloriesFromSteps,
  formatDistanceFromSteps,
  formatSeverityLabel,
} from '../lib/domain';
import { createInitialSleepSnapshot } from '../data/blueprint';
import {
  AGNI_PROFILES,
  formatClockTime12h,
  formatRemainingDuration,
  getClockWindowProgress,
} from '../data/ayurveda';
import { WeatherIcon } from '../components/ui/WeatherIcon';
import type { DoshaKey } from '../types/arovia';


function prakritiBadgeCode(typeLabel: string): string {
  if (typeLabel === 'Tridoshic') return 'Tri';
  if (typeLabel.includes('-')) {
    return typeLabel
      .split('-')
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }
  return typeLabel.charAt(0).toUpperCase();
}

export const TodayScreen: React.FC = () => {
  const {
    state,
    bundle,
    currentDay,
    navigate,
    openAsk,
    setDateOffset,
    triggerSync,
    isSyncing,
    unreadCount,
    toggleRhythmItem,
    openBreathing,
    logHydration,
    seasonalNote,
  } = useArovia();
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [rangeMenuOpen, setRangeMenuOpen] = useState(false);
  const [rangePreset, setRangePreset] = useState<'day' | '7d' | '30d'>('day');

  useEffect(() => {
    if (!rangeMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRangeMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rangeMenuOpen]);

  const todayRhythm = state.rhythmLogs['2026-12-19'];
  const routine = computeRoutineCompletion(todayRhythm);

  const doshaRings: { key: DoshaKey; label: string; value: number | null; color: string; colorEnd: string }[] = [
    { key: 'vata', label: 'VATA', value: currentDay.vataPct, color: 'var(--dosha-vata)', colorEnd: 'var(--dosha-vata-bright)' },
    { key: 'pitta', label: 'PITTA', value: currentDay.pittaPct, color: 'var(--dosha-pitta)', colorEnd: 'var(--dosha-pitta-bright)' },
    { key: 'kapha', label: 'KAPHA', value: currentDay.kaphaPct, color: 'var(--dosha-kapha)', colorEnd: 'var(--dosha-kapha-bright)' },
  ];

  const movementPct = currentDay.steps !== null ? Math.min(100, Math.round((currentDay.steps / 8000) * 100)) : null;
  void movementPct;

  const fitBad = state.device.strapFit === 'rejected';
  const isStale = state.device.connectionState === 'stale';
  const isCharging = state.device.isCharging;
  const isBaseline = state.scenario === 'baseline_building';
  const isCheckInDue = state.scenario === 'missed_checkin';
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });
  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);
  const clockInfo = getClockWindowProgress(nowMinutes);
  const activeClock = clockInfo.window;
  const baseSleep = createInitialSleepSnapshot();
  const sleepHours = state.manualSleepOverride?.durationHours ?? baseSleep.durationHours;
  const sleepBed = state.manualSleepOverride?.bedTime ?? baseSleep.bedTime;
  const sleepCycles = buildEstimatedSleepCycles(sleepHours, sleepBed);
  const extraMin = state.activities
    .filter((a) => a.dateOffset === state.selectedDateOffset && a.category !== 'walking')
    .reduce((s, a) => s + a.durationMin, 0);
  const calEst = estimateCaloriesFromSteps(currentDay.steps, extraMin);
  const stepGoalPct = currentDay.steps !== null ? Math.min(100, Math.round((currentDay.steps / 8000) * 100)) : 0;
  const sleepMinsRounded = Math.round(sleepHours * 60);

  const coreRings: {
    key: 'readiness' | 'movement' | 'routine';
    label: string;
    value: number | null;
    sublabel: string;
    color: string;
  }[] = [
    {
      key: 'readiness',
      label: 'VATA',
      value: currentDay.vataPct !== null ? 70 : null,
      sublabel: currentDay.vataPct !== null ? 'Elevated (+4)' : isBaseline ? 'Learning' : 'No data',
      color: 'var(--dosha-vata)',
    },
    {
      key: 'movement',
      label: 'PITTA',
      value: currentDay.pittaPct,
      sublabel: currentDay.pittaPct !== null ? formatSeverityLabel(classifyDoshaSeverity(currentDay.pittaPct)) : isBaseline ? 'Learning' : 'No data',
      color: 'var(--dosha-pitta)',
    },
    {
      key: 'routine',
      label: 'KAPHA',
      value: currentDay.kaphaPct,
      sublabel: currentDay.kaphaPct !== null ? formatSeverityLabel(classifyDoshaSeverity(currentDay.kaphaPct)) : isBaseline ? 'Learning' : 'No data',
      color: 'var(--dosha-kapha)',
    },
  ];

  return (
    <div className="flex flex-col gap-2.5 px-4 pt-1.5 pb-36 animate-fade-in">
      {/* Top Bar matching reference geometry */}
      <div className="flex items-center justify-between gap-2 h-10">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate({ name: 'you' })}
            aria-label="Open profile"
            className="w-[34px] h-[34px] rounded-full flex items-center justify-center font-bold text-[13px] border cursor-pointer relative shrink-0 transition active:scale-95"
            style={{
              background: 'var(--brand-deep)',
              borderColor: 'rgba(31,75,67,0.18)',
              color: '#F3EDE3',
            }}
          >
            {state.user.initials}
            {unreadCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border"
                style={{ background: 'var(--brand-terracotta)', borderColor: 'var(--bg-top)' }}
                aria-hidden="true"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'rhythm_log' })}
            aria-label={`Routine consistency streak: ${state.user.routineStreakDays} days`}
            className="card-inset flex items-center gap-1 rounded-full h-[30px] px-2.5 cursor-pointer border-0"
            style={{ color: 'var(--text-primary)' }}
          >
            <Flame size={14} fill="#C87D44" color="#C87D44" />
            <span className="text-[13px] font-bold tabular-nums leading-none">{state.user.routineStreakDays}</span>
          </button>
        </div>

        {/* Date Switcher with quick dropdown (Today / Yesterday / 7d / 30d) */}
        <div className="relative">
          <div className="card-inset flex items-center rounded-full p-0.5 h-[34px]">
            <button
              type="button"
              aria-label="Previous day"
              disabled={state.selectedDateOffset <= -6}
              onClick={() => {
                setRangePreset('day');
                setDateOffset(state.selectedDateOffset - 1);
              }}
              className="w-7 h-7 flex items-center justify-center rounded-full bg-transparent border-0 cursor-pointer disabled:opacity-35"
              style={{ color: 'var(--text-primary)' }}
            >
              <ChevronLeft size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setRangeMenuOpen((v) => !v)}
              aria-expanded={rangeMenuOpen}
              className="label-caps rounded-full px-3 h-[28px] pill-selected tabular-nums whitespace-nowrap border-0 cursor-pointer flex items-center gap-0.5"
              style={{ minWidth: 68, justifyContent: 'center', fontSize: 11 }}
            >
              <span>{rangePreset === '7d' ? '7 Days' : rangePreset === '30d' ? '30 Days' : currentDay.label}</span>
              <ChevronDown size={10} strokeWidth={2.4} style={{ opacity: 0.75 }} />
            </button>
            <button
              type="button"
              aria-label="Next day"
              disabled={state.selectedDateOffset >= 0}
              onClick={() => {
                setRangePreset('day');
                setDateOffset(state.selectedDateOffset + 1);
              }}
              className="w-7 h-7 flex items-center justify-center rounded-full bg-transparent border-0 cursor-pointer disabled:opacity-35"
              style={{ color: 'var(--text-primary)' }}
            >
              <ChevronRight size={14} strokeWidth={2} />
            </button>
          </div>

          {rangeMenuOpen && (
            <div
              className="absolute left-1/2 -translate-x-1/2 top-[40px] z-40 w-[232px] rounded-2xl p-1.5 shadow-2xl border"
              style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
            >
              {[
                { label: 'Today', sub: '19 Dec', fn: () => { setRangePreset('day'); setDateOffset(0); } },
                { label: 'Yesterday', sub: '18 Dec', fn: () => { setRangePreset('day'); setDateOffset(-1); } },
                { label: 'Last 7 Days', sub: '13–19 Dec', fn: () => { setRangePreset('7d'); navigate({ name: 'trends', range: 'W' }); } },
                { label: 'Last 30 Days', sub: '20 Nov–19 Dec', fn: () => { setRangePreset('30d'); navigate({ name: 'trends', range: 'M' }); } },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setRangeMenuOpen(false);
                    opt.fn();
                  }}
                  className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left border-0 bg-transparent cursor-pointer hover:bg-black/5 whitespace-nowrap"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span className="text-[12.5px] font-semibold">{opt.label}</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{opt.sub}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Battery % + Mini Band Icon with live green status LED */}
        <button
          type="button"
          onClick={() => navigate({ name: 'device' })}
          aria-label={`Band battery ${state.device.batteryLevel}%, ${state.device.connectionState}`}
          className="flex items-center gap-1 bg-transparent border-0 cursor-pointer py-1 px-0.5 tabular-nums text-[12px] font-semibold"
          style={{ color: isCharging ? 'var(--brand-sand)' : 'var(--text-primary)' }}
        >
          <span>{state.device.batteryLevel}%</span>
          <BandStatusIcon
            status={isCharging ? 'charging' : isStale ? 'stale' : 'connected'}
          />
        </button>
      </div>

      {/* Centered Brand Wordmark */}
      <div className="pt-0.5 pb-1">
        <AroviaWordmark height={23} />
      </div>

      {/* Status Alert Banners for Edge Scenarios */}
      {isStale && (
        <div
          className="card-surface p-3.5 flex items-center gap-3 border"
          style={{ borderColor: 'var(--brand-sand)' }}
        >
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <WifiOff size={18} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Last synced {state.device.lastSyncLabel}
            </div>
            <div className="text-muted-arovia">Stale readings are never shown as today’s.</div>
          </div>
          <button
            type="button"
            onClick={triggerSync}
            className="btn-outline-sage px-3 py-1.5 min-h-[36px] shrink-0"
          >
            <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
            {isSyncing ? 'Syncing' : 'Sync'}
          </button>
        </div>
      )}

      {fitBad && !isStale && (
        <button
          type="button"
          onClick={() => navigate({ name: 'fit_calibration' })}
          className="card-surface p-3.5 flex items-center gap-3 border text-left cursor-pointer w-full"
          style={{ borderColor: 'var(--brand-terracotta)' }}
        >
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-pitta-bg)', color: 'var(--brand-terracotta)' }}
          >
            <TriangleAlert size={18} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Strap looks loose — pulse paused
            </div>
            <div className="text-muted-arovia">Tap to recalibrate FSR402 contact. No values invented.</div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
      )}

      {isBaseline && (
        <div
          className="card-surface p-3.5 flex flex-col gap-2 border"
          style={{ borderColor: 'var(--border-accent)' }}
        >
          <div className="flex items-center justify-between">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              Building baseline · Day {bundle.baselineDays} of 10
            </span>
            <QualityBadge quality="degraded" label="Learning" />
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${(bundle.baselineDays / 10) * 100}%`, background: 'var(--brand-sage)' }}
            />
          </div>
          <div className="text-muted-arovia">
            Dosha estimates and baseline comparisons stay hidden until roughly 10 valid days are collected.
          </div>
        </div>
      )}

      {/* Three Hero Rings — Crisp 6.5px strokes + reference tick notch */}
      {state.todayConfig.heroMode === 'dosha_estimates' ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            {doshaRings.map(({ key, label, value, color, colorEnd }) => {
              const severity = value !== null ? formatSeverityLabel(classifyDoshaSeverity(value)) : isBaseline ? 'Learning' : 'No data';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate({ name: 'dosha_detail', dosha: key })}
                  className="flex flex-col items-center gap-1.5 flex-1 bg-transparent border-0 p-0 cursor-pointer transition active:scale-[0.97]"
                >
                  <DoshaRing
                    id={`today-${key}`}
                    size={98}
                    strokeWidth={6.5}
                    value={value}
                    color={color}
                    colorEnd={colorEnd}
                    markerAt={key === 'kapha' ? 42 : undefined}
                  >
                    {value !== null ? (
                      <div className="flex items-baseline tabular-nums leading-none">
                        <span className="text-[26px] font-bold tracking-[-0.03em]">{value}</span>
                        <span className="text-[13px] font-semibold opacity-80 ml-[1px]">%</span>
                      </div>
                    ) : (
                      <span className="text-[15px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        —
                      </span>
                    )}
                  </DoshaRing>
                  <div className="flex items-center gap-0.5 label-caps" style={{ color: 'var(--text-primary)', fontSize: 11 }}>
                    {label}
                    <ChevronRight size={11} strokeWidth={2.3} style={{ opacity: 0.6 }} />
                  </div>
                  <div className="text-[11px] -mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>{severity}</div>
                </button>
              );
            })}
          </div>
          <div className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
            Interpretive estimates, not measured by the band.{' '}
            <TooltipTerm termId="dosha">Learn</TooltipTerm>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            {coreRings.map(({ key, label, value, sublabel, color }) => (
              <button
                key={key}
                type="button"
                onClick={() => navigate({ name: 'ring_detail', ring: key })}
                className="flex flex-col items-center gap-1.5 flex-1 bg-transparent border-0 p-0 cursor-pointer transition active:scale-[0.97]"
              >
                <DoshaRing
                  id={`core-${key}`}
                  size={98}
                  strokeWidth={6.5}
                  value={value}
                  color={color}
                  markerAt={key === 'movement' ? 50 : undefined}
                >
                  {value !== null ? (
                    <div className="flex items-baseline tabular-nums leading-none">
                      <span className="text-[26px] font-bold tracking-[-0.03em]">{value}</span>
                      <span className="text-[13px] font-semibold opacity-80 ml-[1px]">%</span>
                    </div>
                  ) : (
                    <span className="text-[15px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      —
                    </span>
                  )}
                </DoshaRing>
                <div className="flex items-center gap-0.5 label-caps" style={{ color: 'var(--text-primary)', fontSize: 11 }}>
                  {label}
                  <ChevronRight size={11} strokeWidth={2.3} style={{ opacity: 0.6 }} />
                </div>
                <div className="text-[11px] -mt-1 font-medium truncate max-w-[100px]" style={{ color: 'var(--text-muted)' }}>
                  {sublabel}
                </div>
              </button>
            ))}
          </div>
          <div className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
            Vata, Pitta &amp; Kapha imbalance estimates from your band &amp; check-ins.{' '}
            <TooltipTerm termId="dosha">Learn</TooltipTerm>
          </div>
        </div>
      )}

      {/* Missing historical day note */}
      {!currentDay.hasData && state.selectedDateOffset < 0 && (
        <div className="card-surface p-3.5 text-muted-arovia text-center">
          {currentDay.missingReason ?? 'No band data for this day.'} Arovia never invents missing days.
        </div>
      )}

      {/* ── SECTION 1: TODAY AT A GLANCE (Basics + Hydration) ── */}
      <section aria-label="Today at a glance" className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
            Today at a glance
          </span>
          <span className="text-[10.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Est. · BMI270 + PPG
          </span>
        </div>

        {/* Daily Basics: Steps, Distance, Calories Burnt & Sleep — flat hairline 2x2 grid */}
        <div className="card-surface overflow-hidden rounded-[20px]">
          <div className="grid grid-cols-2">
          {/* Steps */}
          <button
            type="button"
            onClick={() => navigate({ name: 'metric_detail', metric: 'steps' })}
            className="p-3.5 athletic-tile text-left border-0 bg-transparent cursor-pointer flex flex-col gap-1 transition"
            style={{ borderRight: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em]" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1"><Footprints size={12} style={{ color: 'var(--brand-sage)' }} /> Steps</span>
              {currentDay.steps !== null && <span className="tabular-nums">{stepGoalPct}%</span>}
            </div>
            <div className="text-[21px] font-bold tabular-nums leading-tight" style={{ color: 'var(--text-primary)' }}>
              {currentDay.steps !== null ? currentDay.steps.toLocaleString('en-IN') : '—'}
            </div>
            <div className="w-full h-[4px] rounded-full overflow-hidden mt-0.5" style={{ background: 'var(--track)' }}>
              <div className="h-full rounded-full" style={{ width: `${stepGoalPct}%`, background: 'var(--brand-sage)' }} />
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Goal 8,000 steps</div>
          </button>

          {/* Calories Burnt (Est.) */}
          <button
            type="button"
            onClick={() => navigate({ name: 'activities' })}
            className="p-3.5 athletic-tile text-left border-0 bg-transparent cursor-pointer flex flex-col gap-1 transition"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.05em]" style={{ color: 'var(--text-muted)' }}>
              <Flame size={12} style={{ color: 'var(--brand-terracotta)' }} /> Calories
            </div>
            <div className="text-[21px] font-bold tabular-nums leading-tight" style={{ color: 'var(--text-primary)' }}>
              {calEst.totalKcal !== null ? `${calEst.totalKcal.toLocaleString('en-IN')}` : '—'}
              {calEst.totalKcal !== null && <span className="text-[11px] font-medium ml-0.5" style={{ color: 'var(--text-muted)' }}>kcal</span>}
            </div>
            <div className="text-[10px] tabular-nums mt-auto" style={{ color: 'var(--text-secondary)' }}>
              {calEst.activeKcal !== null ? `${calEst.activeKcal} active · ${calEst.bmrKcal} rest` : 'Waiting for signal'}
            </div>
          </button>

          {/* Distance */}
          <button
            type="button"
            onClick={() => navigate({ name: 'activities' })}
            className="p-3.5 athletic-tile text-left border-0 bg-transparent cursor-pointer flex flex-col gap-1 transition"
            style={{ borderRight: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.05em]" style={{ color: 'var(--text-muted)' }}>
              <MapPin size={12} style={{ color: 'var(--brand-sand)' }} /> Distance
            </div>
            <div className="text-[21px] font-bold tabular-nums leading-tight" style={{ color: 'var(--text-primary)' }}>
              {formatDistanceFromSteps(currentDay.steps, state.unitSystem)}
            </div>
            <div className="text-[10px] mt-auto" style={{ color: 'var(--text-muted)' }}>
              Stride estimate
            </div>
          </button>

          {/* Sleep Pattern & Cycles */}
          <button
            type="button"
            onClick={() => navigate({ name: 'sleep' })}
            className="p-3.5 athletic-tile text-left border-0 bg-transparent cursor-pointer flex flex-col gap-1 transition"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em]" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1"><Moon size={12} style={{ color: 'var(--dosha-vata)' }} /> Sleep</span>
              <span className="tabular-nums">{sleepCycles.approxCycles} cyc</span>
            </div>
            <div className="text-[21px] font-bold tabular-nums leading-tight" style={{ color: 'var(--text-primary)' }}>
              {Math.floor(sleepMinsRounded / 60)}h {sleepMinsRounded % 60}m
            </div>
            <div className="flex w-full h-[6px] rounded-full overflow-hidden gap-[1px] mt-0.5" aria-hidden="true">
              {sleepCycles.segments.map((seg, i) => (
                <div
                  key={i}
                  style={{
                    flex: seg.durationMin,
                    background:
                      seg.phase === 'deep'
                        ? '#2E6258'
                        : seg.phase === 'light'
                        ? '#6FA287'
                        : seg.phase === 'rem_est'
                        ? '#D9B382'
                        : '#B86A54',
                  }}
                />
              ))}
            </div>
            <div className="text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {sleepCycles.bedLabel}–{sleepCycles.wakeLabel} · {sleepCycles.efficiencyPct}%
            </div>
          </button>
        </div>
        </div>

        {/* Hydration Card (moved from Trends, with live progress bar) */}
        {(() => {
          const hydrationGoalMl = 2500;
          const hydrationPct = Math.min(100, Math.round((state.hydrationMl / hydrationGoalMl) * 100));
          return (
            <div className="card-surface px-4 py-3.5 rounded-[18px] flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                    style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
                  >
                    <Droplets size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Hydration
                      </span>
                      <span
                        className="text-[10.5px] font-medium px-1.5 py-0.5 rounded-full"
                        style={{ background: 'var(--surface-inset)', color: 'var(--text-muted)' }}
                      >
                        Manual log
                      </span>
                    </div>
                    <div className="text-[12px] tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {(state.hydrationMl / 1000).toFixed(2)} L
                      </strong>{' '}
                      of 2.5 L anchor · {hydrationPct}%
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => logHydration(250)}
                  className="btn-outline-sage px-3 py-1.5 min-h-[34px] text-[12px] shrink-0"
                >
                  +250 ml
                </button>
              </div>
              <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${hydrationPct}%`, background: 'var(--brand-sage)' }}
                />
              </div>
            </div>
          );
        })()}
      </section>

      {/* ── SECTION 2: MY DAY (Outlook, Reminders, Sleep Plan & Ideas) ── */}
      <section aria-label="My Day" className="flex flex-col gap-3 pt-1">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[22px] font-semibold m-0 tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            My Day
          </h2>
          <button
            type="button"
            onClick={() => setQuickMenuOpen(true)}
            aria-label="Add to my day"
            className="w-[40px] h-[40px] rounded-[12px] flex items-center justify-center border-0 cursor-pointer transition active:scale-95"
            style={{
              background: 'var(--btn-plus-bg)',
              color: 'var(--btn-plus-ink)',
              boxShadow: '0 4px 12px rgba(31, 75, 67, 0.2)',
            }}
          >
            <Plus size={21} strokeWidth={2.2} />
          </button>
        </div>

      {/* Single-line Sunrise Gradient Daily Outlook Ribbon */}
      {state.todayConfig.showDailyOutlook && (
        <button
          type="button"
          onClick={() => navigate({ name: 'daily_outlook' })}
          className="w-full rounded-[14px] px-4 py-3 flex items-center justify-between border cursor-pointer text-left transition active:scale-[0.985]"
          style={{
            background: 'linear-gradient(96deg, #8F734B 0%, #416E5E 50%, #1F4B43 100%)',
            borderColor: 'rgba(255,255,255,0.14)',
            boxShadow: '0 6px 18px rgba(31, 75, 67, 0.18)',
            color: '#FAF7F2',
          }}
        >
          <div className="flex items-center gap-2.5">
            <Sun size={18} strokeWidth={1.9} className="opacity-95 shrink-0" />
            <span className="text-[14.5px] font-semibold tracking-[-0.01em]">Your Daily Outlook</span>
          </div>
          <ChevronRight size={17} strokeWidth={2.1} className="opacity-90" />
        </button>
      )}

     
      {/* Weekly Check-in Prompt when due */}
      {state.todayConfig.showWeeklyCheckInCard && (isCheckInDue || state.vikriti.status === 'still_learning') && (
        <button
          type="button"
          onClick={() => navigate({ name: 'weekly_checkin' })}
          className="card-surface p-4 flex items-center gap-3 text-left border cursor-pointer w-full"
          style={{ borderColor: 'var(--brand-sand)' }}
        >
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <CalendarCheck size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
              Weekly check-in {isCheckInDue ? 'due' : '· Still learning'}
            </div>
            <div className="text-[13px] mt-0.5" style={{ color: 'var(--text-primary)' }}>
              6 quick questions (under 2 min) to update Vikriti.
            </div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
      )}

      {/* Inline Interactive Reminders Checklist (from intern's UX, grounded in Daily Rhythm) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)' }}>
            Reminders
          </span>
          <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
            {routine.done}/{routine.total} done
          </span>
        </div>
        <div className="card-surface overflow-hidden">
          {todayRhythm?.items
            .filter((i) => i.section !== 'status')
            .slice(0, 4)
            .map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleRhythmItem('2026-12-19', item.id)}
                className="w-full px-4 py-3 flex items-center gap-3 text-left bg-transparent border-0 cursor-pointer transition hover:bg-white/[0.03]"
                style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition"
                  style={{
                    background: item.done ? 'var(--brand-deep)' : 'transparent',
                    border: item.done ? 'none' : '1.5px solid var(--border)',
                    color: '#F3EDE3',
                  }}
                >
                  {item.done && <Check size={12} strokeWidth={3.2} />}
                </span>
                <span
                  className={`flex-1 text-[13.5px] truncate ${item.done ? 'line-through opacity-60' : 'font-medium'}`}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.label}
                </span>
                <span className="text-[11px] tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {idx === 0 ? '9:00 AM' : idx === 1 ? '1:15 PM' : idx === 2 ? '2:30 PM' : '6:00 PM'}
                </span>
              </button>
            ))}
          <button
            type="button"
            onClick={() => navigate({ name: 'rhythm_log' })}
            className="w-full px-4 py-2.5 flex items-center justify-between bg-transparent border-0 cursor-pointer text-[12px] font-semibold"
            style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--brand-sage)' }}
          >
            <span>Open full Daily Rhythm log</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Tonight's Sleep Schedule (clean compact row inside My Day) */}
      <button
        type="button"
        onClick={() => navigate({ name: 'sleep' })}
        className="card-surface px-4 py-3 rounded-[16px] flex items-center justify-between gap-2 border-0 cursor-pointer text-left w-full"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
            style={{ background: 'var(--surface-inset)', color: '#5F93B0' }}
          >
            <Moon size={16} />
          </span>
          <div className="min-w-0">
            <div className="label-caps" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
              Tonight’s Sleep Plan
            </div>
            <div className="text-[13.5px] font-semibold tabular-nums truncate" style={{ color: 'var(--text-primary)' }}>
              {state.sleepTargetTime} bedtime → 06:45 wake
            </div>
          </div>
        </div>
        <span className="text-[11.5px] font-semibold shrink-0" style={{ color: 'var(--brand-sage)' }}>
          Edit ›
        </span>
      </button>

      {/* Gentle Wellness Suggestions — single structured divided card */}
      <div id="suggested-activities" className="flex flex-col gap-2 scroll-mt-4">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>
            Gentle ideas · Draft
          </span>
          <button
            type="button"
            onClick={() => openAsk({ label: 'Today suggestions', screenName: 'today' })}
            className="text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer"
            style={{ color: 'var(--brand-sage)' }}
          >
            Ask AI →
          </button>
        </div>
        <div className="card-surface overflow-hidden rounded-[18px]">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
              >
                <Wind size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold truncate">Nadi Shodhana Breathing</div>
                <div className="text-muted-arovia truncate">Gentle paced breathing · 3 min</div>
              </div>
            </div>
            <button
              type="button"
              onClick={openBreathing}
              className="btn-outline-sage px-3.5 py-1.5 min-h-[34px] shrink-0"
            >
              Start
            </button>
          </div>

          <div
            className="px-4 py-3 flex items-center justify-between gap-3"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                <Activity size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold truncate">Evening Unhurried Walk</div>
                <div className="text-muted-arovia truncate">Easy movement anchor · 20 min</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'live_activity' })}
              className="btn-outline-sage px-3.5 py-1.5 min-h-[34px] shrink-0"
              style={{ borderColor: 'var(--border)' }}
            >
              Live
            </button>
          </div>
        </div>
      </div>
      </section>

      {/* ── SECTION 3: CONTEXT & RHYTHM (Environment, Clock & Band Status) ── */}
      <section aria-label="Context and rhythm" className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
            Context &amp; Rhythm
          </span>
          <span className="text-[10.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Live environment &amp; fit
          </span>
        </div>

      {/* Seasonal Note (S32) — live location & weather */}
      {state.todayConfig.showSeasonalNote && (
        <button
          type="button"
          onClick={() => navigate({ name: 'seasonal_note' })}
          className="card-surface p-4 flex items-center gap-3 border-0 cursor-pointer text-left w-full"
        >
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <WeatherIcon kind={seasonalNote.conditionIcon} size={18} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
                Seasonal note · {seasonalNote.isLive ? 'Live' : 'Local'}
              </div>
              <span
                className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums shrink-0"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                {seasonalNote.weatherBadge}
              </span>
            </div>
            <div className="text-[14px] font-semibold mt-0.5 truncate" style={{ color: 'var(--text-primary)' }}>
              {seasonalNote.title}
            </div>
            <div className="text-muted-arovia leading-snug truncate">{seasonalNote.ambientSummary}</div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
      )}

      {/* Two Side-by-Side Monitor Tiles matching reference preview */}
      {state.todayConfig.showSignalAndPrakriti && (
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => navigate({ name: 'device' })}
            className="card-surface p-3 rounded-[16px] text-left cursor-pointer flex flex-col justify-between transition active:scale-[0.98]"
          >
            <div className="label-caps flex items-center justify-between" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
              <span>Signal &amp; Fit</span>
              <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="flex items-center gap-2 mt-2.5">
              <span
                className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                style={{
                  background: fitBad
                    ? 'var(--brand-pitta-bg)'
                    : isStale
                    ? 'var(--surface-inset)'
                    : 'var(--brand-green-bg)',
                  color: fitBad
                    ? 'var(--brand-terracotta)'
                    : isStale
                    ? 'var(--text-muted)'
                    : 'var(--brand-sage)',
                }}
              >
                {fitBad ? <TriangleAlert size={15} /> : isStale ? <WifiOff size={14} /> : <Check size={16} strokeWidth={2.6} />}
              </span>
              <div className="min-w-0">
                <div
                  className="text-[11.5px] font-bold uppercase truncate leading-tight"
                  style={{
                    color: fitBad
                      ? 'var(--brand-terracotta)'
                      : isStale
                      ? 'var(--text-muted)'
                      : 'var(--brand-sage)',
                  }}
                >
                  {fitBad ? 'LOOSE FIT' : isStale ? 'STALE SYNC' : 'GOOD FIT'}
                </div>
                <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {isStale
                    ? state.device.lastSyncLabel
                    : `${state.device.sensors.filter((s) => s.quality === 'good').length}/${state.device.sensors.length} Sensors`}
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'prakriti_result' })}
            className="card-surface p-3 rounded-[16px] text-left cursor-pointer flex flex-col justify-between transition active:scale-[0.98]"
          >
            <div className="label-caps flex items-center justify-between" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
              <span>Prakriti</span>
              <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="flex items-center gap-2 mt-2.5">
              <span
                className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 font-bold text-[12px] tracking-tight"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                {prakritiBadgeCode(state.prakriti.typeLabel)}
              </span>
              <div className="min-w-0">
                <div className="text-[11.5px] font-bold uppercase truncate leading-tight" style={{ color: 'var(--brand-sand)' }}>
                  {state.prakriti.typeLabel}
                </div>
                <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Quiz, {state.prakriti.takenLabel}
                </div>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Live 24-Hour Dosha Clock Mini-Banner (taps into Ayurveda Hub) */}
      <button
        type="button"
        onClick={() => navigate({ name: 'ayurveda_hub', tab: 'clock' })}
        className="card-surface px-3.5 py-2.5 rounded-[14px] flex items-center justify-between gap-2.5 border cursor-pointer text-left w-full transition active:scale-[0.99]"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-green-bg)', color: activeClock.colorVar }}
          >
            <Clock size={14} />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {activeClock.headline}
            </div>
            <div className="text-[11px] truncate tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {formatClockTime12h(nowMinutes)} · {formatRemainingDuration(clockInfo.remainingMin)} left
              {state.agniState ? ` · Agni: ${AGNI_PROFILES[state.agniState].title.split(' ')[0]}` : ''}
            </div>
          </div>
        </div>
        <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
      </button>
      </section>

      {/* Quick Action Sheet (+ button) */}
      {quickMenuOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center"
          style={{ background: 'rgba(0,0,0,0.58)' }}
          onClick={() => setQuickMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-[24px] p-5 pb-8 animate-sheet-up flex flex-col gap-2"
            style={{ background: 'var(--surface-sheet)', borderTop: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full self-center mb-1" style={{ background: 'var(--dash-off)' }} />
            <div className="flex items-center justify-between mb-2">
              <span className="label-caps">Add to My Day</span>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setQuickMenuOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border-0"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                <X size={18} />
              </button>
            </div>
            {[
              { label: 'Morning / Evening Check-in', sub: 'Short lifestyle, stress & digestion log', action: () => navigate({ name: 'daily_checkin' }) },
              { label: 'Log Meal (6 Tastes)', sub: 'Food diary, spice, dairy & caffeine', action: () => navigate({ name: 'food_diary' }) },
              { label: 'Start Live Activity', sub: 'Live heart rate view (PPG quality-gated)', action: () => navigate({ name: 'live_activity' }) },
              { label: 'Add Activity Manually', sub: 'Walk, yoga, pranayama, cycling', action: () => navigate({ name: 'add_activity' }) },
              { label: 'Daily Rhythm Log', sub: 'Dinacharya cues & notes', action: () => navigate({ name: 'rhythm_log' }) },
              { label: 'Weekly Vikriti Check-in', sub: '6 quick questions, under 2 min', action: () => navigate({ name: 'weekly_checkin' }) },
              { label: 'Sync Arovia Band', sub: `Last sync: ${state.device.lastSyncLabel}`, action: triggerSync },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setQuickMenuOpen(false);
                  item.action();
                }}
                className="card-inset p-3.5 flex items-center justify-between text-left border-0 cursor-pointer"
              >
                <div>
                  <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.label}
                  </div>
                  <div className="text-muted-arovia">{item.sub}</div>
                </div>
                <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
