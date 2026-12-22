// Comprehensive Sports & Activity Modes Catalog for AROVIA.AI
// Calorie estimates are MET-based averages for a ~68 kg adult (explicitly labeled "est.").

import type { ActivityCategory } from '../types/arovia';

export type ActivityGroup = 'cardio' | 'strength' | 'sports' | 'mind';
export type ActivityIntensity = 'easy' | 'moderate' | 'vigorous';

export interface ActivityModeSpec {
  id: ActivityCategory;
  label: string;
  shortLabel: string;
  group: ActivityGroup;
  defaultTitle: string;
  kcalPerMin: number;
  hrRange: [number, number];
  chipTone: 'sage' | 'sand' | 'terracotta';
  doshaNote: string;
  metricKind?: 'distance' | 'laps' | 'sets' | 'games' | 'none';
  metricPlaceholder?: string;
  waterNote?: boolean;
  popular?: boolean;
  cardioPct?: number; // Remaining % = muscular load (for activity detail bar)
}

export const ACTIVITY_GROUPS: Array<{ id: ActivityGroup | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'strength', label: 'Gym' },
  { id: 'sports', label: 'Sports' },
  { id: 'mind', label: 'Mind' },
];

export const INTENSITY_MULT: Record<ActivityIntensity, { label: string; mult: number }> = {
  easy: { label: 'Easy', mult: 0.85 },
  moderate: { label: 'Moderate', mult: 1.0 },
  vigorous: { label: 'Vigorous', mult: 1.25 },
};

export const ACTIVITY_MODES: ActivityModeSpec[] = [
  {
    id: 'walking',
    label: 'Walking',
    shortLabel: 'Walk',
    group: 'cardio',
    defaultTitle: 'Evening walk',
    kcalPerMin: 4.1,
    hrRange: [88, 114],
    chipTone: 'sand',
    doshaNote: 'Tridoshic · steadies Kapha & calms Vata',
    metricKind: 'distance',
    metricPlaceholder: 'Distance (km)',
    popular: true,
  },
  {
    id: 'running',
    label: 'Running',
    shortLabel: 'Run',
    group: 'cardio',
    defaultTitle: 'Outdoor run',
    kcalPerMin: 10.2,
    hrRange: [138, 172],
    chipTone: 'terracotta',
    doshaNote: 'Builds heat (+Pitta / +Vata) · cool down gently',
    metricKind: 'distance',
    metricPlaceholder: 'Distance (km)',
    popular: true,
  },
  {
    id: 'cycling',
    label: 'Cycling',
    shortLabel: 'Cycle',
    group: 'cardio',
    defaultTitle: 'Cycling ride',
    kcalPerMin: 8.0,
    hrRange: [122, 156],
    chipTone: 'sand',
    doshaNote: 'Energizes Kapha · hydrate post-ride',
    metricKind: 'distance',
    metricPlaceholder: 'Distance (km)',
    popular: true,
  },
  {
    id: 'swimming',
    label: 'Swimming',
    shortLabel: 'Swim',
    group: 'cardio',
    defaultTitle: 'Pool swim',
    kcalPerMin: 8.8,
    hrRange: [118, 148],
    chipTone: 'sage',
    doshaNote: 'Cooling · naturally soothes Pitta',
    metricKind: 'laps',
    metricPlaceholder: 'Laps (25m pool)',
    waterNote: true,
    popular: true,
  },
  {
    id: 'weightlifting',
    label: 'Weightlifting',
    shortLabel: 'Weights',
    group: 'strength',
    defaultTitle: 'Weightlifting session',
    kcalPerMin: 5.8,
    hrRange: [104, 138],
    chipTone: 'terracotta',
    doshaNote: 'Builds grounding strength · balances Kapha',
    metricKind: 'sets',
    metricPlaceholder: 'Total sets',
    popular: true,
  },
  {
    id: 'strength',
    label: 'Strength / Bodyweight',
    shortLabel: 'Strength',
    group: 'strength',
    defaultTitle: 'Strength training',
    kcalPerMin: 5.2,
    hrRange: [98, 132],
    chipTone: 'sand',
    doshaNote: 'Steady pacing prevents Vata depletion',
    metricKind: 'sets',
    metricPlaceholder: 'Total sets',
  },
  {
    id: 'hiit',
    label: 'HIIT / Circuit',
    shortLabel: 'HIIT',
    group: 'strength',
    defaultTitle: 'HIIT circuit',
    kcalPerMin: 10.8,
    hrRange: [144, 176],
    chipTone: 'terracotta',
    doshaNote: 'High intensity (+Pitta) · best in morning Kapha window',
    metricKind: 'sets',
    metricPlaceholder: 'Rounds / sets',
    popular: true,
  },
  {
    id: 'badminton',
    label: 'Badminton',
    shortLabel: 'Badminton',
    group: 'sports',
    defaultTitle: 'Badminton match',
    kcalPerMin: 7.4,
    hrRange: [126, 162],
    chipTone: 'sand',
    doshaNote: 'Agile cardio · stretch ankles & cool down after',
    metricKind: 'games',
    metricPlaceholder: 'Games played',
    popular: true,
  },
  {
    id: 'cricket',
    label: 'Cricket',
    shortLabel: 'Cricket',
    group: 'sports',
    defaultTitle: 'Cricket session',
    kcalPerMin: 5.5,
    hrRange: [98, 136],
    chipTone: 'sage',
    doshaNote: 'Outdoor sun exposure (+Pitta) · mind hydration',
    metricKind: 'games',
    metricPlaceholder: 'Matches / overs',
    popular: true,
  },
  {
    id: 'football',
    label: 'Football / Futsal',
    shortLabel: 'Football',
    group: 'sports',
    defaultTitle: 'Football match',
    kcalPerMin: 9.4,
    hrRange: [134, 168],
    chipTone: 'terracotta',
    doshaNote: 'High stamina (+Pitta/+Vata) · electrolyte refill',
    metricKind: 'games',
    metricPlaceholder: 'Matches / halves',
    popular: true,
  },
  {
    id: 'basketball',
    label: 'Basketball',
    shortLabel: 'Hoops',
    group: 'sports',
    defaultTitle: 'Basketball game',
    kcalPerMin: 8.9,
    hrRange: [130, 166],
    chipTone: 'terracotta',
    doshaNote: 'Dynamic bursts · slow exhale recovery post-game',
    metricKind: 'games',
    metricPlaceholder: 'Quarters / games',
  },
  {
    id: 'tennis',
    label: 'Tennis / Pickleball',
    shortLabel: 'Tennis',
    group: 'sports',
    defaultTitle: 'Tennis session',
    kcalPerMin: 7.8,
    hrRange: [120, 154],
    chipTone: 'sand',
    doshaNote: 'Sustained focus · watch outdoor heat spikes',
    metricKind: 'games',
    metricPlaceholder: 'Sets played',
  },
  {
    id: 'hiking',
    label: 'Hiking / Trekking',
    shortLabel: 'Hike',
    group: 'cardio',
    defaultTitle: 'Trail hike',
    kcalPerMin: 6.8,
    hrRange: [110, 144],
    chipTone: 'sage',
    doshaNote: 'Grounding nature walk · steady rhythm',
    metricKind: 'distance',
    metricPlaceholder: 'Distance (km)',
  },
  {
    id: 'yoga',
    label: 'Yoga',
    shortLabel: 'Yoga',
    group: 'mind',
    defaultTitle: 'Morning yoga',
    kcalPerMin: 3.2,
    hrRange: [74, 102],
    chipTone: 'sage',
    doshaNote: 'Grounds Vata & improves flexibility gently',
    metricKind: 'none',
    popular: true,
  },
  {
    id: 'pranayama',
    label: 'Pranayama',
    shortLabel: 'Breath',
    group: 'mind',
    defaultTitle: 'Nadi Shodhana',
    kcalPerMin: 1.4,
    hrRange: [58, 72],
    chipTone: 'sage',
    doshaNote: 'Calms nervous arousal · evening wind-down anchor',
    metricKind: 'none',
  },
  {
    id: 'rest',
    label: 'Mobility / Recovery',
    shortLabel: 'Recovery',
    group: 'mind',
    defaultTitle: 'Gentle mobility',
    kcalPerMin: 2.2,
    hrRange: [66, 86],
    chipTone: 'sage',
    doshaNote: 'Supports Ojas & restful overnight recovery',
    metricKind: 'none',
  },
];

export function getActivityCardioPct(category: ActivityCategory): number {
  switch (category) {
    case 'weightlifting': return 32;
    case 'strength': return 38;
    case 'hiit': return 62;
    case 'running': return 86;
    case 'cycling': return 80;
    case 'swimming': return 72;
    case 'walking': return 92;
    case 'hiking': return 78;
    case 'badminton': return 74;
    case 'tennis': return 72;
    case 'basketball': return 76;
    case 'football': return 82;
    case 'cricket': return 68;
    case 'yoga': return 45;
    case 'pranayama': return 95;
    case 'rest': return 50;
    default: return 75;
  }
}

export function getActivityMode(category: ActivityCategory): ActivityModeSpec {
  return (
    ACTIVITY_MODES.find((m) => m.id === category) ??
    (category === 'outdoor'
      ? ACTIVITY_MODES.find((m) => m.id === 'hiking')!
      : ACTIVITY_MODES[0])
  );
}

export function estimateActivityCalories(
  category: ActivityCategory,
  durationMin: number,
  intensity: ActivityIntensity = 'moderate'
): number {
  const mode = getActivityMode(category);
  const mult = INTENSITY_MULT[intensity]?.mult ?? 1;
  return Math.max(1, Math.round(Math.max(1, durationMin) * mode.kcalPerMin * mult));
}
