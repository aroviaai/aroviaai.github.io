import type { DoshaKey, EveningCheckIn, FoodLogEntry, MorningCheckIn, SleepSnapshot, DoshaFactorItem, DaySummarySnapshot } from '../types/arovia';

export interface BlueprintCategory {
  id: string;
  title: string;
  items: { id: string; label: string; phase: 'V1' | 'V1.5' | 'V2' }[];
}

export const BLUEPRINT_RELEASE_PHASES: {
  phase: 'V1' | 'V1.5' | 'V2';
  title: string;
  summary: string;
  highlights: string[];
}[] = [
  {
    phase: 'V1',
    title: 'Core product (MVP)',
    summary: 'Minimum viable wearable + companion app built on validated/honest signals.',
    highlights: [
      'BLE pairing, sync, battery & FSR402 fit quality',
      'HR, PRV/HRV trend, steps, activity & sedentary time',
      'TMP119 skin temp, SHT45 ambient air/humidity, VEML7700 light',
      'Sleep duration & movement (no unvalidated clinical stages)',
      'Prakriti onboarding, morning/evening check-ins & food diary',
      'Three dosha dashboards, daily insights & weekly reports',
    ],
  },
  {
    phase: 'V1.5',
    title: 'Intelligence upgrade',
    summary: 'Deeper sensing & conversational synthesis after validation milestones.',
    highlights: [
      'AD5940 EDA physiological arousal trends (after safety checks)',
      'AI meal photo recognition with user confirmation',
      'Personalised recommendations & expanded AI health assistant',
      'Outdoor weather context & haptic personalisation',
      'Multi-week historical pattern detection',
    ],
  },
  {
    phase: 'V2',
    title: 'Advanced platform',
    summary: 'Long-term preventive ecosystem and practitioner integration.',
    highlights: [
      'Exploratory bioimpedance & validated respiration estimates',
      'Practitioner advisor dashboard & shared reports',
      'Optional sweat-sensing patch integration',
      'External healthcare integrations (Health Connect / Apple Health)',
    ],
  },
];

// Exact 57-item Product Requirements Checklist from Blueprint Part 10
export const BLUEPRINT_CHECKLIST: BlueprintCategory[] = [
  {
    id: 'wearable',
    title: 'Wearable and connectivity',
    items: [
      { id: 'w1', label: 'Bluetooth pairing', phase: 'V1' },
      { id: 'w2', label: 'Automatic data synchronisation', phase: 'V1' },
      { id: 'w3', label: 'Battery monitoring', phase: 'V1' },
      { id: 'w4', label: 'Sensor health and signal quality', phase: 'V1' },
      { id: 'w5', label: 'Firmware updates', phase: 'V1' },
      { id: 'w6', label: 'Haptic notifications', phase: 'V1' },
    ],
  },
  {
    id: 'physiology',
    title: 'Physiological monitoring',
    items: [
      { id: 'p1', label: 'Heart rate', phase: 'V1' },
      { id: 'p2', label: 'Resting heart rate', phase: 'V1' },
      { id: 'p3', label: 'PRV / HRV estimates', phase: 'V1' },
      { id: 'p4', label: 'SpO₂ estimation', phase: 'V1.5' },
      { id: 'p5', label: 'Skin temperature', phase: 'V1' },
      { id: 'p6', label: 'EDA / GSR', phase: 'V1.5' },
      { id: 'p7', label: 'Respiration estimation (experimental)', phase: 'V2' },
    ],
  },
  {
    id: 'activity_sleep',
    title: 'Activity and sleep',
    items: [
      { id: 'a1', label: 'Step tracking', phase: 'V1' },
      { id: 'a2', label: 'Activity classification', phase: 'V1' },
      { id: 'a3', label: 'Sedentary tracking', phase: 'V1' },
      { id: 'a4', label: 'Workout tracking', phase: 'V1' },
      { id: 'a5', label: 'Sleep duration', phase: 'V1' },
      { id: 'a6', label: 'Sleep movement', phase: 'V1' },
      { id: 'a7', label: 'Sleep consistency', phase: 'V1' },
      { id: 'a8', label: 'Recovery trends', phase: 'V1' },
    ],
  },
  {
    id: 'environment',
    title: 'Environment',
    items: [
      { id: 'e1', label: 'Ambient temperature', phase: 'V1' },
      { id: 'e2', label: 'Humidity', phase: 'V1' },
      { id: 'e3', label: 'Ambient light', phase: 'V1' },
      { id: 'e4', label: 'Outdoor weather context', phase: 'V1.5' },
      { id: 'e5', label: 'Heat and cold exposure history', phase: 'V1' },
    ],
  },
  {
    id: 'ayurveda',
    title: 'Ayurvedic profile',
    items: [
      { id: 'ay1', label: 'Prakriti onboarding', phase: 'V1' },
      { id: 'ay2', label: 'Vikriti assessment framework', phase: 'V1' },
      { id: 'ay3', label: 'Vata factor tracking', phase: 'V1' },
      { id: 'ay4', label: 'Pitta factor tracking', phase: 'V1' },
      { id: 'ay5', label: 'Kapha factor tracking', phase: 'V1' },
      { id: 'ay6', label: 'Seasonal context', phase: 'V1' },
      { id: 'ay7', label: 'Personal baseline', phase: 'V1' },
    ],
  },
  {
    id: 'food_lifestyle',
    title: 'Food and lifestyle',
    items: [
      { id: 'f1', label: 'Food diary', phase: 'V1' },
      { id: 'f2', label: 'AI food recognition', phase: 'V1.5' },
      { id: 'f3', label: 'Meal timing', phase: 'V1' },
      { id: 'f4', label: 'Water intake', phase: 'V1' },
      { id: 'f5', label: 'Caffeine tracking', phase: 'V1' },
      { id: 'f6', label: 'Sugar and dairy tracking', phase: 'V1' },
      { id: 'f7', label: 'Digestive tracking', phase: 'V1' },
      { id: 'f8', label: 'Bowel movement tracking', phase: 'V1' },
      { id: 'f9', label: 'Mood and stress tracking', phase: 'V1' },
      { id: 'f10', label: 'Daily routine tracking', phase: 'V1' },
    ],
  },
  {
    id: 'ai_reports',
    title: 'AI and recommendations',
    items: [
      { id: 'ai1', label: 'Daily wellness summary', phase: 'V1' },
      { id: 'ai2', label: 'Dosha-associated factor insights', phase: 'V1' },
      { id: 'ai3', label: 'Personalised lifestyle suggestions', phase: 'V1.5' },
      { id: 'ai4', label: 'AI conversational assistant', phase: 'V1.5' },
      { id: 'ai5', label: 'Weekly reports', phase: 'V1' },
      { id: 'ai6', label: 'Monthly reports', phase: 'V1.5' },
      { id: 'ai7', label: 'Historical pattern analysis', phase: 'V1.5' },
    ],
  },
  {
    id: 'ux_privacy',
    title: 'User experience',
    items: [
      { id: 'u1', label: 'Morning check-in', phase: 'V1' },
      { id: 'u2', label: 'Evening check-in', phase: 'V1' },
      { id: 'u3', label: 'Custom reminders', phase: 'V1' },
      { id: 'u4', label: 'Notification preferences', phase: 'V1' },
      { id: 'u5', label: 'Data export', phase: 'V1' },
      { id: 'u6', label: 'Privacy controls', phase: 'V1' },
      { id: 'u7', label: 'Health disclaimer and emergency guidance', phase: 'V1' },
    ],
  },
];

export const DOSHA_CHARACTERISTICS: Record<
  DoshaKey,
  { elements: string; qualities: string; focusNote: string }
> = {
  vata: {
    elements: 'Air + Ether',
    qualities: 'Dry · Light · Cold · Mobile · Rough · Subtle · Irregular',
    focusNote: 'Traditionally associated with movement, nervous system rhythm, and physiological variability.',
  },
  pitta: {
    elements: 'Fire + Water',
    qualities: 'Hot · Sharp · Light · Oily · Liquid · Intense · Spreading',
    focusNote: 'Traditionally associated with transformation, digestion, and metabolic processes.',
  },
  kapha: {
    elements: 'Earth + Water',
    qualities: 'Heavy · Slow · Cool · Oily · Smooth · Dense · Stable',
    focusNote: 'Traditionally associated with stability, structure, lubrication, and endurance.',
  },
};

export function createInitialSleepSnapshot(): SleepSnapshot {
  return {
    durationLabel: '7h 18m',
    durationHours: 7.3,
    bedTime: '23:12',
    wakeTime: '06:30',
    regularityLabel: 'Consistent (±24 min vs usual)',
    movementEvents: 11,
    overnightRhr: 56,
    overnightHrv: 64,
    overnightSkinDelta: '+0.1°C vs baseline',
    weeklyHours: [
      { day: 'S', hours: 6.8 },
      { day: 'M', hours: 7.2 },
      { day: 'T', hours: 6.5 },
      { day: 'W', hours: null }, // band not worn — never interpolated
      { day: 'T', hours: 7.6 },
      { day: 'F', hours: 7.9 },
      { day: 'S', hours: 7.3 },
    ],
  };
}

export function createInitialFoodLogs(): FoodLogEntry[] {
  return [
    {
      id: 'food-1',
      mealType: 'breakfast',
      time: '08:30',
      description: 'Warm oats with almonds, cardamom & black coffee',
      heaviness: 'light',
      tastes: ['sweet', 'bitter'],
      spicy: 1,
      oily: 2,
      dairy: false,
      caffeine: true,
      highSugar: false,
      alcohol: false,
      dateKey: '2026-12-19',
    },
    {
      id: 'food-2',
      mealType: 'lunch',
      time: '13:15',
      description: 'Dal tadka, jeera rice, cucumber salad & spiced buttermilk',
      heaviness: 'balanced',
      tastes: ['sweet', 'sour', 'salty', 'pungent'],
      spicy: 3,
      oily: 2,
      dairy: true,
      caffeine: false,
      highSugar: false,
      alcohol: false,
      dateKey: '2026-12-19',
    },
  ];
}

export function createInitialMorningCheckIn(): MorningCheckIn {
  return {
    dateKey: '2026-12-19',
    refreshed: 4,
    sleepFeel: 4,
    wokeAtNight: false,
    energy: 4,
    mood: 'Calm',
    state: 'Rested',
    savedAt: '07:10',
  };
}

export function createInitialEveningCheckIn(): EveningCheckIn {
  return {
    dateKey: '2026-12-19',
    stress: 4,
    anxiety: 2,
    irritability: 2,
    digestion: 'Comfortable',
    bloating: false,
    acidity: false,
    bowels: 'Regular',
    motivation: 4,
    activeFeel: 3,
    followedRoutine: true,
    notes: 'Busy mid-afternoon calls; felt grounded after walking.',
    savedAt: '19:45',
  };
}

/** Transparently collects traditional aggravating-factor cues without fabricating causal percentages */
export function computeDoshaFactors(
  dosha: DoshaKey,
  day: DaySummarySnapshot,
  foodLogs: FoodLogEntry[],
  morning: MorningCheckIn | null,
  evening: EveningCheckIn | null
): DoshaFactorItem[] {
  const out: DoshaFactorItem[] = [];
  const hasCaffeine = foodLogs.some((f) => f.caffeine);
  const hasSpicy = foodLogs.some((f) => f.spicy >= 4);
  const hasHeavy = foodLogs.some((f) => f.heaviness === 'heavy');
  const hasDairy = foodLogs.some((f) => f.dairy);
  const hasSugar = foodLogs.some((f) => f.highSugar);
  const hasAlcohol = foodLogs.some((f) => f.alcohol);

  if (dosha === 'vata') {
    if (day.activityPattern === 'Uneven') {
      out.push({ id: 'v-act', category: 'Movement', label: 'Uneven daily activity pattern', source: 'wearable', detail: 'BMI270 rhythm varied compared with your usual' });
    }
    if (day.humidity !== null && day.humidity < 50) {
      out.push({ id: 'v-hum', category: 'Environment', label: `Dry surrounding air (${day.humidity}% RH)`, source: 'environment', detail: 'SHT45 vented humidity reading' });
    }
    if (hasCaffeine) {
      out.push({ id: 'v-caf', category: 'Beverages', label: 'Caffeine logged today', source: 'reported', detail: 'From your food diary' });
    }
    if (morning?.wokeAtNight || (morning && morning.sleepFeel <= 2)) {
      out.push({ id: 'v-slp', category: 'Sleep', label: 'Light or interrupted sleep reported', source: 'reported', detail: 'From morning check-in' });
    }
    if (evening?.digestion === 'Irregular' || evening?.bloating) {
      out.push({ id: 'v-dig', category: 'Digestion', label: 'Irregular digestion or bloating reported', source: 'reported', detail: 'From evening check-in' });
    }
    if (evening && evening.anxiety >= 4) {
      out.push({ id: 'v-anx', category: 'Mind', label: 'Higher self-reported anxiety', source: 'reported', detail: 'Self-reported (separate from band sensors)' });
    }
    if (evening && !evening.followedRoutine) {
      out.push({ id: 'v-rt', category: 'Routine', label: 'Off usual routine today', source: 'reported', detail: 'From evening check-in' });
    }
  } else if (dosha === 'pitta') {
    if (day.ambientTemp !== null && day.ambientTemp >= 30) {
      out.push({ id: 'p-amb', category: 'Environment', label: `Warm ambient air (${day.ambientTemp.toFixed(1)}°C)`, source: 'environment', detail: 'SHT45 heat exposure context' });
    }
    if (day.deltaT !== null && day.deltaT >= 8.5) {
      out.push({ id: 'p-dt', category: 'Skin temp', label: `Skin temp above usual (ΔT +${day.deltaT.toFixed(1)}°C)`, source: 'wearable', detail: 'TMP119 − SHT45 (not core body temp)' });
    }
    if (hasSpicy) {
      out.push({ id: 'p-sp', category: 'Food', label: 'Spicy meal logged (4–5/5)', source: 'reported', detail: 'From your food diary' });
    }
    if (hasCaffeine) {
      out.push({ id: 'p-caf', category: 'Beverages', label: 'Caffeine logged today', source: 'reported', detail: 'Traditional Pitta-associated factor' });
    }
    if (hasAlcohol) {
      out.push({ id: 'p-alc', category: 'Beverages', label: 'Alcohol logged today', source: 'reported', detail: 'From your food diary' });
    }
    if (evening && (evening.acidity || evening.digestion === 'Sharp / Acidic')) {
      out.push({ id: 'p-acd', category: 'Digestion', label: 'Acidity or sharp digestion reported', source: 'reported', detail: 'From evening check-in' });
    }
    if (evening && evening.irritability >= 4) {
      out.push({ id: 'p-irr', category: 'Mind', label: 'Higher irritability reported', source: 'reported', detail: 'Self-reported check-in' });
    }
  } else {
    if (day.steps !== null && day.steps < 5000) {
      out.push({ id: 'k-stp', category: 'Movement', label: `Lower step count (${day.steps.toLocaleString('en-IN')})`, source: 'wearable', detail: 'BMI270 below your usual band' });
    }
    if (day.humidity !== null && day.humidity >= 65) {
      out.push({ id: 'k-hum', category: 'Environment', label: `Humid / damp air (${day.humidity}% RH)`, source: 'environment', detail: 'SHT45 humidity exposure' });
    }
    if (hasHeavy) {
      out.push({ id: 'k-hvy', category: 'Food', label: 'Heavy meal logged today', source: 'reported', detail: 'From your food diary' });
    }
    if (hasDairy) {
      out.push({ id: 'k-dry', category: 'Food', label: 'Dairy included today', source: 'reported', detail: 'From your food diary' });
    }
    if (hasSugar) {
      out.push({ id: 'k-sug', category: 'Food', label: 'High-sugar food logged', source: 'reported', detail: 'From your food diary' });
    }
    if (evening && (evening.digestion === 'Heavy / Slow' || evening.motivation <= 2)) {
      out.push({ id: 'k-mot', category: 'Energy', label: 'Low motivation or heavy digestion reported', source: 'reported', detail: 'From evening check-in' });
    }
  }

  return out;
}
