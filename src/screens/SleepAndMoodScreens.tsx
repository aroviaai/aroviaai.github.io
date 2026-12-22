import React, { useMemo, useState } from 'react';
import { Moon, Plus, ShieldCheck, Wind } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { createInitialSleepSnapshot } from '../data/blueprint';
import { buildEstimatedSleepCycles, type SleepCyclePhase } from '../lib/domain';
import { ScreenHeader } from '../components/ui/Primitives';

const PHASE_META: Record<SleepCyclePhase, { label: string; color: string; rowY: number }> = {
  awake: { label: 'Awake', color: '#B86A54', rowY: 12 },
  rem_est: { label: 'REM (est.)', color: '#D9B382', rowY: 38 },
  light: { label: 'Light', color: '#6FA287', rowY: 64 },
  deep: { label: 'Deep', color: '#2E6258', rowY: 90 },
};

export const SleepScreen: React.FC = () => {
  const { state, goBack, setSleepTargetTime, saveManualSleep, openAsk } = useArovia();
  const baseSleep = useMemo(() => createInitialSleepSnapshot(), []);
  const [logOpen, setLogOpen] = useState(false);
  const [bedTime, setBedTime] = useState(state.manualSleepOverride?.bedTime ?? '23:15');
  const [wakeTime, setWakeTime] = useState(state.manualSleepOverride?.wakeTime ?? '06:45');
  const [durationHours, setDurationHours] = useState(state.manualSleepOverride?.durationHours ?? 7.5);
  const [selectedSegIdx, setSelectedSegIdx] = useState<number | null>(null);

  const sleep = useMemo(() => {
    const weeklyHours = state.manualSleepOverride
      ? baseSleep.weeklyHours.map((w, i) => (i === 6 ? { ...w, hours: state.manualSleepOverride!.durationHours } : w))
      : baseSleep.weeklyHours;
    const valid = weeklyHours.filter((w) => w.hours !== null).map((w) => w.hours as number);
    const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
    const mins = state.manualSleepOverride
      ? Math.round(state.manualSleepOverride.durationHours * 60)
      : Math.round(baseSleep.durationHours * 60);
    return {
      ...baseSleep,
      durationLabel: `${Math.floor(mins / 60)}h ${mins % 60}m`,
      durationHours: state.manualSleepOverride?.durationHours ?? baseSleep.durationHours,
      bedTime: state.manualSleepOverride?.bedTime ?? baseSleep.bedTime,
      wakeTime: state.manualSleepOverride?.wakeTime ?? baseSleep.wakeTime,
      weeklyHours,
      avgHours: avg,
      minHours: valid.length ? Math.min(...valid) : 0,
      maxHours: valid.length ? Math.max(...valid) : 0,
    };
  }, [baseSleep, state.manualSleepOverride]);
  const maxHrs = 9.5;
  const cycles = useMemo(
    () => buildEstimatedSleepCycles(sleep.durationHours, sleep.bedTime),
    [sleep.durationHours, sleep.bedTime]
  );
  const activeSeg = selectedSegIdx !== null ? cycles.segments[selectedSegIdx] : null;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Sleep (Estimated)" onBack={goBack} />

      <div className="card-accent p-5 flex items-center justify-between gap-3">
        <div>
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Last night · BMI270 + PPG
          </span>
          <div className="text-[36px] font-bold tracking-[-0.03em] tabular-nums leading-tight mt-1">
            {sleep.durationLabel}
          </div>
          <div className="text-muted-arovia tabular-nums mt-0.5">
            {sleep.bedTime} → {sleep.wakeTime} · {sleep.regularityLabel}
          </div>
        </div>
        <span
          className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
          style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
        >
          <Moon size={22} />
        </span>
      </div>

      {/* Strict scientific honesty banner from Blueprint §11 */}
      <div className="card-surface p-3.5 text-muted-arovia">
        Estimated from wrist movement and optical pulse trends. Arovia V1 does <strong>not</strong> claim clinical sleep-stage detection (REM / Deep) without reference PSG validation.
      </div>

      {/* Reference #05 inspired 4 Sleep Performance Bars */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="label-caps">Sleep Drivers (est.)</span>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>vs 8h target</span>
        </div>
        {[
          { label: 'Hours vs Needed', pct: Math.min(100, Math.round((sleep.durationHours / 8) * 100)), color: 'var(--brand-sage)' },
          { label: 'Sleep Consistency', pct: 84, color: 'var(--brand-sage)' },
          { label: 'Sleep Efficiency', pct: cycles.efficiencyPct, color: '#5F93B0' },
          { label: 'Restlessness (low = calm)', pct: Math.min(40, Math.round((cycles.totals.awakeMin / cycles.totalMin) * 100)), color: 'var(--brand-sand)' },
        ].map((bar) => (
          <div key={bar.label} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11.5px] font-semibold tabular-nums">
              <span style={{ color: 'var(--text-secondary)' }}>{bar.label}</span>
              <span style={{ color: bar.color }}>{bar.pct}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${bar.pct}%`, background: bar.color }} />
            </div>
          </div>
        ))}
      </div>

      {/* Overnight Sleep Pattern & Cycle Hypnogram (Estimated) */}
      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Sleep Pattern &amp; Cycles (est.)
          </span>
          <span className="text-[11.5px] font-bold tabular-nums" style={{ color: 'var(--brand-sand)' }}>
            ~{cycles.approxCycles} cycles · {cycles.efficiencyPct}% eff.
          </span>
        </div>

        {/* Interactive SVG Stepped Hypnogram */}
        <svg viewBox="0 0 340 118" className="w-full h-[126px] select-none" aria-label="Estimated overnight sleep pattern timeline">
          {/* Horizontal guide lines + phase labels */}
          {(['awake', 'rem_est', 'light', 'deep'] as SleepCyclePhase[]).map((ph) => (
            <g key={ph}>
              <line x1="56" y1={PHASE_META[ph].rowY + 7} x2="334" y2={PHASE_META[ph].rowY + 7} stroke="var(--border-subtle)" strokeDasharray="3 3" strokeWidth="1" />
              <text x="0" y={PHASE_META[ph].rowY + 10.5} fontSize="9.5" fontWeight="600" fill="var(--text-muted)">
                {PHASE_META[ph].label}
              </text>
            </g>
          ))}

          {/* ~90-minute ultradian cycle dividers */}
          {Array.from({ length: Math.floor(cycles.totalMin / 90) }, (_, i) => {
            const x = 56 + (((i + 1) * 90) / cycles.totalMin) * 278;
            return (
              <line key={i} x1={x.toFixed(1)} y1="8" x2={x.toFixed(1)} y2="104" stroke="var(--border)" strokeWidth="0.8" strokeDasharray="2 3" />
            );
          })}

          {/* Sleep stage blocks */}
          {cycles.segments.map((seg, i) => {
            const x = 56 + (seg.startMin / cycles.totalMin) * 278;
            const w = Math.max(2, (seg.durationMin / cycles.totalMin) * 278);
            const meta = PHASE_META[seg.phase];
            const isSel = selectedSegIdx === i;
            return (
              <rect
                key={i}
                x={x.toFixed(1)}
                y={meta.rowY}
                width={w.toFixed(1)}
                height={isSel ? 17 : 14}
                rx="3.5"
                fill={meta.color}
                opacity={selectedSegIdx === null || isSel ? 0.96 : 0.45}
                className="cursor-pointer transition-opacity"
                onClick={() => setSelectedSegIdx(isSel ? null : i)}
              />
            );
          })}

          {/* Axis Bed → Mid → Wake */}
          <text x="56" y="116" fontSize="9" fontWeight="600" fill="var(--text-muted)">{cycles.bedLabel}</text>
          <text x="195" y="116" textAnchor="middle" fontSize="9" fill="var(--text-muted)">~90m cycles</text>
          <text x="334" y="116" textAnchor="end" fontSize="9" fontWeight="600" fill="var(--text-muted)">{cycles.wakeLabel}</text>
        </svg>

        {activeSeg && (
          <div className="card-inset px-3 py-2 text-[12px] flex items-center justify-between">
            <span className="font-semibold" style={{ color: PHASE_META[activeSeg.phase].color }}>
              {PHASE_META[activeSeg.phase].label} · {activeSeg.durationMin}m
            </span>
            <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {activeSeg.startLabel} → {activeSeg.endLabel}
            </span>
          </div>
        )}

        {/* Stacked Summary Bar */}
        <div className="flex w-full h-2.5 rounded-full overflow-hidden gap-[1.5px]">
          <div style={{ width: `${(cycles.totals.deepMin / cycles.totalMin) * 100}%`, background: PHASE_META.deep.color }} />
          <div style={{ width: `${(cycles.totals.lightMin / cycles.totalMin) * 100}%`, background: PHASE_META.light.color }} />
          <div style={{ width: `${(cycles.totals.remMin / cycles.totalMin) * 100}%`, background: PHASE_META.rem_est.color }} />
          <div style={{ width: `${(cycles.totals.awakeMin / cycles.totalMin) * 100}%`, background: PHASE_META.awake.color }} />
        </div>

        {/* 4 Breakdown Pills */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {[
            { label: 'Deep', min: cycles.totals.deepMin, color: PHASE_META.deep.color },
            { label: 'Light', min: cycles.totals.lightMin, color: PHASE_META.light.color },
            { label: 'REM*', min: cycles.totals.remMin, color: PHASE_META.rem_est.color },
            { label: 'Awake', min: cycles.totals.awakeMin, color: PHASE_META.awake.color },
          ].map((item) => (
            <div key={item.label} className="card-inset py-2 px-1 rounded-xl flex flex-col gap-0.5">
              <span className="text-[10px] font-bold" style={{ color: item.color }}>{item.label}</span>
              <span className="text-[12px] font-bold tabular-nums">{item.min}m</span>
              <span className="text-[9.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {Math.round((item.min / cycles.totalMin) * 100)}%
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          <span>Tap any block to inspect interval</span>
          <span>Latency est. {cycles.onsetLatencyMin}m</span>
        </div>
      </div>

      {/* Weekly Sleep Bars with Wednesday gap left empty! */}
      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="label-caps">Weekly duration</span>
          <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
            Avg {sleep.avgHours.toFixed(1)}h · {sleep.minHours.toFixed(1)}–{sleep.maxHours.toFixed(1)}h
          </span>
        </div>
        <div className="flex items-end justify-between gap-2 h-[120px] pt-2">
          {sleep.weeklyHours.map((item, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              {item.hours !== null ? (
                <>
                  <span className="text-[10.5px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {item.hours.toFixed(1)}
                  </span>
                  <div
                    className="w-full max-w-[26px] rounded-t-lg transition-all"
                    style={{
                      height: `${(item.hours / maxHrs) * 84}px`,
                      background: i === 6 ? 'var(--brand-deep)' : 'var(--brand-sage-soft)',
                    }}
                  />
                </>
              ) : (
                <div
                  className="w-full max-w-[26px] h-[52px] rounded-lg border border-dashed flex items-center justify-center text-[9.5px]"
                  style={{ borderColor: 'var(--dash-off)', color: 'var(--text-muted)' }}
                >
                  —
                </div>
              )}
              <span className="text-[11.5px] font-semibold" style={{ color: i === 6 ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {item.day}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Overnight Signals */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="card-surface p-3.5">
          <div className="text-muted-arovia">Overnight RHR</div>
          <div className="text-[22px] font-bold tabular-nums mt-0.5">{sleep.overnightRhr} bpm</div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-muted-arovia">Overnight PRV / HRV</div>
          <div className="text-[22px] font-bold tabular-nums mt-0.5">{sleep.overnightHrv} ms</div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-muted-arovia">Sleep movement</div>
          <div className="text-[22px] font-bold tabular-nums mt-0.5">{sleep.movementEvents} bursts</div>
        </div>
        <div className="card-surface p-3.5">
          <div className="text-muted-arovia">Skin temp trend</div>
          <div className="text-[15px] font-bold mt-1">{sleep.overnightSkinDelta}</div>
        </div>
      </div>

      {/* Bedtime Target + Manual Sleep Entry */}
      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[14px] font-semibold">Bedtime reminder</div>
            <div className="text-muted-arovia">Supports circadian regularity</div>
          </div>
          <input
            type="time"
            value={state.sleepTargetTime}
            onChange={(e) => setSleepTargetTime(e.target.value)}
            className="card-inset px-2.5 h-9 text-[13px] font-semibold tabular-nums border outline-none"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
        </div>
        <button
          type="button"
          onClick={() => setLogOpen((v) => !v)}
          className="btn-outline-sage min-h-[36px] text-[12px] self-start"
          style={{ borderColor: 'var(--border)' }}
        >
          <Plus size={13} />
          {logOpen ? 'Hide manual log' : 'Log last night manually'}
        </button>
        {logOpen && (
          <div className="card-inset p-3 flex flex-col gap-2.5 text-[12px]">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span>Bedtime</span>
                <input type="time" value={bedTime} onChange={(e) => setBedTime(e.target.value)} className="card-surface px-2 h-9 border" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
              </label>
              <label className="flex flex-col gap-1">
                <span>Wake time</span>
                <input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="card-surface px-2 h-9 border" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <div className="flex justify-between"><span>Duration</span><strong>{durationHours.toFixed(1)} h</strong></div>
              <input type="range" min={3} max={11} step={0.25} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} className="accent-[#6FA287]" />
            </label>
            <button
              type="button"
              className="btn-primary-sage min-h-[40px] text-[13px]"
              onClick={() => {
                saveManualSleep({ durationHours, bedTime, wakeTime });
                setLogOpen(false);
              }}
            >
              Save manual sleep entry
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        className="btn-outline-sage w-full"
        onClick={() => openAsk({ label: 'Sleep summary', screenName: 'sleep', prefillPrompt: 'How was my sleep this week?' })}
      >
        Ask about my sleep
      </button>
    </div>
  );
};

export const MoodWellnessScreen: React.FC = () => {
  const { state, navigate, openBreathing, goBack } = useArovia();
  const ev = state.eveningCheckIn;
  const mo = state.morningCheckIn;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Mood & Stress" onBack={goBack} />

      {/* Two-column separation required by Blueprint §13 */}
      <div className="card-accent p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          Self-reported emotional state
        </span>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="card-inset p-3 text-center">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Stress</div>
            <div className="text-[22px] font-bold tabular-nums">{ev?.stress ?? '—'}/10</div>
          </div>
          <div className="card-inset p-3 text-center">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Anxiety</div>
            <div className="text-[22px] font-bold tabular-nums">{ev?.anxiety ?? '—'}/5</div>
          </div>
          <div className="card-inset p-3 text-center">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Irritability</div>
            <div className="text-[22px] font-bold tabular-nums">{ev?.irritability ?? '—'}/5</div>
          </div>
        </div>
        <div className="text-muted-arovia pt-1">
          Morning mood: <strong>{mo?.mood ?? '—'}</strong> · Evening motivation: <strong>{ev?.motivation ?? '—'}/5</strong>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'daily_checkin', period: 'evening' })}
          className="btn-outline-sage self-start mt-1"
        >
          Update evening check-in
        </button>
      </div>

      {/* Explicit Physiological Arousal Roadmap Card */}
      <div className="card-surface p-4 flex items-start gap-3">
        <span
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
        >
          <ShieldCheck size={18} />
        </span>
        <div>
          <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
            Physiological arousal (AD5940 EDA) · V1.5
          </div>
          <p className="text-muted-arovia m-0 mt-1">
            Kept separate from emotional self-reports. AD5940 skin-conductance sensing is deferred until electrical safety, electrode design, and validation complete. EDA never identifies anxiety or anger alone.
          </p>
        </div>
      </div>

      {/* Breathing Reset */}
      <div className="card-surface p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
          >
            <Wind size={19} />
          </span>
          <div className="min-w-0">
            <div className="text-[14.5px] font-semibold truncate">Nadi Shodhana Reset</div>
            <div className="text-muted-arovia">Guided calm breathing · 2–6 min</div>
          </div>
        </div>
        <button type="button" onClick={openBreathing} className="btn-primary-sage px-4 min-h-[40px] text-[13px] shrink-0">
          Start
        </button>
      </div>

      {ev?.notes && (
        <div className="card-surface p-4">
          <div className="label-caps mb-1" style={{ color: 'var(--brand-sage)' }}>Latest journal note</div>
          <p className="text-[13.5px] m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            “{ev.notes}”
          </p>
        </div>
      )}
    </div>
  );
};
