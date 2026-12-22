import React from 'react';
import { CheckCircle2, Sparkles, Sun, Wind } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { ScreenHeader } from '../components/ui/Primitives';
import { computeRoutineCompletion, formatDeltaT } from '../lib/domain';

export const DailyOutlookScreen: React.FC = () => {
  const { bundle, currentDay, state, goBack, navigate, openAsk } = useArovia();
  const routine = computeRoutineCompletion(state.rhythmLogs['2026-12-19']);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Daily Outlook" onBack={goBack} />

      <div
        className="rounded-2xl p-5 flex flex-col gap-2"
        style={{
          background: 'linear-gradient(135deg, var(--brand-outlook-start), var(--brand-outlook-end))',
          color: '#FFFFFF',
        }}
      >
        <div className="label-caps flex items-center gap-1.5 opacity-90">
          <Sparkles size={13} />
          {currentDay.label} · {currentDay.dateShort}
        </div>
        <h2 className="text-[22px] font-bold m-0 leading-snug">
          Keep today gentle and steady.
        </h2>
        <p className="text-[14px] leading-relaxed m-0 opacity-95">
          {bundle.coachNote}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="card-surface p-3 flex flex-col gap-1">
          <span className="text-muted-arovia">Pulse</span>
          <span className="text-[19px] font-bold tabular-nums">{currentDay.restingHr ?? '—'} bpm</span>
        </div>
        <div className="card-surface p-3 flex flex-col gap-1">
          <span className="text-muted-arovia">Skin vs air</span>
          <span className="text-[19px] font-bold tabular-nums">
            {formatDeltaT(currentDay.deltaT, state.unitSystem)}
          </span>
        </div>
        <div className="card-surface p-3 flex flex-col gap-1">
          <span className="text-muted-arovia">Routine</span>
          <span className="text-[19px] font-bold tabular-nums">{routine.pct}%</span>
        </div>
      </div>

      <div className="card-surface p-4 flex flex-col gap-3">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          Three gentle focus ideas (Draft)
        </span>
        {[
          { Icon: Sun, title: 'Midday meal anchor', sub: 'Take an unhurried lunch break near your usual hour.' },
          { Icon: Wind, title: '3-minute slow exhale', sub: 'Reset between afternoon blocks.' },
          { Icon: CheckCircle2, title: 'Evening screen pause', sub: 'Dim screens 30 minutes before turning in.' },
        ].map(({ Icon, title, sub }) => (
          <div key={title} className="flex items-start gap-3">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--surface-inset)', color: 'var(--brand-sage)' }}
            >
              <Icon size={17} />
            </span>
            <div>
              <div className="text-[14px] font-semibold">{title}</div>
              <div className="text-muted-arovia">{sub}</div>
            </div>
          </div>
        ))}
      </div>


      <div className="card-accent p-4 flex flex-col gap-2.5">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Coach note</span>
        <p className="text-[13.5px] leading-[1.58] m-0">{bundle.coachNote}</p>
        <button type="button" className="btn-outline-sage self-start" onClick={() => openAsk({ label: `Coach note, ${currentDay.label}`, screenName: 'daily_outlook', dosha: 'vata' })}>Discuss with Ask</button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)' }}>Daily Logs &amp; Insights</span>
          <button type="button" onClick={() => navigate({ name: 'reports', period: 'weekly' })} className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer" style={{ color: 'var(--brand-sage)' }}>Weekly Report →</button>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { title: 'Morning / Evening', sub: state.eveningCheckIn ? `Stress ${state.eveningCheckIn.stress}/10` : 'Log check-in', route: { name: 'daily_checkin' as const } },
            { title: 'Food Diary', sub: `${state.foodLogs.length} meals · 6 tastes`, route: { name: 'food_diary' as const } },
            { title: 'Sleep (est.)', sub: '7h 18m · BMI270', route: { name: 'sleep' as const } },
            { title: 'Mood & Stress', sub: state.morningCheckIn ? state.morningCheckIn.mood : 'Check-in', route: { name: 'mood_wellness' as const } },
          ].map((tile) => (
            <button key={tile.title} type="button" onClick={() => navigate(tile.route)} className="card-surface p-3.5 text-left cursor-pointer flex flex-col gap-1 transition active:scale-[0.98]">
              <div className="flex items-center justify-between"><span className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>{tile.title}</span></div>
              <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>{tile.sub}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          className="btn-primary-sage flex-1"
          onClick={() => openAsk({ label: `Daily Outlook, ${currentDay.label}`, screenName: 'daily_outlook' })}
        >
          Discuss in Ask
        </button>
        <button
          type="button"
          className="btn-outline-sage"
          onClick={() => navigate({ name: 'rhythm_log' })}
        >
          Open Rhythm Log
        </button>
      </div>
    </div>
  );
};
