import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Pause, Play, X } from 'lucide-react';

interface BreathingModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: (minutes: number) => void;
}

const PHASES = [
  { label: 'Inhale gently', sub: 'Left nostril · calm', seconds: 4, scale: 1.24 },
  { label: 'Soft pause', sub: 'Keep shoulders relaxed', seconds: 2, scale: 1.24 },
  { label: 'Exhale slowly', sub: 'Right nostril · unhurried', seconds: 6, scale: 0.88 },
];

export const BreathingModal: React.FC<BreathingModalProps> = ({ open, onClose, onComplete }) => {
  const [durationMin, setDurationMin] = useState(3);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const totalSec = durationMin * 60;
  const cycleLen = PHASES.reduce((s, p) => s + p.seconds, 0);

  useEffect(() => {
    if (!open) {
      setRunning(false);
      setElapsedSec(0);
    }
  }, [open]);

  useEffect(() => {
    if (!running || !open) return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= totalSec) {
          setRunning(false);
          return totalSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, open, totalSec]);

  const phaseOffset = elapsedSec % cycleLen;
  let acc = 0;
  let activePhase = PHASES[0];
  let phaseSecLeft = PHASES[0].seconds;
  for (const p of PHASES) {
    if (phaseOffset < acc + p.seconds) {
      activePhase = p;
      phaseSecLeft = acc + p.seconds - phaseOffset;
      break;
    }
    acc += p.seconds;
  }

  const remaining = Math.max(0, totalSec - elapsedSec);
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const finished = elapsedSec >= totalSec;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="breath-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0 z-50 flex items-end justify-center"
          style={{ background: 'rgba(6, 9, 11, 0.72)', backdropFilter: 'blur(8px)' }}
          onClick={onClose}
        >
          <motion.div
            key="breath-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="w-full rounded-t-[28px] px-5 pt-4 pb-8 flex flex-col gap-5"
            style={{
              background: 'var(--surface-sheet)',
              borderTop: '1px solid var(--border)',
              boxShadow: '0 -24px 60px rgba(0,0,0,0.5)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full self-center" style={{ background: 'var(--dash-off)' }} />

            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                  Guided breathing · Draft
                </div>
                <h2 className="text-[20px] font-bold m-0 mt-0.5">Nadi Shodhana</h2>
                <div className="text-muted-arovia">Gentle alternate-nostril pacing · general wellness</div>
              </div>
              <button
                type="button"
                aria-label="Close breathing guide"
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center border-0 cursor-pointer"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Duration chips */}
            {!running && elapsedSec === 0 && (
              <div className="flex gap-2 justify-center">
                {[2, 3, 6].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMin(m)}
                    className={`px-4 py-1.5 rounded-full text-[12.5px] font-semibold border cursor-pointer ${
                      durationMin === m ? 'pill-selected' : ''
                    }`}
                    style={{
                      background: durationMin === m ? undefined : 'var(--surface-inset)',
                      borderColor: 'transparent',
                      color: durationMin === m ? '#FFFFFF' : 'var(--text-muted)',
                    }}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            )}

            {/* Animated Breathing Orb */}
            <div className="flex flex-col items-center justify-center py-6 relative">
              <motion.div
                animate={{
                  scale: running ? activePhase.scale : 1,
                  opacity: running ? 0.92 : 0.72,
                }}
                transition={{ duration: running ? activePhase.seconds : 0.4, ease: 'easeInOut' }}
                className="w-36 h-36 rounded-full flex flex-col items-center justify-center text-center"
                style={{
                  background:
                    'radial-gradient(circle at 35% 30%, rgba(159, 209, 181, 0.45), rgba(31, 75, 67, 0.85))',
                  border: '1px solid rgba(159, 209, 181, 0.45)',
                  boxShadow: '0 0 42px rgba(117, 173, 144, 0.35)',
                }}
              >
                {finished ? (
                  <Check size={40} color="#FFFFFF" strokeWidth={2.4} />
                ) : (
                  <>
                    <span className="text-[32px] font-bold tabular-nums leading-none text-white">
                      {running ? phaseSecLeft : `${mm}:${ss}`}
                    </span>
                    <span className="text-[11.5px] font-medium text-white/85 mt-1">
                      {running ? activePhase.label : 'Ready'}
                    </span>
                  </>
                )}
              </motion.div>
              <div className="text-muted-arovia mt-5 text-center min-h-[20px]">
                {finished
                  ? 'Session complete. Notice how calm your breathing feels.'
                  : running
                  ? `${activePhase.sub} · ${mm}:${ss} remaining`
                  : '4s inhale · 2s pause · 6s exhale — pause anytime you feel dizzy.'}
              </div>
            </div>

            <div className="flex gap-2">
              {finished ? (
                <button
                  type="button"
                  onClick={() => {
                    onComplete(durationMin);
                    onClose();
                  }}
                  className="btn-primary-sage flex-1"
                >
                  <Check size={17} />
                  Log to Daily Rhythm
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setRunning((r) => !r)}
                    className="btn-primary-sage flex-1"
                  >
                    {running ? <Pause size={17} /> : <Play size={17} />}
                    {running ? 'Pause' : elapsedSec > 0 ? 'Resume' : 'Begin session'}
                  </button>
                  {elapsedSec > 10 && (
                    <button
                      type="button"
                      onClick={() => {
                        onComplete(Math.max(1, Math.round(elapsedSec / 60)));
                        onClose();
                      }}
                      className="btn-outline-sage px-4"
                    >
                      Done
                    </button>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
