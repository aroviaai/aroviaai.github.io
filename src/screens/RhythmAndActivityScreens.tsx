import React, { useEffect, useState } from 'react';
import { Check, Flame, Pause, Play, Search, Square, TriangleAlert, Vibrate, Waves } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  ACTIVITY_GROUPS,
  ACTIVITY_MODES,
  estimateActivityCalories,
  getActivityMode,
  INTENSITY_MULT,
  type ActivityGroup,
  type ActivityIntensity,
} from '../data/activityModes';
import { SportGlyph } from '../components/icons/SportIcons';
import { PPG_WAVEFORM_SNIPPETS } from '../data/simulationTelemetry';
import { DEV_MODE } from '../lib/devMode';
import { ScreenHeader } from '../components/ui/Primitives';
import { computeRoutineCompletion } from '../lib/domain';
import type { ActivityCategory } from '../types/arovia';

export const RhythmLogScreen: React.FC = () => {
  const { state, toggleRhythmItem, saveRhythmNotes, goBack } = useArovia();
  const dateKey = '2026-12-19';
  const log = state.rhythmLogs[dateKey];
  const [notes, setNotes] = useState(log?.notes ?? '');
  const routine = computeRoutineCompletion(log);

  const sections: { id: 'daytime' | 'nighttime' | 'status'; title: string }[] = [
    { id: 'daytime', title: 'Daytime anchors' },
    { id: 'nighttime', title: 'Nighttime wind-down' },
    { id: 'status', title: 'Status note' },
  ];

  const weekTicks = [
    { d: 'S', done: true },
    { d: 'M', done: true },
    { d: 'T', done: true },
    { d: 'W', done: false },
    { d: 'T', done: true },
    { d: 'F', done: true },
    { d: 'S', done: routine.pct >= 50 },
  ];

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Daily Rhythm" onBack={goBack} />

      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            This week · {routine.done}/{routine.total} today
          </span>
          <span className="text-muted-arovia">Saved {log?.savedAt ?? '—'}</span>
        </div>
        <div className="flex items-center justify-between">
          {weekTicks.map((t, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{
                  background: t.done ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                  color: t.done ? 'var(--brand-sage)' : 'var(--text-disabled)',
                }}
              >
                {t.done ? <Check size={15} strokeWidth={2.5} /> : '·'}
              </span>
              <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                {t.d}
              </span>
            </div>
          ))}
        </div>
      </div>

      {sections.map((sec) => {
        const items = log?.items.filter((i) => i.section === sec.id) ?? [];
        return (
          <div key={sec.id} className="card-surface px-4 py-2 flex flex-col">
            <span className="label-caps py-2" style={{ color: 'var(--brand-sand)' }}>
              {sec.title}
            </span>
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleRhythmItem(dateKey, item.id)}
                className="w-full py-3 flex items-center gap-3 text-left bg-transparent border-0 cursor-pointer"
                style={{ borderTop: idx === 0 ? '1px solid var(--border-subtle)' : '1px solid var(--border)' }}
              >
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition"
                  style={{
                    background: item.done ? 'var(--brand-deep)' : 'transparent',
                    border: item.done ? 'none' : '1.5px solid var(--border)',
                    color: '#F3EDE3',
                  }}
                >
                  {item.done && <Check size={14} strokeWidth={3} />}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.label}
                  </div>
                  <div className="text-muted-arovia">{item.detail}</div>
                </div>
              </button>
            ))}
          </div>
        );
      })}

      <div className="card-surface p-4 flex flex-col gap-2.5">
        <label htmlFor="rhythm-notes" className="label-caps">
          Daily notes
        </label>
        <textarea
          id="rhythm-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Meals, energy feel, weather comfort..."
          className="card-inset p-3 text-[14px] border outline-none resize-none"
          style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        />
        <button type="button" onClick={() => saveRhythmNotes(dateKey, notes)} className="btn-primary-sage w-full">
          Save rhythm log
        </button>
      </div>
    </div>
  );
};

export const LiveActivityScreen: React.FC<{ initialCategory?: ActivityCategory }> = ({
  initialCategory = 'walking',
}) => {
  const { state, addActivity, goBack, navigate, showToast } = useArovia();
  const [selectedCat, setSelectedCat] = useState<ActivityCategory>(initialCategory);
  const [groupFilter, setGroupFilter] = useState<ActivityGroup | 'all'>('all');
  const activeMode = getActivityMode(selectedCat);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hr, setHr] = useState(() => Math.round((activeMode.hrRange[0] + activeMode.hrRange[1]) / 2));
  const [waveTick, setWaveTick] = useState(0);
  const [hapticBlank, setHapticBlank] = useState(false);
  const fitBad = state.device.strapFit === 'rejected';

  useEffect(() => {
    if (!running && elapsedSec === 0) {
      setHr(Math.round((activeMode.hrRange[0] + activeMode.hrRange[1]) / 2));
    }
  }, [activeMode.hrRange, elapsedSec, running]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (!fitBad && !hapticBlank) {
        setHr((prev) => {
          const delta = Math.floor(Math.random() * 5) - 2;
          return Math.max(activeMode.hrRange[0] - 4, Math.min(activeMode.hrRange[1] + 6, prev + delta));
        });
      }
    }, 1000);
    const w = window.setInterval(() => setWaveTick((x) => x + 1), 160);
    return () => {
      window.clearInterval(t);
      window.clearInterval(w);
    };
  }, [activeMode.hrRange, fitBad, hapticBlank, running]);

  const triggerHapticCue = () => {
    if (navigator.vibrate) navigator.vibrate(140);
    setHapticBlank(true);
    showToast('VG1040003D haptic fired · PPG blanked 200 ms');
    window.setTimeout(() => setHapticBlank(false), 1200);
  };

  const baseWave = PPG_WAVEFORM_SNIPPETS.rest;
  const wavePoints = baseWave
    .map((_, i) => {
      const x = (i / Math.max(1, baseWave.length - 1)) * 280;
      const val =
        fitBad || hapticBlank || activeMode.waterNote
          ? 0.5
          : running
          ? baseWave[(i + waveTick) % baseWave.length]
          : 0.5;
      const y = 44 - val * 36;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const liveKcal = Math.round((elapsedSec / 60) * activeMode.kcalPerMin);
  const hrZone =
    hr < 105 ? 'Warm-up' : hr < 132 ? 'Aerobic' : hr < 155 ? 'Tempo' : 'Vigorous';
  const filteredModes =
    groupFilter === 'all' ? ACTIVITY_MODES : ACTIVITY_MODES.filter((m) => m.group === groupFilter);

  const finishAndSave = () => {
    setRunning(false);
    const dur = Math.max(1, Math.round(elapsedSec / 60));
    addActivity({
      title: activeMode.defaultTitle,
      category: activeMode.id,
      valueChip: `${dur}m`,
      chipTone: activeMode.chipTone,
      timeRange: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      durationMin: dur,
      avgHr: fitBad || activeMode.waterNote ? undefined : hr,
      caloriesEst: Math.max(liveKcal, estimateActivityCalories(activeMode.id, dur, 'moderate')),
      wornOn: 'left_wrist',
      dateOffset: 0,
    });
    navigate({ name: 'activities' });
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-16 h-full overflow-y-auto scroll-clean animate-fade-in">
      <ScreenHeader title={`Live · ${activeMode.shortLabel}`} onBack={goBack} />

      {/* Sport Mode Selector (shown while idle before starting) */}
      {elapsedSec === 0 && !running && (
        <div className="card-surface p-3 flex flex-col gap-2">
          <div className="flex gap-1 overflow-x-auto scroll-clean">
            {ACTIVITY_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border-0 cursor-pointer shrink-0"
                style={{
                  background: groupFilter === g.id ? 'var(--brand-deep)' : 'var(--surface-inset)',
                  color: groupFilter === g.id ? '#F3EDE3' : 'var(--text-muted)',
                }}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto scroll-clean pb-0.5">
            {filteredModes.map((m) => {
              const active = m.id === selectedCat;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedCat(m.id)}
                  className="px-2.5 py-2 rounded-xl border cursor-pointer shrink-0 flex items-center gap-1.5 text-[11.5px] font-semibold"
                  style={{
                    background: active ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                    borderColor: active ? 'var(--brand-sage)' : 'transparent',
                    color: active ? 'var(--brand-sage)' : 'var(--text-primary)',
                  }}
                >
                  <SportGlyph category={m.id} size={15} />
                  {m.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] px-0.5" style={{ color: 'var(--text-muted)' }}>
            {activeMode.doshaNote} · ~{activeMode.kcalPerMin} kcal/min est.
          </div>
        </div>
      )}

      {/* Swimming / Water Honesty Banner */}
      {activeMode.waterNote && (
        <div
          className="card-surface p-3 flex items-start gap-2.5 border text-[11.5px]"
          style={{ borderColor: 'var(--brand-sand)', background: 'var(--brand-amber-bg)' }}
        >
          <Waves size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--brand-sand)' }} />
          <span style={{ color: 'var(--brand-sand)' }}>
            Optical PPG is degraded underwater; final IP68 enclosure seal is still pending CAD validation. Timer &amp; lap estimate remain active.
          </span>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center py-2">
        {fitBad ? (
          <div
            className="card-surface p-4 flex items-center gap-3 border w-full"
            style={{ borderColor: 'var(--brand-terracotta)' }}
          >
            <TriangleAlert size={20} style={{ color: 'var(--brand-terracotta)' }} />
            <span className="text-[13px] text-left">
              Live optical pulse paused while strap fit is loose. Tighten one notch to resume PPG.
            </span>
          </div>
        ) : !running && elapsedSec === 0 ? (
          /* Reference #29 inspired glowing circular Arovia band HR gauge pre-start */
          <div className="relative w-[178px] h-[178px] flex items-center justify-center">
            <img
              src="/assets/cad/cad-fusion-iso.png"
              alt="Arovia Band"
              className="absolute inset-0 w-full h-full object-contain opacity-30 pointer-events-none scale-110"
            />
            <div
              className="w-[126px] h-[126px] rounded-full flex flex-col items-center justify-center border-2 relative z-10 backdrop-blur-sm"
              style={{
                background: 'radial-gradient(circle, rgba(95,147,176,0.22), rgba(20,25,28,0.55))',
                borderColor: activeMode.waterNote ? 'var(--brand-sand)' : '#5F93B0',
                boxShadow: '0 0 28px rgba(95,147,176,0.22)',
              }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: activeMode.waterNote ? 'var(--brand-sand)' : '#8BB8D0' }}>
                {activeMode.waterNote ? 'Water Gate' : 'Ready · Band'}
              </span>
              <span className="text-[36px] font-bold tabular-nums leading-none mt-1" style={{ color: '#FAF7F2' }}>
                {activeMode.waterNote ? '—' : hr}
              </span>
              <span className="text-[11px] tabular-nums mt-0.5" style={{ color: '#D7E0DC' }}>
                {state.device.batteryLevel}% batt
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              {activeMode.waterNote ? 'Underwater · HR paused' : `PPG (est.) · ${hrZone} Zone`}
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[76px] font-bold leading-none">
                {running && !activeMode.waterNote ? hr : '—'}
              </span>
              <span className="text-[18px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                bpm
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 w-full">
          <div className="card-inset px-4 py-3 rounded-2xl tabular-nums">
            <div className="label-caps mb-0.5" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
              Duration
            </div>
            <div className="text-[28px] font-bold leading-tight">{formatted}</div>
          </div>
          <div className="card-inset px-4 py-3 rounded-2xl tabular-nums">
            <div className="label-caps mb-0.5 flex items-center justify-center gap-1" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
              <Flame size={11} style={{ color: 'var(--brand-terracotta)' }} /> Burn (est.)
            </div>
            <div className="text-[28px] font-bold leading-tight">
              {liveKcal} <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>kcal</span>
            </div>
          </div>
        </div>

        {/* Live MAX86141 PPG Waveform Preview */}
        <div className="card-surface p-3.5 w-full flex flex-col gap-2">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {DEV_MODE ? 'MAX86141 Green PPG (Sim Trace)' : 'Live Heart Rate Waveform'}
            </span>
            <span
              className="font-bold"
              style={{
                color:
                  fitBad || hapticBlank || activeMode.waterNote
                    ? 'var(--brand-terracotta)'
                    : running
                    ? 'var(--brand-sage)'
                    : 'var(--text-muted)',
              }}
            >
              {fitBad ? 'LOOSE (<0.8 N)' : hapticBlank ? 'HAPTIC BLANK' : activeMode.waterNote ? 'WATER GATE' : running ? 'STREAMING' : 'READY'}
            </span>
          </div>
          <svg viewBox="0 0 280 50" className="w-full h-[46px]">
            <line x1="0" y1="26" x2="280" y2="26" stroke="var(--grid-stroke)" strokeDasharray="3 3" />
            <polyline
              fill="none"
              stroke={fitBad || hapticBlank || activeMode.waterNote ? 'var(--brand-terracotta)' : 'var(--brand-sage)'}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={wavePoints}
            />
          </svg>
          {DEV_MODE && (
            <button
              type="button"
              onClick={triggerHapticCue}
              className="btn-outline-sage min-h-[34px] py-1 text-[11.5px] self-center"
              style={{ borderColor: 'var(--border)' }}
            >
              <Vibrate size={13} />
              Test haptic blanking (200 ms)
            </button>
          )}
        </div>

        <div className="text-muted-arovia max-w-[280px] text-[11.5px]">
          Target HR {activeMode.hrRange[0]}–{activeMode.hrRange[1]} bpm.
          {state.device.locationLogsEnabled ? ' Optional phone GPS tagging enabled.' : ' Location tagging is off.'}
        </div>
      </div>

      <div className="flex gap-3">
        <button type="button" onClick={() => setRunning((r) => !r)} className="btn-primary-sage flex-1">
          {running ? <Pause size={18} /> : <Play size={18} />}
          {running ? 'Pause' : elapsedSec > 0 ? 'Resume' : `Start ${activeMode.shortLabel}`}
        </button>
        {elapsedSec > 0 && (
          <button type="button" onClick={finishAndSave} className="btn-outline-sage px-5">
            <Square size={15} />
            Save
          </button>
        )}
      </div>
    </div>
  );
};

export const AddActivityScreen: React.FC<{ initialCategory?: ActivityCategory }> = ({
  initialCategory = 'walking',
}) => {
  const { addActivity, goBack, state } = useArovia();
  const [groupFilter, setGroupFilter] = useState<ActivityGroup | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<ActivityCategory>(initialCategory);
  const [titleEdited, setTitleEdited] = useState(false);
  const [title, setTitle] = useState(() => getActivityMode(initialCategory).defaultTitle);
  const [duration, setDuration] = useState('35');
  const [intensity, setIntensity] = useState<ActivityIntensity>('moderate');
  const [metricVal, setMetricVal] = useState('');
  const [wornOn, setWornOn] = useState<'left_wrist' | 'right_wrist'>('left_wrist');
  const [notes, setNotes] = useState('');

  const activeMode = getActivityMode(category);
  const durNum = Math.max(1, Number(duration) || 20);
  const estKcal = estimateActivityCalories(category, durNum, intensity);
  const filteredModes = ACTIVITY_MODES.filter((m) => {
    const groupOk = groupFilter === 'all' || m.group === groupFilter;
    const q = searchQuery.trim().toLowerCase();
    const qOk = !q || m.label.toLowerCase().includes(q) || m.shortLabel.toLowerCase().includes(q) || m.id.includes(q);
    return groupOk && qOk;
  });

  const selectMode = (cat: ActivityCategory) => {
    setCategory(cat);
    if (!titleEdited) setTitle(getActivityMode(cat).defaultTitle);
    setMetricVal('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericMetric = Number(metricVal);
    addActivity({
      title: title.trim() || activeMode.defaultTitle,
      category,
      valueChip: `${durNum}m`,
      chipTone: activeMode.chipTone,
      timeRange: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      durationMin: durNum,
      caloriesEst: estKcal,
      intensity,
      distanceKm:
        activeMode.metricKind === 'distance' && Number.isFinite(numericMetric) && numericMetric > 0
          ? numericMetric
          : activeMode.metricKind === 'laps' && Number.isFinite(numericMetric) && numericMetric > 0
          ? Number(((numericMetric * 25) / 1000).toFixed(2))
          : undefined,
      laps: activeMode.metricKind === 'laps' && Number.isFinite(numericMetric) && numericMetric > 0 ? Math.round(numericMetric) : undefined,
      setsCount: activeMode.metricKind === 'sets' && Number.isFinite(numericMetric) && numericMetric > 0 ? Math.round(numericMetric) : undefined,
      gamesCount: activeMode.metricKind === 'games' && Number.isFinite(numericMetric) && numericMetric > 0 ? Math.round(numericMetric) : undefined,
      wornOn,
      locationTagged: state.device.locationLogsEnabled,
      notes: notes.trim() || undefined,
      dateOffset: 0,
    });
    goBack();
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Add Activity" onBack={goBack} />

      {/* Sport / Mode Picker */}
      <div className="card-surface p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="label-caps">Select Sport / Mode</span>
          <span className="text-[11px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
            {ACTIVITY_MODES.length} modes
          </span>
        </div>

        <div className="card-inset flex items-center gap-2 px-3 h-9 rounded-full">
          <Search size={14} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sports & workouts..."
            className="flex-1 bg-transparent border-0 outline-none text-[12.5px]"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <div className="flex gap-1 overflow-x-auto scroll-clean">
          {ACTIVITY_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold border-0 cursor-pointer shrink-0"
              style={{
                background: groupFilter === g.id ? 'var(--brand-deep)' : 'var(--surface-inset)',
                color: groupFilter === g.id ? '#F3EDE3' : 'var(--text-muted)',
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Searchable A–Z list — crisp flat hairline rows inspired by reference #26 */}
        <div className="flex flex-col max-h-[216px] overflow-y-auto scroll-clean rounded-xl border" style={{ borderColor: 'var(--border)' }}>
          {filteredModes.map((m, idx) => {
            const active = category === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => selectMode(m.id)}
                className="px-3 py-2.5 border-0 cursor-pointer flex items-center justify-between gap-2 text-left transition shrink-0"
                style={{
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                  background: active ? 'var(--brand-green-bg)' : 'transparent',
                  color: active ? 'var(--brand-sage)' : 'var(--text-primary)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SportGlyph category={m.id} size={19} />
                  <div className="text-[13px] font-semibold truncate">{m.label}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10.5px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {m.kcalPerMin} kcal/m
                  </span>
                  {active && <Check size={14} strokeWidth={3} />}
                </div>
              </button>
            );
          })}
          {filteredModes.length === 0 && (
            <div className="text-[12px] text-center py-4" style={{ color: 'var(--text-muted)' }}>
              No activities match “{searchQuery}”.
            </div>
          )}
        </div>

        <div className="card-inset px-3 py-2 text-[11.5px] flex items-center justify-between gap-2">
          <span className="truncate" style={{ color: 'var(--text-secondary)' }}>{activeMode.doshaNote}</span>
          <span className="font-bold shrink-0 tabular-nums" style={{ color: 'var(--brand-sand)' }}>~{estKcal} kcal</span>
        </div>
      </div>

      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="act-title" className="label-caps">Title</label>
          <input
            id="act-title"
            value={title}
            onChange={(e) => {
              setTitleEdited(true);
              setTitle(e.target.value);
            }}
            className="card-inset p-3 text-[14px] border outline-none"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="act-dur" className="label-caps">Duration (min)</label>
            <input
              id="act-dur"
              type="number"
              min={1}
              max={480}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="card-inset p-3 text-[14px] border outline-none tabular-nums"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          {activeMode.metricKind && activeMode.metricKind !== 'none' ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="act-metric" className="label-caps">{activeMode.metricPlaceholder}</label>
              <input
                id="act-metric"
                type="number"
                min={0}
                step={activeMode.metricKind === 'distance' ? '0.1' : '1'}
                value={metricVal}
                onChange={(e) => setMetricVal(e.target.value)}
                placeholder="Optional"
                className="card-inset p-3 text-[14px] border outline-none tabular-nums"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="label-caps">Intensity</span>
          <div className="grid grid-cols-3 gap-2">
            {(['easy', 'moderate', 'vigorous'] as ActivityIntensity[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setIntensity(lvl)}
                className={`py-2 rounded-xl text-[12px] font-semibold border cursor-pointer ${
                  intensity === lvl ? 'pill-selected' : ''
                }`}
                style={{
                  background: intensity === lvl ? undefined : 'var(--surface-inset)',
                  borderColor: 'transparent',
                  color: intensity === lvl ? undefined : 'var(--text-muted)',
                }}
              >
                {INTENSITY_MULT[lvl].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="label-caps">Band worn on</span>
          <div className="grid grid-cols-2 gap-2">
            {(['left_wrist', 'right_wrist'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWornOn(w)}
                className={`py-2.5 rounded-xl text-[13px] font-semibold border cursor-pointer ${
                  wornOn === w ? 'pill-selected' : ''
                }`}
                style={{
                  background: wornOn === w ? undefined : 'var(--surface-inset)',
                  borderColor: 'transparent',
                  color: wornOn === w ? undefined : 'var(--text-muted)',
                }}
              >
                {w === 'left_wrist' ? 'Left wrist' : 'Right wrist'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="act-notes" className="label-caps">Notes (optional)</label>
          <textarea
            id="act-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="card-inset p-3 text-[14px] border outline-none resize-none"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
        </div>
      </div>

      <button type="submit" className="btn-primary-sage w-full">
        Save {activeMode.label} (~{estKcal} kcal est.)
      </button>
    </form>
  );
};
