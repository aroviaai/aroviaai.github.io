import React from 'react';
import type { ActivityCategory } from '../../types/arovia';

interface SportGlyphProps {
  category: ActivityCategory;
  size?: number;
  className?: string;
}

/**
 * Bespoke 24x24 precision geometric sport pictograms inspired by industrial athletic
 * wearables (WHOOP / Olympic pictogram discipline). Consistent stroke weight, zero
 * decorative bubbles, zero duplicate generic trophies or AI sparkles.
 */
export const SportGlyph: React.FC<SportGlyphProps> = ({ category, size = 20, className }) => {
  const strokeProps = {
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  switch (category) {
    case 'walking':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="13.2" cy="4.4" r="1.9" fill="currentColor" />
          <path d="M12.3 7.6 10.6 13l3.6 3.1.9 4.5" {...strokeProps} />
          <path d="M10.6 13 8.8 17.2 7.2 20.6" {...strokeProps} />
          <path d="M7.6 10.8l4.7-2.6 3.4 2.9" {...strokeProps} />
        </svg>
      );

    case 'running':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="15.8" cy="4.6" r="1.9" fill="currentColor" />
          <path d="M14.2 7.9 10.4 13l4.6 1.9-1.1 5.2" {...strokeProps} />
          <path d="M10.4 13 7.5 16.5 4.2 17.2" {...strokeProps} />
          <path d="M7.2 10.2l4.2-1.8 5.1 1.6" {...strokeProps} />
        </svg>
      );

    case 'cycling':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="5.9" cy="16.4" r="3.4" {...strokeProps} />
          <circle cx="18.1" cy="16.4" r="3.4" {...strokeProps} />
          <path d="M5.9 16.4 9.7 10.8h5.2l3.2 5.6" {...strokeProps} />
          <path d="M9.7 10.8 11.8 16.4H5.9" {...strokeProps} />
          <path d="M14.9 10.8 13.7 7.8h2.8" {...strokeProps} />
          <circle cx="12.6" cy="5.1" r="1.5" fill="currentColor" />
        </svg>
      );

    case 'swimming':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="17.6" cy="8.1" r="1.8" fill="currentColor" />
          <path d="M5.8 11.9c1.9-1.4 4.1-2.5 6.4-3.1l2.7 2.8" {...strokeProps} />
          <path d="M3.2 15.6c1.5 1.2 3 1.2 4.4 0s3-1.2 4.4 0 3 1.2 4.4 0 3-1.2 4.4 0" {...strokeProps} />
          <path d="M3.2 19.3c1.5 1.2 3 1.2 4.4 0s3-1.2 4.4 0 3 1.2 4.4 0 3-1.2 4.4 0" {...strokeProps} />
        </svg>
      );

    case 'weightlifting':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <line x1="2.4" y1="12" x2="21.6" y2="12" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <rect x="6.6" y="6.2" width="2.7" height="11.6" rx="1" fill="currentColor" />
          <rect x="3.5" y="8.2" width="2.2" height="7.6" rx="0.9" fill="currentColor" />
          <rect x="14.7" y="6.2" width="2.7" height="11.6" rx="1" fill="currentColor" />
          <rect x="18.3" y="8.2" width="2.2" height="7.6" rx="0.9" fill="currentColor" />
        </svg>
      );

    case 'strength':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M9.1 9.6V7.2a2.9 2.9 0 0 1 5.8 0v2.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M7.1 9.6h9.8l1.6 8.3a2.2 2.2 0 0 1-2.2 2.6H7.7a2.2 2.2 0 0 1-2.2-2.6l1.6-8.3Z" {...strokeProps} />
          <circle cx="12" cy="14.8" r="1.4" fill="currentColor" />
        </svg>
      );

    case 'hiit':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <line x1="9.6" y1="2.8" x2="14.4" y2="2.8" {...strokeProps} />
          <circle cx="12" cy="13.2" r="7.2" {...strokeProps} />
          <path d="M12.7 8.9 9.7 13.4h2.7l-.7 4.1 3-4.6h-2.7l.7-4Z" fill="currentColor" />
        </svg>
      );

    case 'badminton':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Angled racket head + handle */}
          <ellipse cx="9.2" cy="8.8" rx="4.2" ry="5.5" transform="rotate(-38 9.2 8.8)" {...strokeProps} />
          <line x1="12.5" y1="13" x2="17.8" y2="19.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          {/* Minimal shuttlecock cone top-right */}
          <path d="M16.5 5.2 20.6 3.5l-.6 4.4-3.5-2.7Z" {...strokeProps} strokeWidth="1.45" />
          <circle cx="16.4" cy="5.3" r="1.15" fill="currentColor" />
        </svg>
      );

    case 'cricket':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Straight flat cricket bat angled diagonally */}
          <path d="M4.2 17.5 13.2 8.5l2.8 2.8-9 9a1.4 1.4 0 0 1-2 0l-.8-.8a1.4 1.4 0 0 1 0-2Z" {...strokeProps} />
          <line x1="14.7" y1="9.8" x2="19.4" y2="5.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          {/* Cricket ball with seam lower-right */}
          <circle cx="17.4" cy="17.3" r="2.9" fill="currentColor" />
          <path d="M15.4 15.6c1 .8 2.9 2.3 3.9 3.4" stroke="var(--surface-solid, #14191C)" strokeWidth="1.05" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'football':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.6" {...strokeProps} />
          <polygon points="12,8.1 15.5,10.7 14.2,14.8 9.8,14.8 8.5,10.7" fill="currentColor" />
          <line x1="12" y1="8.1" x2="12" y2="3.5" stroke="currentColor" strokeWidth="1.35" />
          <line x1="15.5" y1="10.7" x2="20" y2="9.4" stroke="currentColor" strokeWidth="1.35" />
          <line x1="14.2" y1="14.8" x2="17.2" y2="18.8" stroke="currentColor" strokeWidth="1.35" />
          <line x1="9.8" y1="14.8" x2="6.8" y2="18.8" stroke="currentColor" strokeWidth="1.35" />
          <line x1="8.5" y1="10.7" x2="4" y2="9.4" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      );

    case 'basketball':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.6" {...strokeProps} />
          <line x1="3.4" y1="12" x2="20.6" y2="12" {...strokeProps} strokeWidth="1.4" />
          <line x1="12" y1="3.4" x2="12" y2="20.6" {...strokeProps} strokeWidth="1.4" />
          <path d="M6 5.9a8.8 8.8 0 0 1 0 12.2" {...strokeProps} strokeWidth="1.4" />
          <path d="M18 5.9a8.8 8.8 0 0 0 0 12.2" {...strokeProps} strokeWidth="1.4" />
        </svg>
      );

    case 'tennis':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.6" {...strokeProps} />
          <path d="M5.7 5.8a8.4 8.4 0 0 1 0 12.4" {...strokeProps} strokeWidth="1.6" />
          <path d="M18.3 5.8a8.4 8.4 0 0 0 0 12.4" {...strokeProps} strokeWidth="1.6" />
        </svg>
      );

    case 'hiking':
    case 'outdoor':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M2.6 18.8 9 7.6l4.2 6.8 2.8-4.2 5.4 8.6Z" {...strokeProps} />
          <path d="M7.3 10.6 9 11.9l1.8-1.4" {...strokeProps} strokeWidth="1.35" />
        </svg>
      );

    case 'yoga':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Geometric seated lotus pose — no AI sparkles */}
          <circle cx="12" cy="5.2" r="1.95" fill="currentColor" />
          <path d="M12 8.4v6" {...strokeProps} />
          <path d="M5.2 12.6 9.6 9.8h4.8l4.4 2.8" {...strokeProps} />
          <path d="M6.4 18.4c1.6-2.4 3.5-3.4 5.6-3.4s4 1 5.6 3.4Z" {...strokeProps} />
          <line x1="4.5" y1="18.5" x2="19.5" y2="18.5" {...strokeProps} />
        </svg>
      );

    case 'pranayama':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Balanced alternate-nostril symmetry */}
          <path d="M3.5 9.2h9.2a2.5 2.5 0 1 0-2.5-2.5" {...strokeProps} />
          <path d="M3.5 13h13.5a2.6 2.6 0 1 1-2.6 2.6" {...strokeProps} />
          <path d="M3.5 16.8h6.4" {...strokeProps} />
        </svg>
      );

    case 'rest':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Calm pulse recovery line */}
          <path d="M2.6 13h4.2l2.2-5 3.6 9.4 2.6-6.2 1.8 1.8h4.4" {...strokeProps} />
        </svg>
      );
  }
};
