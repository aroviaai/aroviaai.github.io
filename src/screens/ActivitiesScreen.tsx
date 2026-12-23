
import React, { useState } from 'react';
import {
  ChevronRight,
  Plus,
  Thermometer,
  Timer,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { DEV_MODE } from '../lib/devMode';
import { SportGlyph } from '../components/icons/SportIcons';
import { ACTIVITY_MODES, estimateActivityCalories, getActivityMode } from '../data/activityModes';
import { estimateCaloriesFromSteps, formatDeltaT, formatDistanceFromSteps, formatTemp } from '../lib/domain';
import type { ActivityCategory } from '../types/arovia';

// Keep clean deletion inside ActivityDetailScreen rather than cluttering rows with trash icons.

export const ActivityModeIcon: React.FC<{ category: ActivityCategory; size?: number }> = ({ category, size = 18 }) => (
  <SportGlyph category={category} size={size} />
);

function addMinutesToTime(startHHMM: string, minutes: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(startHHMM.trim());
  if (!m) return '';
  const total = Number(m[1]) * 60 + Number(m[2]) + minutes;
  const hh = String(Math.floor((total / 60) % 24)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const ActivitiesScreen: React.FC = () => {
  const { state, currentDay, navigate } = useArovia();
  const [catFilter, setCatFilter] = useState<'all' | ActivityCategory>('all');

  const todayAll = state.activities.filter((a) => a.dateOffset === state.selectedDateOffset);
  const dayActivities = todayAll.filter((a) => catFilter === 'all' || a.category === catFilter);
  const totalMin = todayAll.reduce((s, a) => s + a.durationMin, 0);

  // Sum non-walking session calories separately to avoid double-counting step calories
  const sessionKcalExtra = todayAll
    .filter((a) => a.category !== 'walking')
    .reduce((s, a) => s + (a.caloriesEst ?? estimateActivityCalories(a.category, a.durationMin, a.intensity)), 0);
  const baseCal = estimateCaloriesFromSteps(currentDay.steps, 0);
  const activeKcal = baseCal.activeKcal !== null ? baseCal.activeKcal + sessionKcalExtra : null;
  const totalKcal = activeKcal !== null ? baseCal.bmrKcal + activeKcal : null;
  const stepGoalPct = currentDay.steps !== null ? Math.min(100, Math.round((currentDay.steps / 8000) * 100)) : 0;

  const quickStartModes = ACTIVITY_MODES.filter((m) =>
    ['running', 'cycling', 'swimming', 'weightlifting', 'badminton', 'cricket', 'football', 'yoga'].includes(m.id)
  );
  const usedCats = Array.from(new Set(todayAll.map((a) => a.category)));
  const defaultCats: ActivityCategory[] = ['walking', 'running', 'swimming', 'weightlifting', 'badminton'];
  const filterCats: Array<'all' | ActivityCategory> = [
    'all',
    ...Array.from(new Set<ActivityCategory>([...usedCats, ...defaultCats])).slice(0, 6),
  ];

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-36 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="font-editorial text-[30px] font-normal m-0 tracking-[-0.02em] leading-none" style={{ color: 'var(--text-primary)' }}>
          Activities
        </h1>
        <p className="text-[13px] m-0 tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {currentDay.steps !== null
            ? `${currentDay.steps.toLocaleString('en-IN')} steps · ${formatDistanceFromSteps(currentDay.steps, state.unitSystem)} · ${totalMin}m logged`
            : 'Track your sports, workouts & daily movement.'}
        </p>
      </div>

      {/* Step Count & Daily Movement Summary — flat WHOOP-style hairline triad */}
      <div className="card-surface overflow-hidden rounded-[14px]">
        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--text-muted)' }}>
                Step Count
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                <span className="text-[28px] font-bold leading-none tracking-[-0.025em]">
                  {currentDay.steps !== null ? currentDay.steps.toLocaleString('en-IN') : '—'}
                </span>
                <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  / 8,000
                </span>
              </div>
            </div>
            <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
              {currentDay.steps !== null ? `${stepGoalPct}%` : 'No data'}
            </span>
          </div>

          <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${stepGoalPct}%`, background: 'var(--brand-sage)' }} />
          </div>
        </div>

        <div className="grid grid-cols-3" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="py-2.5 px-3 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--text-muted)' }}>
              Distance
            </div>
            <div className="text-[14px] font-bold tabular-nums mt-0.5">
              {formatDistanceFromSteps(currentDay.steps, state.unitSystem)}
            </div>
          </div>
          <div className="py-2.5 px-3 text-center" style={{ borderLeft: '1px solid var(--border)', borderRight: '1px solid var(--border)' }}>
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--text-muted)' }}>
              Active
            </div>
            <div className="text-[14px] font-bold tabular-nums mt-0.5">
              {activeKcal !== null ? `${activeKcal} kcal` : '—'}
            </div>
          </div>
          <div className="py-2.5 px-3 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--text-muted)' }}>
              Total est.
            </div>
            <div className="text-[14px] font-bold tabular-nums mt-0.5">
              {totalKcal !== null ? totalKcal.toLocaleString('en-IN') : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Clean 2-Column Athletic Sport Shortcuts — no ATM grid lines, no random colored dots */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="label-caps m-0" style={{ color: 'var(--text-muted)' }}>
            Start Activity
          </h2>
          <button
            type="button"
            onClick={() => navigate({ name: 'add_activity' })}
            className="flex items-center gap-0.5 text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer p-0"
            style={{ color: 'var(--text-secondary)' }}
          >
            All {ACTIVITY_MODES.length}
            <ChevronRight size={13} style={{ opacity: 0.65 }} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {quickStartModes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => navigate({ name: 'live_activity', category: mode.id })}
              className="card-surface athletic-tile px-3.5 py-3 flex items-center gap-2.5 text-left cursor-pointer transition active:scale-[0.985]"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="flex items-center justify-center shrink-0" style={{ color: 'var(--text-secondary)' }}>
                <SportGlyph category={mode.id} size={19} />
              </span>
              <span className="text-[13px] font-semibold tracking-[-0.01em] truncate flex-1">
                {mode.shortLabel === 'Weights' ? 'Weightlifting' : mode.label.split(' / ')[0]}
              </span>
              <ChevronRight size={13} style={{ color: 'var(--text-disabled)' }} className="shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Clean Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto scroll-clean pt-1">
        {filterCats.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className="px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer shrink-0 whitespace-nowrap transition"
            style={{
              background: catFilter === cat ? 'var(--brand-deep)' : 'transparent',
              borderColor: catFilter === cat ? 'var(--brand-deep)' : 'var(--border)',
              color: catFilter === cat ? '#F4F1EB' : 'var(--text-muted)',
            }}
          >
            {cat === 'all' ? 'All' : getActivityMode(cat).shortLabel}
          </button>
        ))}
      </div>

      {/* Today's Activities — refined calm mineral readout rows (no candy bricks, no cluttered row trash icons) */}
      <div className="card-surface overflow-hidden rounded-[14px]">
        <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="label-caps m-0" style={{ color: 'var(--text-primary)' }}>
            Today’s Activities
          </h2>
          <button
            type="button"
            aria-label="Expand trends"
            onClick={() => navigate({ name: 'trends', metric: 'delta_t' })}
            className="text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer flex items-center gap-0.5 p-0"
            style={{ color: 'var(--text-muted)' }}
          >
            Trends
            <ChevronRight size={13} />
          </button>
        </div>

        {/* Skin vs Air */}
        <button
          type="button"
          onClick={() => navigate({ name: 'trends', metric: 'delta_t' })}
          className="athletic-tile px-3.5 py-3 flex items-center gap-3 border-0 bg-transparent cursor-pointer text-left w-full transition"
        >
          <span
            className="w-[74px] h-[34px] rounded-[8px] flex items-center justify-center gap-1 font-semibold text-[12px] tabular-nums shrink-0 border"
            style={{
              background: 'var(--surface-inset)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)',
            }}
          >
            <span className="w-[2.5px] h-3.5 rounded-full shrink-0" style={{ background: 'var(--brand-sage)' }} aria-hidden="true" />
            <Thermometer size={12} strokeWidth={1.9} style={{ opacity: 0.7 }} />
            <span>{formatDeltaT(currentDay.deltaT, state.unitSystem)}</span>
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
              Skin vs air
            </div>
            <div className="text-[11px] leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {DEV_MODE ? 'TMP119 − SHT45' : 'Wrist vs room air'}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex flex-col items-end leading-[1.25] text-[10.5px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
              <span>{formatTemp(currentDay.skinTemp, state.unitSystem)}</span>
              <span>{formatTemp(currentDay.ambientTemp, state.unitSystem)}</span>
            </div>
            <ChevronRight size={14} style={{ color: 'var(--text-disabled)' }} />
          </div>
        </button>

        {/* Logged Movement & Sports Activities */}
        {dayActivities.length > 0 ? (
          dayActivities.map((act) => {
            const endTime = addMinutesToTime(act.timeRange, act.durationMin);
            const accentTick =
              act.chipTone === 'terracotta'
                ? 'var(--brand-terracotta)'
                : act.chipTone === 'sand'
                ? 'var(--brand-sand)'
                : 'var(--brand-sage)';
            const estKcal = act.caloriesEst ?? estimateActivityCalories(act.category, act.durationMin, act.intensity);
            const detailTag = act.laps
              ? `${act.laps} laps`
              : act.setsCount
              ? `${act.setsCount} sets`
              : act.gamesCount
              ? `${act.gamesCount} games`
              : act.distanceKm
              ? `${state.unitSystem === 'imperial' ? `${(act.distanceKm * 0.621371).toFixed(1)} mi` : `${act.distanceKm.toFixed(1)} km`}`
              : act.avgHr
              ? `${act.avgHr} bpm`
              : null;

            return (
              <button
                key={act.id}
                type="button"
                onClick={() => navigate({ name: 'activity_detail', activityId: act.id })}
                className="athletic-tile px-3.5 py-3 flex items-center gap-3 border-0 bg-transparent cursor-pointer text-left w-full transition"
                style={{ borderTop: '1px solid var(--border-subtle)' }}
              >
                <span
                  className="w-[74px] h-[34px] rounded-[8px] flex items-center justify-center gap-1.5 font-semibold text-[12px] tabular-nums shrink-0 border"
                  style={{
                    background: 'var(--surface-inset)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="w-[2.5px] h-3.5 rounded-full shrink-0" style={{ background: accentTick }} aria-hidden="true" />
                  <SportGlyph category={act.category} size={14} />
                  <span>{act.valueChip}</span>
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
                    {act.title}
                  </div>
                  <div className="text-[11px] leading-tight truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {detailTag ? `${detailTag}` : getActivityMode(act.category).shortLabel}
                    {act.intensity ? ` · ${act.intensity}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex flex-col items-end leading-[1.25] text-[10.5px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    <span>{act.timeRange}–{endTime || `${act.durationMin}m`}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{estKcal} kcal</span>
                  </div>
                  <ChevronRight size={14} style={{ color: 'var(--text-disabled)' }} />
                </div>
              </button>
            );
          })
        ) : (
          <div className="px-4 py-5 text-muted-arovia text-center" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            No {catFilter === 'all' ? '' : `${getActivityMode(catFilter).label.toLowerCase()} `}sessions logged for {currentDay.label}.
          </div>
        )}

        {/* Quiet Split Action Footer */}
        <div className="grid grid-cols-2" style={{ borderTop: '1px solid var(--border)' }}>
          <button
            type="button"
            onClick={() => navigate({ name: 'add_activity' })}
            className="athletic-tile h-[44px] bg-transparent border-0 cursor-pointer flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition"
            style={{ color: 'var(--text-primary)', borderRight: '1px solid var(--border)' }}
          >
            <Plus size={14} strokeWidth={2} />
            <span>Log Activity</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'live_activity' })}
            className="athletic-tile h-[44px] bg-transparent border-0 cursor-pointer flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition"
            style={{ color: 'var(--text-primary)' }}
          >
            <Timer size={14} strokeWidth={1.9} />
            <span>Start Live</span>
          </button>
        </div>
      </div>
    </div>
  );
};

