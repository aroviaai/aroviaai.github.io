import React from 'react';
import { ChevronLeft, Info, HelpCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { GLOSSARY_TERMS } from '../../data/education';
import { useArovia } from '../../context/AroviaContext';
import type { ConfidenceLevel, QualityState } from '../../types/arovia';

export const AroviaMark: React.FC<{ size?: number; className?: string; tone?: 'light' | 'dark' | 'auto' }> = ({
  size = 32,
  className = '',
  tone = 'light',
}) => {
  if (tone === 'dark') {
    return (
      <img
        src="/assets/arovia-mark-light.png"
        alt="Arovia"
        width={size}
        height={size}
        style={{ width: size, height: 'auto' }}
        className={`select-none shrink-0 object-contain ${className}`}
      />
    );
  }
  return (
    <img
      src="/assets/arovia-mark.png"
      alt="Arovia"
      width={size}
      height={size}
      style={{ width: size, height: 'auto' }}
      className={`select-none shrink-0 object-contain ${className}`}
    />
  );
};

export const AroviaWordmark: React.FC<{ height?: number }> = ({ height = 22 }) => (
  <div className="flex items-center justify-center">
    <img
      src="/assets/arovia-wordmark.png"
      alt="arovia.ai"
      style={{ height, width: 'auto' }}
      className="arovia-wordmark-dark-asset select-none object-contain"
    />
    <img
      src="/assets/arovia-wordmark-light.png"
      alt="arovia.ai"
      style={{ height, width: 'auto' }}
      className="arovia-wordmark-light-text select-none object-contain"
    />
  </div>
);

export const ScreenHeader: React.FC<{
  title: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  onInfo?: () => void;
}> = ({ title, onBack, rightAction, onInfo }) => (
  <div className="flex items-center justify-between h-12 shrink-0">
    {onBack ? (
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition border active:scale-95"
        style={{
          color: 'var(--text-primary)',
          background: 'var(--surface-inset)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <ChevronLeft size={21} strokeWidth={1.9} />
      </button>
    ) : (
      <div className="w-10" />
    )}
    <h1 className="label-caps text-center truncate px-2" style={{ color: 'var(--text-primary)' }}>
      {title}
    </h1>
    {rightAction ? (
      rightAction
    ) : onInfo ? (
      <button
        type="button"
        onClick={onInfo}
        aria-label="About this"
        className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition border active:scale-95"
        style={{
          color: 'var(--text-primary)',
          background: 'var(--surface-inset)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <Info size={18} strokeWidth={1.9} />
      </button>
    ) : (
      <div className="w-10" />
    )}
  </div>
);

export const DoshaRing: React.FC<{
  id?: string;
  size?: number;
  strokeWidth?: number;
  value: number | null;
  color: string;
  colorEnd?: string;
  children?: React.ReactNode;
  dashedEmpty?: boolean;
  showTicks?: boolean;
  markerAt?: number;
}> = ({
  id = 'ring',
  size = 104,
  strokeWidth = 5.5,
  value,
  color,
  colorEnd,
  children,
  dashedEmpty = true,
  showTicks = false,
  markerAt,
}) => {
  const radius = (100 - strokeWidth * 2) / 2 - (showTicks ? 3 : 0);
  const circumference = 2 * Math.PI * radius;
  const clamped = value === null ? 0 : Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = `rg-${id}-${size}`;

  // Endpoint dot coordinates for luxury arc cap feel
  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = 50 + radius * Math.cos(angleRad);
  const tipY = 50 + radius * Math.sin(angleRad);

  // Optional baseline/target tick notch on track (matching Whoop's subtle Strain tick)
  const markerRad = markerAt !== undefined ? ((markerAt / 100) * 360 - 90) * (Math.PI / 180) : 0;
  const mIn = radius - strokeWidth * 0.65;
  const mOut = radius + strokeWidth * 0.65;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colorEnd ?? color} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
          <filter id={`${gradId}-glow`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle dial tick marks on hero detail gauge */}
        {showTicks && (
          <circle
            cx="50"
            cy="50"
            r={radius + 5.5}
            fill="none"
            stroke="var(--border)"
            strokeWidth="1.2"
            strokeDasharray="1 5.2"
          />
        )}

        {/* Background Track */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--track)"
          strokeWidth={strokeWidth}
          strokeDasharray={value === null && dashedEmpty ? '5 5' : undefined}
        />

        {/* Subtle baseline reference notch */}
        {markerAt !== undefined && (
          <line
            x1={50 + mIn * Math.cos(markerRad)}
            y1={50 + mIn * Math.sin(markerRad)}
            x2={50 + mOut * Math.cos(markerRad)}
            y2={50 + mOut * Math.sin(markerRad)}
            stroke="var(--text-primary)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.55"
          />
        )}

        {/* Animated Gradient Arc */}
        {value !== null && (
          <>
            <motion.circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
              transform="rotate(-90 50 50)"
              filter={size > 150 ? `url(#${gradId}-glow)` : undefined}
            />
            {clamped > 4 && (
              <circle
                cx={tipX}
                cy={tipY}
                r={strokeWidth * 0.42}
                fill={colorEnd ?? '#FFFFFF'}
                opacity={0.92}
              />
            )}
          </>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
};

export const SegmentBars: React.FC<{
  activeCount: 0 | 1 | 2 | 3;
  color: string;
  singlePosition?: 0 | 1 | 2;
  width?: number;
}> = ({ activeCount, color, singlePosition, width = 18 }) => (
  <div className="flex items-center gap-[3.5px]" aria-hidden="true">
    {[0, 1, 2].map((i) => {
      const isActive = singlePosition !== undefined ? i === singlePosition : i < activeCount;
      return (
        <span
          key={i}
          style={{
            width,
            height: 4.5,
            borderRadius: 99,
            background: isActive ? color : 'var(--dash-off)',
            boxShadow: isActive ? `0 0 8px color-mix(in srgb, ${color} 40%, transparent)` : 'none',
            transition: 'background-color 220ms ease',
          }}
        />
      );
    })}
  </div>
);

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  disabled?: boolean;
}> = ({ checked, onChange, ariaLabel, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={onChange}
    className="relative shrink-0 rounded-full cursor-pointer transition-colors duration-200 border p-0"
    style={{
      width: 50,
      height: 30,
      background: checked ? 'var(--brand-sage)' : 'var(--toggle-off)',
      borderColor: checked ? 'rgba(255,255,255,0.2)' : 'var(--border)',
      opacity: disabled ? 0.5 : 1,
    }}
  >
    <motion.span
      layout
      transition={{ type: 'spring', stiffness: 520, damping: 32 }}
      className="absolute top-[3px] left-[3px] rounded-full block"
      style={{
        width: 22,
        height: 22,
        background: 'var(--toggle-knob)',
        x: checked ? 20 : 0,
        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
      }}
    />
  </button>
);

export const QualityBadge: React.FC<{ quality: QualityState; label?: string }> = ({ quality, label }) => {
  const styles: Record<QualityState, { bg: string; fg: string; text: string }> = {
    good: { bg: 'var(--brand-green-bg)', fg: 'var(--brand-sage)', text: label ?? 'Good' },
    degraded: { bg: 'var(--brand-amber-bg)', fg: 'var(--brand-sand)', text: label ?? 'Limited' },
    rejected: { bg: 'var(--brand-pitta-bg)', fg: 'var(--brand-terracotta)', text: label ?? 'Rejected' },
    missing: { bg: 'var(--surface-inset)', fg: 'var(--text-muted)', text: label ?? 'No data' },
  };
  const s = styles[quality];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold leading-none whitespace-nowrap border"
      style={{ background: s.bg, color: s.fg, borderColor: `color-mix(in srgb, ${s.fg} 26%, transparent)` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.fg }} />
      {s.text}
    </span>
  );
};

export const ConfidenceBadge: React.FC<{ level: ConfidenceLevel }> = ({ level }) => {
  const map: Record<ConfidenceLevel, { fg: string; bg: string; label: string }> = {
    high: { fg: 'var(--brand-sage)', bg: 'var(--brand-green-bg)', label: 'Confidence: high' },
    medium: { fg: 'var(--brand-sand)', bg: 'var(--brand-amber-bg)', label: 'Confidence: medium' },
    low: { fg: 'var(--text-muted)', bg: 'var(--surface-inset)', label: 'Confidence: low' },
  };
  const s = map[level];
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-semibold leading-none border"
      style={{ background: s.bg, color: s.fg, borderColor: `color-mix(in srgb, ${s.fg} 22%, transparent)` }}
    >
      {s.label}
    </span>
  );
};

export const PrakritiBar: React.FC<{ vata: number; pitta: number; kapha: number; height?: number }> = ({
  vata,
  pitta,
  kapha,
  height = 14,
}) => (
  <div className="flex flex-col gap-2.5 w-full">
    <div
      className="w-full overflow-hidden flex rounded-full"
      style={{ height, background: 'var(--track)', gap: 2.5 }}
      role="img"
      aria-label={`Prakriti proportions: Vata ${vata} percent, Pitta ${pitta} percent, Kapha ${kapha} percent`}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${vata}%` }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ background: 'linear-gradient(90deg, var(--dosha-vata), var(--dosha-vata-bright))' }}
      />
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pitta}%` }}
        transition={{ duration: 0.6, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        style={{ background: 'linear-gradient(90deg, var(--dosha-pitta), var(--dosha-pitta-bright))' }}
      />
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${kapha}%` }}
        transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        style={{ background: 'linear-gradient(90deg, var(--dosha-kapha), var(--dosha-kapha-bright))' }}
      />
    </div>
    <div className="flex items-center justify-between text-[12px] tabular-nums">
      <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--dosha-vata)' }} />
        Vata {vata}%
      </span>
      <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--dosha-pitta)' }} />
        Pitta {pitta}%
      </span>
      <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--dosha-kapha)' }} />
        Kapha {kapha}%
      </span>
    </div>
  </div>
);

/** Tilted miniature Arovia Band icon with live status LED dot (top-right battery bar) */
export const BandStatusIcon: React.FC<{
  status: 'connected' | 'charging' | 'stale';
  color?: string;
}> = ({ status, color = 'currentColor' }) => {
  const led =
    status === 'charging' ? '#D9B382' : status === 'connected' ? '#6FA287' : '#8A9993';
  return (
    <svg width="24" height="22" viewBox="0 0 26 24" aria-hidden="true" className="shrink-0">
      <ellipse
        cx="13"
        cy="12.5"
        rx="7.5"
        ry="9.5"
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        transform="rotate(24 13 12.5)"
        opacity="0.85"
      />
      <rect
        x="7.5"
        y="4.5"
        width="10.5"
        height="5.2"
        rx="2"
        fill="var(--bg-top)"
        stroke={color}
        strokeWidth="1.5"
        transform="rotate(24 12.7 7.1)"
      />
      <circle cx="19.5" cy="6.2" r="2.6" fill={led} />
    </svg>
  );
};

/** Sleek screenless Arovia Band hardware illustration */
export const BandIllustration: React.FC<{ connected?: boolean; charging?: boolean }> = ({
  connected = true,
  charging = false,
}) => (
  <svg width="74" height="74" viewBox="0 0 80 80" aria-hidden="true" className="shrink-0">
    <defs>
      <linearGradient id="bandStrap" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#313B3E" />
        <stop offset="100%" stopColor="#14191C" />
      </linearGradient>
      <linearGradient id="bandBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4F5A5E" />
        <stop offset="50%" stopColor="#262D31" />
        <stop offset="100%" stopColor="#161C1F" />
      </linearGradient>
      <linearGradient id="bandEdge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
      </linearGradient>
    </defs>
    {/* Strap silhouette */}
    <ellipse cx="40" cy="41" rx="22" ry="28" fill="none" stroke="url(#bandStrap)" strokeWidth="10" />
    {/* Woven subtle highlight */}
    <ellipse cx="40" cy="41" rx="22" ry="28" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" />
    {/* Metallic screenless sensor clasp */}
    <rect x="21" y="29" width="38" height="22" rx="7" fill="url(#bandBody)" stroke="url(#bandEdge)" strokeWidth="1.2" />
    {/* Micro engraved dot mark */}
    <circle
      cx="50"
      cy="40"
      r="2.4"
      fill={charging ? '#DEB988' : connected ? '#75AD90' : '#65716D'}
    />
    <rect x="27" y="39" width="14" height="2" rx="1" fill="rgba(243,237,227,0.35)" />
  </svg>
);

export const TooltipTerm: React.FC<{ termId: string; children: React.ReactNode }> = ({ termId, children }) => {
  const { openGlossaryTooltip } = useArovia();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openGlossaryTooltip(termId);
      }}
      className="inline-flex items-center gap-0.5 underline decoration-dotted underline-offset-4 cursor-pointer bg-transparent border-0 p-0 font-inherit text-inherit"
      style={{ textDecorationColor: 'var(--brand-sage)' }}
    >
      {children}
      <HelpCircle size={12} className="inline opacity-70" />
    </button>
  );
};

export const GlossaryTooltipSheet: React.FC = () => {
  const { activeGlossaryTermId, closeGlossaryTooltip, navigate, state } = useArovia();
  const term = activeGlossaryTermId ? GLOSSARY_TERMS.find((g) => g.id === activeGlossaryTermId) : null;

  return (
    <AnimatePresence>
      {term && (
        <motion.div
          key="glossary-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-50 flex items-end justify-center"
          style={{ background: 'rgba(6, 9, 11, 0.62)', backdropFilter: 'blur(4px)' }}
          onClick={closeGlossaryTooltip}
        >
          <motion.div
            key="glossary-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 36 }}
            className="w-full rounded-t-[28px] p-5 pb-7 flex flex-col gap-3"
            style={{ background: 'var(--surface-sheet)', borderTop: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full self-center mb-1" style={{ background: 'var(--dash-off)' }} />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="label-caps mb-1" style={{ color: 'var(--brand-sage)' }}>
                  Tap to learn · {term.category}
                </div>
                <div className="text-[21px] font-bold flex items-baseline gap-2" style={{ color: 'var(--text-primary)' }}>
                  {term.term}
                  {term.devanagari && state.hintDevanagari && (
                    <span className="devanagari text-[16px] font-medium" style={{ color: 'var(--brand-sand)' }}>
                      {term.devanagari}
                    </span>
                  )}
                </div>
                <div className="text-muted-arovia">Pronounced: {term.pronunciation}</div>
              </div>
              <button
                type="button"
                onClick={closeGlossaryTooltip}
                aria-label="Close term definition"
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border-0"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {term.fullDef}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {term.relatedLessonId && (
                <button
                  type="button"
                  className="btn-outline-sage"
                  onClick={() => {
                    closeGlossaryTooltip();
                    navigate({ name: 'lesson', lessonId: term.relatedLessonId! });
                  }}
                >
                  Read lesson {term.relatedLessonId}
                </button>
              )}
              <button
                type="button"
                className="btn-outline-sage"
                onClick={() => {
                  closeGlossaryTooltip();
                  navigate({ name: 'glossary', highlightTerm: term.id });
                }}
              >
                Open A–Z Glossary
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
