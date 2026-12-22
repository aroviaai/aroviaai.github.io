import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { ScreenHeader, ToggleSwitch } from '../components/ui/Primitives';
import type { EveningCheckIn, MorningCheckIn } from '../types/arovia';

const ScaleRow: React.FC<{
  label: string;
  value: number;
  max?: number;
  onChange: (n: number) => void;
  lowLabel?: string;
  highLabel?: string;
}> = ({ label, value, max = 5, onChange, lowLabel, highLabel }) => (
  <div className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between">
      <span className="text-[13.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
        {label}
      </span>
      <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
        {value}/{max}
      </span>
    </div>
    <div className="flex gap-1.5">
      {Array.from({ length: max }, (_, idx) => {
        const n = idx + 1;
        const active = n === value;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className="flex-1 h-9 rounded-xl text-[12.5px] font-bold border cursor-pointer transition tabular-nums"
            style={{
              background: active ? 'var(--brand-deep)' : 'var(--surface-inset)',
              borderColor: active ? 'var(--brand-deep)' : 'transparent',
              color: active ? '#F3EDE3' : 'var(--text-muted)',
            }}
          >
            {n}
          </button>
        );
      })}
    </div>
    {(lowLabel || highLabel) && (
      <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    )}
  </div>
);

export const DailyCheckInScreen: React.FC<{ initialPeriod?: 'morning' | 'evening' }> = ({
  initialPeriod = 'morning',
}) => {
  const { state, saveMorningCheckIn, saveEveningCheckIn, goBack } = useArovia();
  const [period, setPeriod] = useState<'morning' | 'evening'>(initialPeriod);

  const mInit = state.morningCheckIn;
  const [refreshed, setRefreshed] = useState(mInit?.refreshed ?? 4);
  const [sleepFeel, setSleepFeel] = useState(mInit?.sleepFeel ?? 4);
  const [wokeAtNight, setWokeAtNight] = useState(mInit?.wokeAtNight ?? false);
  const [energy, setEnergy] = useState(mInit?.energy ?? 4);
  const [mood, setMood] = useState<MorningCheckIn['mood']>(mInit?.mood ?? 'Calm');
  const [bodyState, setBodyState] = useState<MorningCheckIn['state']>(mInit?.state ?? 'Rested');

  const eInit = state.eveningCheckIn;
  const [stress, setStress] = useState(eInit?.stress ?? 4);
  const [anxiety, setAnxiety] = useState(eInit?.anxiety ?? 2);
  const [irritability, setIrritability] = useState(eInit?.irritability ?? 2);
  const [digestion, setDigestion] = useState<EveningCheckIn['digestion']>(eInit?.digestion ?? 'Comfortable');
  const [bloating, setBloating] = useState(eInit?.bloating ?? false);
  const [acidity, setAcidity] = useState(eInit?.acidity ?? false);
  const [bowels, setBowels] = useState<EveningCheckIn['bowels']>(eInit?.bowels ?? 'Regular');
  const [motivation, setMotivation] = useState(eInit?.motivation ?? 4);
  const [activeFeel, setActiveFeel] = useState(eInit?.activeFeel ?? 3);
  const [followedRoutine, setFollowedRoutine] = useState(eInit?.followedRoutine ?? true);
  const [notes, setNotes] = useState(eInit?.notes ?? '');

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Daily Check-in" onBack={goBack} />

      {/* Segmented Switch */}
      <div className="card-inset flex p-1 rounded-full">
        {(['morning', 'evening'] as const).map((p) => {
          const active = period === p;
          const Icon = p === 'morning' ? Sun : Moon;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className="relative flex-1 py-2 rounded-full text-[13px] font-bold border-0 cursor-pointer bg-transparent flex items-center justify-center gap-1.5"
              style={{ color: active ? '#F3EDE3' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="dailyCheckInPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <Icon size={14} className="relative z-10" />
              <span className="relative z-10 capitalize">{p}</span>
            </button>
          );
        })}
      </div>

      <div className="text-muted-arovia text-center">
        Short, skippable self-report — kept separate from wearable readings.
      </div>

      {period === 'morning' ? (
        <div className="flex flex-col gap-3">
          <div className="card-surface p-4 flex flex-col gap-4">
            <ScaleRow label="How refreshed do you feel?" value={refreshed} onChange={setRefreshed} lowLabel="Low" highLabel="Refreshed" />
            <ScaleRow label="How was your sleep?" value={sleepFeel} onChange={setSleepFeel} lowLabel="Restless" highLabel="Sound" />
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[13.5px] font-semibold">Woke up during the night?</span>
              <ToggleSwitch checked={wokeAtNight} onChange={() => setWokeAtNight((v) => !v)} ariaLabel="Woke during night" />
            </div>
            <ScaleRow label="Energy right now" value={energy} onChange={setEnergy} lowLabel="Sluggish" highLabel="Bright" />
          </div>

          <div className="card-surface p-4 flex flex-col gap-3">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Mood</span>
            <div className="flex flex-wrap gap-2">
              {(['Calm', 'Steady', 'Restless', 'Low', 'Focused'] as MorningCheckIn['mood'][]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`px-3.5 py-2 rounded-full text-[12.5px] font-semibold border cursor-pointer ${
                    mood === m ? 'pill-selected' : ''
                  }`}
                  style={{
                    background: mood === m ? undefined : 'var(--surface-inset)',
                    borderColor: 'transparent',
                    color: mood === m ? '#F3EDE3' : 'var(--text-primary)',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            <span className="label-caps pt-1" style={{ color: 'var(--brand-sand)' }}>Rested or tired?</span>
            <div className="grid grid-cols-3 gap-2">
              {(['Rested', 'Neutral', 'Tired'] as MorningCheckIn['state'][]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setBodyState(s)}
                  className={`py-2.5 rounded-xl text-[12.5px] font-semibold border cursor-pointer ${
                    bodyState === s ? 'pill-selected' : ''
                  }`}
                  style={{
                    background: bodyState === s ? undefined : 'var(--surface-inset)',
                    borderColor: 'transparent',
                    color: bodyState === s ? '#F3EDE3' : 'var(--text-primary)',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              saveMorningCheckIn({ refreshed, sleepFeel, wokeAtNight, energy, mood, state: bodyState });
              goBack();
            }}
            className="btn-primary-sage w-full"
          >
            Save morning check-in
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="card-surface p-4 flex flex-col gap-4">
            <div>
              <ScaleRow
                label="Perceived stress today"
                value={stress}
                max={10}
                onChange={setStress}
                lowLabel="Very calm"
                highLabel="High load"
              />
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                Self-reported emotional state (separate from AD5940 EDA, deferred to V1.5).
              </div>
            </div>
            <ScaleRow label="Anxiety or overthinking" value={anxiety} onChange={setAnxiety} lowLabel="None" highLabel="Frequent" />
            <ScaleRow label="Irritability or frustration" value={irritability} onChange={setIrritability} lowLabel="Calm" highLabel="High" />
          </div>

          <div className="card-surface p-4 flex flex-col gap-3">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Digestion &amp; Bowels</span>
            <div className="grid grid-cols-2 gap-2">
              {(['Comfortable', 'Irregular', 'Sharp / Acidic', 'Heavy / Slow'] as EveningCheckIn['digestion'][]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDigestion(d)}
                  className="py-2 px-2 rounded-xl text-[12px] font-semibold border cursor-pointer"
                  style={{
                    background: digestion === d ? 'var(--brand-deep)' : 'var(--surface-inset)',
                    borderColor: 'transparent',
                    color: digestion === d ? '#F3EDE3' : 'var(--text-primary)',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[13.5px] font-semibold">Bloating or gas?</span>
              <ToggleSwitch checked={bloating} onChange={() => setBloating((v) => !v)} ariaLabel="Bloating" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Acidity or heartburn?</span>
              <ToggleSwitch checked={acidity} onChange={() => setAcidity((v) => !v)} ariaLabel="Acidity" />
            </div>
            <span className="text-[13px] font-semibold pt-1">Bowel movement</span>
            <div className="grid grid-cols-2 gap-2">
              {(['Regular', 'Dry / Slow', 'Loose / Urgent', 'Heavy'] as EveningCheckIn['bowels'][]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBowels(b)}
                  className="py-2 px-2 rounded-xl text-[12px] font-semibold border cursor-pointer"
                  style={{
                    background: bowels === b ? 'var(--brand-deep)' : 'var(--surface-inset)',
                    borderColor: 'transparent',
                    color: bowels === b ? '#F3EDE3' : 'var(--text-primary)',
                  }}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div className="card-surface p-4 flex flex-col gap-3.5">
            <ScaleRow label="Motivation" value={motivation} onChange={setMotivation} />
            <ScaleRow label="How physically active today?" value={activeFeel} onChange={setActiveFeel} />
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Followed usual routine?</span>
              <ToggleSwitch checked={followedRoutine} onChange={() => setFollowedRoutine((v) => !v)} ariaLabel="Followed usual routine" />
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Optional note (travel, deadlines, weather)..."
              className="card-inset p-3 text-[13.5px] border outline-none resize-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              saveEveningCheckIn({
                stress,
                anxiety,
                irritability,
                digestion,
                bloating,
                acidity,
                bowels,
                motivation,
                activeFeel,
                followedRoutine,
                notes: notes.trim() || undefined,
              });
              goBack();
            }}
            className="btn-primary-sage w-full"
          >
            Save evening check-in
          </button>
        </div>
      )}
    </div>
  );
};
