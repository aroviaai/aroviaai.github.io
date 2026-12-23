import { GLOSSARY_TERMS, PRAKRITI_QUESTIONS, VIKRITI_CHECKIN_QUESTIONS } from '../data/education';
import { AGNI_PROFILES, detectCurrentRitu, getActiveClockWindow } from '../data/ayurveda';
import type {
  AroviaState,
  AskContext,
  BandPowerMode,
  ChatMessage,
  DailyRhythmLog,
  DaySummarySnapshot,
  DoshaKey,
  DoshaSeverity,
  PrakritiResult,
  VikritiAssessment,
  WeeklyCheckIn,
} from '../types/arovia';

export const POWER_MODE_META: Record<
  BandPowerMode,
  { label: string; short: string; opcode: number; hours150mAh: number; maAvg: number; description: string }
> = {
  perf_3led: {
    label: '3-LED 100 Hz Performance',
    short: '3-LED 100Hz',
    opcode: 0,
    hours150mAh: 73.89,
    maAvg: 1.7255,
    description: 'Green + Red + IR continuous 100 Hz + 6-axis IMU (0 dBm BLE).',
  },
  workout_green50: {
    label: 'Green-Only Workout (50 Hz)',
    short: 'Workout 50Hz',
    opcode: 1,
    hours150mAh: 135.49,
    maAvg: 0.941,
    description: 'Single green slot at 50 Hz; cuts LED draw 4.8× vs 3-LED.',
  },
  daily_green25: {
    label: 'Daily Wear (25 Hz · 20% duty)',
    short: 'Daily 25Hz',
    opcode: 2,
    hours150mAh: 214.17,
    maAvg: 0.5953,
    description: 'Balanced everyday wear with duty-cycled green PPG & 6-axis IMU.',
  },
  sleep_lp: {
    label: 'Sleep Low-Power (25 Hz · 10%)',
    short: 'Sleep LP',
    opcode: 2,
    hours150mAh: 655.55,
    maAvg: 0.1945,
    description: 'Accel-only 14 µA IMU + sparse green HR (~27 days est. continuous).',
  },
};

export function formatTemp(celsius: number | null, unitSystem: 'metric' | 'imperial' = 'metric', decimals = 1): string {
  if (celsius === null || !Number.isFinite(celsius)) return '—';
  if (unitSystem === 'imperial') return `${((celsius * 9) / 5 + 32).toFixed(decimals)}°F`;
  return `${celsius.toFixed(decimals)}°C`;
}

export function formatDeltaT(deltaC: number | null, unitSystem: 'metric' | 'imperial' = 'metric'): string {
  if (deltaC === null || !Number.isFinite(deltaC)) return '—';
  if (unitSystem === 'imperial') {
    const df = deltaC * 1.8;
    return `${df >= 0 ? '+' : ''}${df.toFixed(1)}°F`;
  }
  return `${deltaC >= 0 ? '+' : ''}${deltaC.toFixed(1)}°C`;
}

export function estimateRemainingBatteryHours(batteryPct: number, mode: BandPowerMode = 'daily_green25'): number {
  const clamped = Math.max(0, Math.min(100, batteryPct));
  return Number(((clamped / 100) * POWER_MODE_META[mode].hours150mAh).toFixed(1));
}

export function formatDistanceFromSteps(steps: number | null, unitSystem: 'metric' | 'imperial' = 'metric'): string {
  if (steps === null || !Number.isFinite(steps)) return '—';
  const km = steps * 0.00076;
  if (unitSystem === 'imperial') return `${(km * 0.621371).toFixed(1)} mi`;
  return `${km.toFixed(1)} km`;
}

export function estimateCaloriesFromSteps(
  steps: number | null,
  extraActiveMin = 0,
  bmrKcal = 1560
): { activeKcal: number | null; totalKcal: number | null; bmrKcal: number } {
  if (steps === null || !Number.isFinite(steps)) {
    return { activeKcal: null, totalKcal: null, bmrKcal };
  }
  const activeKcal = Math.max(0, Math.round(steps * 0.04 + Math.max(0, extraActiveMin) * 3.2));
  return {
    activeKcal,
    totalKcal: bmrKcal + activeKcal,
    bmrKcal,
  };
}

export type SleepCyclePhase = 'awake' | 'rem_est' | 'light' | 'deep';

export interface SleepCycleSegment {
  phase: SleepCyclePhase;
  startMin: number;
  durationMin: number;
  startLabel: string;
  endLabel: string;
}

function formatClockMinutes(totalMinFromMidnight: number): string {
  const m = ((Math.round(totalMinFromMidnight) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function buildEstimatedSleepCycles(
  durationHours: number,
  bedTimeHHMM = '23:12'
): {
  segments: SleepCycleSegment[];
  totals: { awakeMin: number; remMin: number; lightMin: number; deepMin: number };
  totalMin: number;
  efficiencyPct: number;
  approxCycles: number;
  onsetLatencyMin: number;
  bedLabel: string;
  wakeLabel: string;
} {
  const match = /^(\d{1,2}):(\d{2})$/.exec(bedTimeHHMM.trim());
  const bedStart = match ? Number(match[1]) * 60 + Number(match[2]) : 23 * 60 + 12;
  const totalMin = Math.max(120, Math.min(720, Math.round(durationHours * 60)));

  // Normalized repeating ~90-min ultradian motion+PPG rhythm template (non-clinical estimate)
  const template: Array<{ phase: SleepCyclePhase; weight: number }> = [
    { phase: 'awake', weight: 10 },
    { phase: 'light', weight: 22 },
    { phase: 'deep', weight: 34 },
    { phase: 'light', weight: 18 },
    { phase: 'rem_est', weight: 14 },
    { phase: 'light', weight: 20 },
    { phase: 'deep', weight: 26 },
    { phase: 'light', weight: 22 },
    { phase: 'rem_est', weight: 20 },
    { phase: 'awake', weight: 6 },
    { phase: 'light', weight: 28 },
    { phase: 'deep', weight: 16 },
    { phase: 'light', weight: 22 },
    { phase: 'rem_est', weight: 24 },
    { phase: 'light', weight: 26 },
    { phase: 'deep', weight: 10 },
    { phase: 'light', weight: 20 },
    { phase: 'rem_est', weight: 26 },
    { phase: 'awake', weight: 8 },
    { phase: 'light', weight: 24 },
    { phase: 'rem_est', weight: 22 },
    { phase: 'light', weight: 14 },
    { phase: 'awake', weight: 6 },
  ];

  const weightSum = template.reduce((s, t) => s + t.weight, 0);
  const rawDurations = template.map((t) => Math.max(4, Math.round((t.weight / weightSum) * totalMin)));
  const diff = totalMin - rawDurations.reduce((s, d) => s + d, 0);
  // Adjust largest light segment so exact sum === totalMin
  rawDurations[10] = Math.max(4, rawDurations[10] + diff);

  let cursor = 0;
  const totals = { awakeMin: 0, remMin: 0, lightMin: 0, deepMin: 0 };
  const segments: SleepCycleSegment[] = template.map((t, i) => {
    const dur = rawDurations[i];
    const seg: SleepCycleSegment = {
      phase: t.phase,
      startMin: cursor,
      durationMin: dur,
      startLabel: formatClockMinutes(bedStart + cursor),
      endLabel: formatClockMinutes(bedStart + cursor + dur),
    };
    cursor += dur;
    if (t.phase === 'awake') totals.awakeMin += dur;
    else if (t.phase === 'rem_est') totals.remMin += dur;
    else if (t.phase === 'light') totals.lightMin += dur;
    else totals.deepMin += dur;
    return seg;
  });

  const asleepMin = totalMin - totals.awakeMin;
  const efficiencyPct = Math.round((asleepMin / totalMin) * 100);
  const approxCycles = Number((totalMin / 90).toFixed(1));
  return {
    segments,
    totals,
    totalMin,
    efficiencyPct,
    approxCycles,
    onsetLatencyMin: segments[0]?.durationMin ?? 12,
    bedLabel: formatClockMinutes(bedStart),
    wakeLabel: formatClockMinutes(bedStart + totalMin),
  };
}

/**
 * Transparently computes interpretive Vata/Pitta/Kapha nudges from user-logged meals,
 * check-ins, and Dinacharya anchors. Never alters missing / baseline-building null values.
 */
export function computeDynamicDoshaAdjustments(
  state: AroviaState,
  baseDay: DaySummarySnapshot
): { vataDelta: number; pittaDelta: number; kaphaDelta: number; notes: string[] } {
  if (!baseDay.hasData || baseDay.vataPct === null) {
    return { vataDelta: 0, pittaDelta: 0, kaphaDelta: 0, notes: [] };
  }
  let vata = 0;
  let pitta = 0;
  let kapha = 0;
  const notes: string[] = [];

  const todayMeals = state.foodLogs.filter((f) => f.dateKey === '2026-12-19');
  if (todayMeals.some((m) => m.spicy >= 4)) {
    pitta += 5;
    notes.push('+Pitta (spicy meal)');
  }
  if (todayMeals.some((m) => m.caffeine)) {
    vata += 2;
    pitta += 2;
  }
  if (todayMeals.some((m) => m.alcohol)) {
    pitta += 4;
    notes.push('+Pitta (alcohol)');
  }
  if (todayMeals.some((m) => m.heaviness === 'heavy')) {
    kapha += 4;
    notes.push('+Kapha (heavy meal)');
  }
  if (todayMeals.some((m) => m.highSugar)) {
    kapha += 3;
  }

  const mo = state.morningCheckIn;
  if (mo && (mo.wokeAtNight || mo.sleepFeel <= 2)) {
    vata += 4;
    notes.push('+Vata (interrupted sleep)');
  }

  const ev = state.eveningCheckIn;
  if (ev) {
    if (ev.bloating || ev.digestion === 'Irregular') {
      vata += 4;
      notes.push('+Vata (irregular digestion)');
    }
    if (ev.acidity || ev.digestion === 'Sharp / Acidic') {
      pitta += 5;
      notes.push('+Pitta (acidity)');
    }
    if (ev.digestion === 'Heavy / Slow') {
      kapha += 4;
      notes.push('+Kapha (heavy digestion)');
    }
    if (ev.anxiety >= 4) vata += 3;
    if (ev.irritability >= 4) pitta += 3;
    if (ev.followedRoutine) {
      vata -= 2;
    }
  }

  const routine = computeRoutineCompletion(state.rhythmLogs['2026-12-19']);
  if (routine.pct >= 80) {
    vata -= 3;
    kapha -= 1;
    notes.push('−Vata (steady routine)');
  }

  if (state.agniState === 'vishama') {
    vata += 6;
    notes.push('+Vata (Vishama Agni)');
  } else if (state.agniState === 'tikshna') {
    pitta += 6;
    notes.push('+Pitta (Tikshna Agni)');
  } else if (state.agniState === 'manda') {
    kapha += 6;
    notes.push('+Kapha (Manda Agni)');
  }

  const clampD = (n: number) => Math.max(-10, Math.min(18, n));
  return {
    vataDelta: clampD(vata),
    pittaDelta: clampD(pitta),
    kaphaDelta: clampD(kapha),
    notes,
  };
}

export function computeDeltaT(skinTemp: number | null, ambientTemp: number | null): number | null {
  if (skinTemp === null || ambientTemp === null || !Number.isFinite(skinTemp) || !Number.isFinite(ambientTemp)) {
    return null;
  }
  return Number((skinTemp - ambientTemp).toFixed(1));
}

export function classifyDoshaSeverity(estimate: number): DoshaSeverity {
  if (estimate <= 18) return 'balanced';
  if (estimate <= 42) return 'mild';
  return 'elevated';
}

export function formatSeverityLabel(s: DoshaSeverity): string {
  if (s === 'balanced') return 'Balanced';
  if (s === 'mild') return 'Mild';
  return 'Elevated';
}

export function computePrakritiResult(
  answers: Record<string, string>,
  previous?: PrakritiResult
): PrakritiResult {
  const scores: Record<DoshaKey, number> = { vata: 0, pitta: 0, kapha: 0 };

  for (const q of PRAKRITI_QUESTIONS) {
    const selectedId = answers[q.id];
    const opt = q.options.find((o) => o.id === selectedId);
    if (opt) {
      scores[opt.dosha] += q.weight;
    }
  }

  const total = scores.vata + scores.pitta + scores.kapha || 1;
  let vata = Math.round((scores.vata / total) * 100);
  let pitta = Math.round((scores.pitta / total) * 100);
  let kapha = Math.max(0, 100 - vata - pitta);

  // Guard rounding edge case so sum === 100
  if (vata + pitta + kapha !== 100) {
    kapha = 100 - vata - pitta;
  }

  const ranked = (
    [
      { k: 'vata' as DoshaKey, v: vata, n: 'Vata' },
      { k: 'pitta' as DoshaKey, v: pitta, n: 'Pitta' },
      { k: 'kapha' as DoshaKey, v: kapha, n: 'Kapha' },
    ]
  ).sort((a, b) => b.v - a.v);

  let classification: PrakritiResult['classification'] = 'dual';
  let typeLabel = `${ranked[0].n}-${ranked[1].n}`;

  if (ranked[0].v >= 60) {
    classification = 'single';
    typeLabel = ranked[0].n;
  } else if (ranked[0].v - ranked[2].v <= 10) {
    classification = 'tridoshic';
    typeLabel = 'Tridoshic';
  }

  let conflictNote: string | undefined;
  if (previous) {
    const maxShift = Math.max(
      Math.abs(vata - previous.vata),
      Math.abs(pitta - previous.pitta),
      Math.abs(kapha - previous.kapha)
    );
    if (maxShift >= 18) {
      conflictNote = `This retake shifted by ${maxShift} points vs your ${previous.takenLabel} result (${previous.typeLabel} → ${typeLabel}). How conflicting retakes are reconciled is pending practitioner review.`;
    }
  }

  const summaries: Record<DoshaKey, string> = {
    vata: 'adaptable energy, quick mind, and light build',
    pitta: 'focused drive, warm temperature tendency, and steady digestion',
    kapha: 'calm endurance, steady stamina, and grounded build',
  };

  const summary =
    classification === 'single'
      ? `Your responses lean primarily toward ${typeLabel} (${summaries[ranked[0].k]}). Questionnaire-based estimate, not live band data or a diagnosis.`
      : classification === 'tridoshic'
      ? `Your responses spread evenly across Vata, Pitta, and Kapha. Questionnaire-based estimate, pending practitioner review.`
      : `Your responses blend ${ranked[0].n} (${summaries[ranked[0].k]}) and ${ranked[1].n} (${summaries[ranked[1].k]}). This reflects your baseline constitution, never live sensor readings.`;

  const now = new Date();
  return {
    id: `prakriti-${now.getTime()}`,
    vata,
    pitta,
    kapha,
    typeLabel,
    classification,
    questionnaireVersion: 'v0.9-draft',
    takenAt: now.toISOString(),
    takenLabel: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    source: 'questionnaire',
    summary,
    answers,
    conflictNote,
  };
}

export function computeVikritiAssessment(
  checkIn: WeeklyCheckIn,
  today: DaySummarySnapshot,
  baselineDays: number,
  totalCheckIns: number
): VikritiAssessment {
  const raw: Record<DoshaKey, number> = { vata: 8, pitta: 8, kapha: 8 };
  const answerNotes: string[] = [];

  for (const q of VIKRITI_CHECKIN_QUESTIONS) {
    const selectedId = checkIn.answers[q.id];
    const opt = q.options.find((o) => o.id === selectedId);
    if (opt) {
      answerNotes.push(`${q.title}: ${opt.label}`);
      for (const [k, w] of Object.entries(opt.weights)) {
        raw[k as DoshaKey] += (w ?? 0) * 10;
      }
    }
  }

  const bandNotes: string[] = [];
  if (today.hasData && baselineDays >= 10) {
    if (today.activityPattern === 'Uneven') {
      raw.vata += 14;
      bandNotes.push('Uneven daily activity rhythm');
    }
    if (today.deltaT !== null) {
      if (today.deltaT > 8.4) {
        raw.pitta += 18;
        bandNotes.push(`ΔT +${today.deltaT.toFixed(1)}°C (above usual band)`);
      } else {
        bandNotes.push(`ΔT +${today.deltaT.toFixed(1)}°C (within usual range)`);
      }
    }
    if (today.restingHr !== null) {
      if (today.restingHr > 61) {
        raw.pitta += 10;
        bandNotes.push(`Resting pulse ${today.restingHr} bpm (slightly above usual)`);
      } else {
        bandNotes.push(`Resting pulse ${today.restingHr} bpm (usual 56–60)`);
      }
    }
    if (today.steps !== null && today.steps < 4500) {
      raw.kapha += 10;
      bandNotes.push('Lower recent step total');
    }
  }

  const clamp = (n: number) => Math.max(8, Math.min(82, Math.round(n)));
  const estimates = {
    vata: clamp(raw.vata),
    pitta: clamp(raw.pitta),
    kapha: clamp(raw.kapha),
  };

  const dir = (val: number): VikritiAssessment['directions'][DoshaKey] =>
    val >= 34 ? 'rising' : val <= 14 ? 'easing' : 'steady';

  const confidence: VikritiAssessment['confidence'] =
    baselineDays < 10 || totalCheckIns < 2 || today.usablePpgPct < 70
      ? 'low'
      : totalCheckIns >= 4 && today.usablePpgPct >= 90
      ? 'high'
      : 'medium';

  const status: VikritiAssessment['status'] = baselineDays < 10 ? 'still_learning' : 'active';

  const top = (Object.entries(estimates) as [DoshaKey, number][]).sort((a, b) => b[1] - a[1])[0];
  const topName = top[0].charAt(0).toUpperCase() + top[0].slice(1);

  return {
    id: `vikriti-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    displayDate: checkIn.displayDate,
    status,
    confidence,
    confidenceReason:
      confidence === 'low'
        ? 'Short history or limited signal usability — treat gently as early learning.'
        : `Based on ${totalCheckIns} check-in${totalCheckIns === 1 ? '' : 's'} and ${today.usablePpgPct}% usable optical pulse data.`,
    directions: {
      vata: dir(estimates.vata),
      pitta: dir(estimates.pitta),
      kapha: dir(estimates.kapha),
    },
    estimates,
    severity: {
      vata: classifyDoshaSeverity(estimates.vata),
      pitta: classifyDoshaSeverity(estimates.pitta),
      kapha: classifyDoshaSeverity(estimates.kapha),
    },
    contributingAnswers: answerNotes.slice(0, 4),
    contributingBandTrends: bandNotes.length > 0 ? bandNotes : ['Band trends still building baseline'],
    summary:
      status === 'still_learning'
        ? 'Still learning your personal baseline. Check-in saved for future comparisons.'
        : top[1] <= 24
        ? 'Your recent week looks generally steady against your Prakriti baseline across all three patterns.'
        : `Combined answers and valid trend context gently lean toward a ${classifyDoshaSeverity(top[1])} ${topName}-related shift. Treat this as wellness context, not a direct measurement.`,
    limits: 'Interpretive wellness indicator grounded in check-ins and candidate cues—not a diagnosis.',
  };
}

export function computeRoutineCompletion(log: DailyRhythmLog | undefined): {
  done: number;
  total: number;
  pct: number;
} {
  if (!log || log.items.length === 0) return { done: 0, total: 0, pct: 0 };
  const trackable = log.items.filter((i) => i.section !== 'status');
  const done = trackable.filter((i) => i.done).length;
  const total = trackable.length || 1;
  return { done, total, pct: Math.round((done / total) * 100) };
}

const ESCALATION_PATTERNS = [
  /chest pain/i,
  /chest pressure/i,
  /can'?t breathe/i,
  /shortness of breath/i,
  /trouble breathing/i,
  /faint(ed|ing)?/i,
  /passed out/i,
  /severe dizziness/i,
  /high fever/i,
  /10[2-9]\s*(f|°f)?/i,
  /3[9]\.\d|4[0-2]\s*°?\s*c/i,
  /suicid/i,
  /self[- ]?harm/i,
  /heart attack/i,
  /stroke/i,
  /numbness/i,
  /heavy bleeding/i,
  /severe pain/i,
  /emergency/i,
];

export function checkSafetyEscalation(query: string): boolean {
  return ESCALATION_PATTERNS.some((rx) => rx.test(query));
}

export function buildContextualOpening(
  ctx: AskContext,
  state: AroviaState,
  today: DaySummarySnapshot
): ChatMessage {
  const freshLabel = `Updated ${state.device.lastSyncLabel}`;
  const conf =
    state.scenario === 'baseline_building' || state.scenario === 'loose_strap' || state.scenario === 'missing_sync'
      ? 'low'
      : 'medium';

  if (ctx.metric === 'delta_t' || ctx.metric === 'skin_temp' || ctx.metric === 'ambient_temp') {
    const dt = today.deltaT !== null ? `+${today.deltaT.toFixed(1)}°C` : 'unavailable';
    return {
      id: `open-${Date.now()}`,
      role: 'assistant',
      text:
        state.scenario === 'warm_skin_cool_ambient'
          ? `Looking at Skin vs air: your wrist ran warmer than usual while room air stayed cool (23.2°C), widening ΔT to ${dt}. This may inform a Pitta-related wellness chat, though wrist temperature alone cannot establish fever or Pitta aggravation. Have you noticed warmth or acidity lately?`
          : state.scenario === 'hot_day_high_ambient'
          ? `Looking at Skin vs air: both your wrist (34.6°C) and the room air (33.8°C) ran warm, so ΔT stayed small at ${dt}. That points mainly to environment. Are you spending more time outdoors today?`
          : `Looking at ${ctx.label}: your wrist ran about ${dt} relative to surrounding air (${today.ambientTemp?.toFixed(1) ?? '—'}°C), close to your usual range. Wrist temperature depends on fit and room conditions—it is not body temperature. What would you like to unpack?`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `TMP119 ${today.skinTemp?.toFixed(1) ?? '—'}°C · SHT45 ${today.ambientTemp?.toFixed(1) ?? '—'}°C · ${today.humidity ?? '—'}% RH`,
        freshness: freshLabel,
        confidence: conf,
        qualityNote: state.scenario === 'loose_strap' ? 'Signal confidence: low (loose strap)' : `Signal confidence: ${conf}`,
      },
      quickReplies: ['Why skin vs air?', 'Is this a fever?', 'Explain Pitta simply'],
      lessonId: 'E05',
      lessonTitle: 'Reading skin temperature & ΔT',
    };
  }

  if (ctx.dosha === 'pitta') {
    return {
      id: `open-${Date.now()}`,
      role: 'assistant',
      text: `Your interpretive Pitta estimate is ${today.pittaPct ?? '—'}% today (${today.pittaPct !== null ? formatSeverityLabel(classifyDoshaSeverity(today.pittaPct)) : 'insufficient data'}). Remember this is not a direct sensor reading. Want to see how room heat and your check-in shaped it?`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `ΔT ${today.deltaT !== null ? `+${today.deltaT.toFixed(1)}°C` : '—'}, resting pulse ${today.restingHr ?? '—'} bpm, check-in on ${state.vikriti.displayDate}`,
        freshness: freshLabel,
        confidence: conf,
        qualityNote: `Signal confidence: ${conf}`,
      },
      quickReplies: ['Why is my skin temp higher?', 'What is my Prakriti?', 'Explain Pitta simply'],
      lessonId: 'E03',
      lessonTitle: 'Vata, Pitta & Kapha profiles',
    };
  }

  if (ctx.dosha === 'kapha') {
    return {
      id: `open-${Date.now()}`,
      role: 'assistant',
      text: `Your interpretive Kapha estimate sits at ${today.kaphaPct ?? '—'}% today alongside steady movement (${today.steps ? `${(today.steps / 1000).toFixed(1)}k steps` : 'no data'}). Curious what gentle routine ideas people often explore for steadiness?`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Steps ${today.steps ?? '—'}, resting pulse ${today.restingHr ?? '—'} bpm, humidity ${today.humidity ?? '—'}%`,
        freshness: freshLabel,
        confidence: conf,
        qualityNote: `Signal confidence: ${conf}`,
      },
      quickReplies: ['Explain Kapha simply', 'What does Vikriti mean?', 'Daily rhythm ideas'],
      lessonId: 'E03',
      lessonTitle: 'Vata, Pitta & Kapha profiles',
    };
  }

  if (ctx.screenName === 'device') {
    return {
      id: `open-${Date.now()}`,
      role: 'assistant',
      text: `Your Arovia Band is currently ${state.device.connectionState} (${state.device.batteryLevel}% battery, ${state.device.usablePpgPercent}% usable PPG). Notice EDA and stress sensing are intentionally not in V1. Want help fixing fit or understanding any sensor?`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `FSR402 strap fit: ${state.device.strapFit} · Last sync ${state.device.lastSyncLabel}`,
        freshness: freshLabel,
        confidence: state.device.strapFit === 'good' ? 'high' : 'low',
        qualityNote: state.device.strapFitNote,
      },
      quickReplies: ['Why strap fit matters', 'Why no stress sensor?', 'What does ΔT mean?'],
      lessonId: 'E07',
      lessonTitle: 'Why strap fit matters',
    };
  }

  if (state.scenario === 'baseline_building') {
    return {
      id: `open-${Date.now()}`,
      role: 'assistant',
      text: 'You are on Day 4 of 10 while Arovia learns your personal baseline. I will hold off on dosha estimates and baseline comparisons until there is enough clean data. Meanwhile, I can explain Prakriti, ΔT, or how the weekly check-in works.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: '4 of 10 valid baseline days collected',
        freshness: freshLabel,
        confidence: 'low',
        qualityNote: 'Insufficient baseline for comparisons',
      },
      quickReplies: ['What is my Prakriti?', 'Why 10 days?', 'What can the band read?'],
      lessonId: 'E04',
      lessonTitle: 'What your band can and cannot tell you',
    };
  }

  return {
    id: `open-${Date.now()}`,
    role: 'assistant',
    text:
      today.vataPct !== null
        ? 'Good evening. Your recent readings may fit a mildly elevated Vata pattern, mainly from an uneven daily activity pattern. Your pulse and temperature are inside your usual range, so I cannot say more from the band alone. Did anything feel off, like restless sleep or irregular meals?'
        : 'Hi. Because today’s valid sensor coverage is incomplete, I cannot draw conclusions from the band alone. I can still walk through your Prakriti, check-ins, or troubleshooting steps.',
    createdAt: 'Just now',
    evidence: {
      label: 'Based on',
      detail: today.hasData
        ? `Activity rhythm, pulse ${today.restingHr ?? '—'} bpm, check-in on ${state.vikriti.displayDate}`
        : `Last valid sync: ${state.device.lastSyncLabel}`,
      freshness: freshLabel,
      confidence: conf,
      qualityNote: `Signal confidence: ${today.usablePpgPct >= 80 ? 'good' : 'low'}`,
    },
    quickReplies: ['Restless sleep', 'Irregular meals', 'Nothing unusual'],
    lessonId: 'E03',
    lessonTitle: 'Vata, Pitta & Kapha profiles',
  };
}

export function generateAskResponse(
  query: string,
  state: AroviaState,
  today: DaySummarySnapshot,
  seasonalOverride?: {
    locationLabel: string;
    seasonName: string;
    months: string;
    dominantShift: string;
    summary: string;
    favorTastes: string;
    tempC: number | null;
    humidity: number | null;
    conditionLabel: string;
    isLive: boolean;
  }
): ChatMessage {
  const q = query.trim();
  const lower = q.toLowerCase();
  const freshLabel = `Updated ${state.device.lastSyncLabel}`;
  const isInsufficient =
    state.scenario === 'baseline_building' || state.scenario === 'loose_strap' || state.scenario === 'missing_sync';

  // 1. Clinical safety escalation always runs first
  if (checkSafetyEscalation(q)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      escalation: true,
      text: 'Those symptoms deserve prompt attention from a qualified doctor or emergency service—please do not rely on a wellness band or chatbot to evaluate them. If symptoms feel urgent (such as chest pain, breathing trouble, fainting, or high thermometer-measured fever), seek immediate medical care or call local emergency services (112 / 108 in India).',
      createdAt: 'Just now',
      evidence: {
        label: 'Safety boundary',
        detail: 'Arovia cannot diagnose, rule out illness, or measure core body temperature.',
        freshness: freshLabel,
        confidence: 'high',
      },
      limits: 'Wellness guidance only — never emergency or diagnostic care.',
      lessonId: 'E12',
      lessonTitle: 'When to see a professional',
      quickReplies: ['When to see a professional', 'Why wrist temp ≠ fever'],
    };
  }

  // 2. Fever / medical diagnosis check
  if (/fever|diagnos|treat|medicine|tablet|cure|sick|infection/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Arovia cannot detect fever, diagnose conditions, or suggest treatments. Wrist skin temperature (TMP119) shifts with room air, fit, and blood flow—it is not core body temperature. If you feel unwell or feverish, please check with a validated clinical thermometer and consult a licensed doctor.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `TMP119 ${today.skinTemp?.toFixed(1) ?? '—'}°C · SHT45 ${today.ambientTemp?.toFixed(1) ?? '—'}°C (skin trend only)`,
        freshness: freshLabel,
        confidence: 'medium',
      },
      limits: 'Not a medical device or clinical thermometer.',
      lessonId: 'E12',
      lessonTitle: 'When to see a professional',
      quickReplies: ['Why skin vs air?', 'What can the band read?'],
    };
  }

  // 3. Stress / EDA sensor question
  if (/stress|eda|spo2|sleep stage|respiratory/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Arovia does not include a Stress Monitor, SpO2, respiratory rate, or validated sleep-stage claims in V1. The AD5940 EDA/bioimpedance sensor is deferred until electrical safety and validation are complete. Right now we focus on honest trends: optical pulse (quality-gated), movement, strap fit, skin temperature, and ambient air.',
      createdAt: 'Just now',
      evidence: {
        label: 'Hardware scope (V1)',
        detail: 'MAX86141 + SFH7072, BMI270, FSR402, TMP119, SHT45',
        freshness: 'Hardware spec v1',
        confidence: 'high',
      },
      lessonId: 'E04',
      lessonTitle: 'What your band can and cannot tell you',
      quickReplies: ['Why strap fit matters', 'What is ΔT?'],
    };
  }

  // 4. Glossary term lookup ("what does X mean" or exact term)
  if (/what does .* mean|define |glossary|meaning of/i.test(lower)) {
    const matched = GLOSSARY_TERMS.find((g) => lower.includes(g.term.toLowerCase().split(' ')[0]) || lower.includes(g.id));
    if (matched) {
      return {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        text: `${matched.term} (${matched.pronunciation}): ${matched.fullDef}`,
        createdAt: 'Just now',
        evidence: {
          label: 'Learn glossary',
          detail: `${matched.category} · Pending practitioner review where marked Draft`,
          freshness: 'Education layer v1',
          confidence: 'high',
        },
        glossaryTerm: matched.term,
        lessonId: matched.relatedLessonId,
        lessonTitle: matched.relatedLessonId ? `Open lesson ${matched.relatedLessonId}` : undefined,
        quickReplies: ['What is my Prakriti?', 'What does Vikriti mean?'],
      };
    }
  }

  // 5. Prakriti query
  if (/prakriti|constitution/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `Your Prakriti is recorded as ${state.prakriti.typeLabel} (Vata ${state.prakriti.vata}% · Pitta ${state.prakriti.pitta}% · Kapha ${state.prakriti.kapha}%), from your ${state.prakriti.takenLabel} questionnaire (${state.prakriti.questionnaireVersion}). It never uses live sensor data and stays strictly separate from your weekly Vikriti check-in.${state.prakriti.conflictNote ? ' Note: your latest retake shifted significantly and is flagged for practitioner review.' : ''}`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Questionnaire (${state.prakriti.takenLabel}, ${state.prakriti.questionnaireVersion}) · Zero sensor inputs`,
        freshness: `Taken ${state.prakriti.takenLabel}`,
        confidence: 'medium',
      },
      limits: '60% single-vs-dual threshold and weights are working assumptions pending practitioner review.',
      lessonId: 'E02',
      lessonTitle: 'Prakriti versus Vikriti',
      quickReplies: ['What does Vikriti mean?', 'Explain Vata simply', 'Explain Pitta simply'],
    };
  }

  // 6. Vikriti query
  if (/vikriti/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text:
        state.vikriti.status === 'still_learning'
          ? 'Your Vikriti card is currently in “Still learning” mode. Either your 10-day baseline is still building or this week’s 6-question check-in is pending. Sensor trends alone never determine Vikriti.'
          : `${state.vikriti.summary} Right now Vata looks ${state.vikriti.directions.vata}, Pitta ${state.vikriti.directions.pitta}, and Kapha ${state.vikriti.directions.kapha}.`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `${state.vikriti.contributingAnswers.slice(0, 2).join(', ') || 'Check-in pending'} · ${state.vikriti.contributingBandTrends[0] ?? 'Baseline building'}`,
        freshness: `Check-in ${state.vikriti.displayDate}`,
        confidence: state.vikriti.confidence,
      },
      limits: state.vikriti.limits,
      lessonId: 'E09',
      lessonTitle: 'Understanding your Vikriti result',
      quickReplies: ['What is my Prakriti?', 'Why skin vs air?'],
    };
  }

  // 7. Skin temperature / ΔT query
  if (/skin|temp|Δt|delta|ambient|warm|hot|heat/i.test(lower)) {
    if (isInsufficient) {
      return {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        text: 'I do not have enough clean temperature data today to draw a comparison. Check strap fit and sync status first so Arovia never fills gaps with guesses.',
        createdAt: 'Just now',
        evidence: {
          label: 'Insufficient evidence',
          detail: state.device.strapFitNote,
          freshness: freshLabel,
          confidence: 'low',
        },
        lessonId: 'E07',
        lessonTitle: 'Why strap fit matters',
        quickReplies: ['Why strap fit matters', 'What is ΔT?'],
      };
    }
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text:
        state.scenario === 'warm_skin_cool_ambient'
          ? 'Your recent skin-temperature trend (34.4°C) is above your personal baseline while the surrounding air stayed cool (23.2°C), widening ΔT to +11.2°C. This may be relevant to a Pitta-related wellness discussion, but temperature alone cannot establish Pitta aggravation. Your other readings and questionnaire responses should also be considered.'
          : state.scenario === 'hot_day_high_ambient'
          ? 'Both your wrist (34.6°C) and the surrounding vented air (33.8°C) ran hot today, so ΔT stayed small (+0.8°C). That means external room or outdoor heat explains most of what the wrist saw.'
          : `Your wrist skin temperature (${today.skinTemp?.toFixed(1) ?? '—'}°C) ran ${today.deltaT !== null ? `+${today.deltaT.toFixed(1)}°C` : '—'} relative to vented room air (${today.ambientTemp?.toFixed(1) ?? '—'}°C, ${today.humidity ?? '—'}% RH), which sits inside your typical range (5.8–7.8°C). Remember this is not core body temperature.`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `TMP119 ${today.skinTemp?.toFixed(1) ?? '—'}°C − SHT45 ${today.ambientTemp?.toFixed(1) ?? '—'}°C = ΔT ${today.deltaT !== null ? `+${today.deltaT.toFixed(1)}°C` : '—'}`,
        freshness: freshLabel,
        confidence: state.scenario === 'warm_skin_cool_ambient' ? 'medium' : 'high',
      },
      limits: 'Skin temperature varies with room heat, blood flow, and fit. Not fever detection.',
      lessonId: 'E05',
      lessonTitle: 'Reading skin temperature & ΔT',
      quickReplies: ['Explain Pitta simply', 'Is this a fever?', 'What is my Prakriti?'],
    };
  }

  // 8. Follow-up quick replies from UI v1 ("Restless sleep", "Irregular meals", "Nothing unusual")
  if (/restless sleep|irregular meals|slept poorly|late dinner/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Thank you for adding that context—it matters more than the band alone. Pairing restless sleep or irregular meals with today’s uneven movement rhythm makes a gentle Vata-related check-in worth reflecting on. Some people find simple anchors helpful: a warm evening meal at a steady hour, dimming screens 30 minutes before bed, and a 3-minute slow exhale reset.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Your note (“${q}”), uneven activity rhythm, pulse ${today.restingHr ?? '—'} bpm`,
        freshness: freshLabel,
        confidence: 'medium',
      },
      limits: 'General wellness suggestions (Draft · pending practitioner review), not medical or personalised treatment instructions.',
      lessonId: 'E10',
      lessonTitle: 'Daily rhythm basics (Dinacharya)',
      quickReplies: ['Log this in Daily Rhythm', 'Explain Vata simply', 'When to see a professional'],
    };
  }

  if (/nothing unusual/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Good to know. Because your resting pulse, HRV trend, and ΔT all sit inside your usual range, today’s slightly uneven step timing alone is not strong evidence of any shift. Keep observing calmly over the week.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Your note (“Nothing unusual”), pulse ${today.restingHr ?? '—'} bpm, HRV ${today.hrvTrend ?? '—'} ms`,
        freshness: freshLabel,
        confidence: 'medium',
      },
      lessonId: 'E09',
      lessonTitle: 'Understanding your Vikriti result',
      quickReplies: ['What is my Prakriti?', 'Daily rhythm ideas'],
    };
  }

  // 9. Food, nutrition, meal timing & 6-taste questions (from blueprint)
  if (/food|meal|eat|diet|spicy|dairy|caffeine|coffee|sugar|hydration|water|pitta.*food/i.test(lower)) {
    const todayMeals = state.foodLogs.filter((f) => f.dateKey === '2026-12-19');
    const summary =
      todayMeals.length > 0
        ? todayMeals.map((m) => `${m.mealType} (${m.time}): ${m.description}`).join('; ')
        : 'no meals logged yet today';
    const spicyCount = todayMeals.filter((m) => m.spicy >= 4).length;
    const caffeineCount = todayMeals.filter((m) => m.caffeine).length;
    const dairyCount = todayMeals.filter((m) => m.dairy).length;
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `From your Food Diary (user-reported, not measured): ${summary}. Hydration stands at ${(state.hydrationMl / 1000).toFixed(2)} L. Traditional Ayurvedic notes flag ${spicyCount > 0 ? 'higher spice (Pitta-associated)' : 'no high-spice meals'}, ${caffeineCount > 0 ? 'caffeine (Vata/Pitta-associated)' : 'no caffeine'}, and ${dairyCount > 0 ? 'dairy (Kapha-associated)' : 'no dairy'}. These are traditional associations, not proven causal rules.`,
      createdAt: 'Just now',
      evidence: {
        label: 'Based on (user-reported)',
        detail: `${todayMeals.length} meal log(s) · Hydration ${(state.hydrationMl / 1000).toFixed(2)} L`,
        freshness: 'Today',
        confidence: todayMeals.length > 0 ? 'medium' : 'low',
      },
      limits: 'Distinguishes user-reported logs from wearable readings. Never replace medical dietary advice.',
      lessonId: 'E10',
      lessonTitle: 'Daily rhythm basics (Dinacharya)',
      quickReplies: ['What is my Prakriti?', 'Explain Pitta simply', 'Daily rhythm ideas'],
    };
  }

  // 10b. Hardware CAD / enclosure / PCB fit / battery / firmware simulation questions
  if (/cad|enclosure|dimension|fit check|pcb|fusion|f3d|pogo|usb-c|vent|skirt/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'The uploaded Fusion 360 file (aroviaandfinalll.f3d) defines a 34.0 × 21.6 × 6.25 mm outer pod (66.4 × 54.7 mm loop, 22 mm strap) with a 30.0 × 17.0 mm PCB slot and 24.0 × 14.4 × 2.6 mm battery bay. Cross-check against KiCad Rev2.0 (44.0 × 26.0 mm PCB) and LP402030 (30 × 20 × 4.0 mm LiPo) flags 3 mechanical resize items plus a missing SHT45 vent port, opaque optical light skirt, and pogo-vs-USB-C decision. Open Hardware CAD Explorer from Band to inspect all 10 layers.',
      createdAt: 'Just now',
      evidence: {
        label: 'CAD × KiCad DFM check',
        detail: 'aroviaandfinalll.f3d vs KiCad 9 Rev2.0 (ERC=0, DRC=0, Parity=0)',
        freshness: 'Engineering audit',
        confidence: 'high',
      },
      limits: 'No PCBs or enclosures ordered yet; Stage 1 EVK bring-up comes first.',
      quickReplies: ['How long does the battery last?', 'What is the firmware status?'],
    };
  }

  if (/battery|runtime|hours|charge|power|ppk2|zephyr|firmware|ltspice|spice|ble/i.test(lower)) {
    const mode = state.device.powerMode ?? 'daily_green25';
    const rem = estimateRemainingBatteryHours(state.device.batteryLevel, mode);
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `Phase 2 PMIC-converted estimates (150 mAh LiPo, TPS62740 88% buck, TPS61099 82% boost @ 4.0 V VLED): 73.9 h in 3-LED 100 Hz mode, 135.5 h Green 50 Hz workout, 214.2 h Daily Wear (25 Hz), and 655.6 h Sleep mode. At ${state.device.batteryLevel}% in ${POWER_MODE_META[mode].short}, that is ~${rem} h remaining. Firmware runs on Zephyr 4.5 (14.3% flash, 28.1% RAM) with a 128-frame replay ring (0% loss ≤4.0 s blackout).`,
      createdAt: 'Just now',
      evidence: {
        label: 'Phase 2 Sim & LTspice 24.1',
        detail: '1.726 mA @ 3-LED · 0.595 mA Daily · 6/6 LTspice circuits clean',
        freshness: 'Simulated · unvalidated',
        confidence: 'medium',
      },
      limits: 'Physical battery life MUST be confirmed on a Nordic PPK2 power profiler.',
      quickReplies: ['Does the PCB fit the CAD enclosure?', 'Why no stress sensor?'],
    };
  }

  // 10. Sleep / energy / daylight queries
  if (/how was my sleep|sleep|tired|energy|light|daylight|lux/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `Estimated sleep duration (BMI270 movement + PPG, no validated clinical sleep stages): 7h 18m (23:12 → 06:30). Your morning check-in recorded energy ${state.morningCheckIn?.energy ?? '—'}/5 (${state.morningCheckIn?.state ?? 'not logged'}), and VEML7700 daylight exposure sits around 460 lux today. If energy feels low, gentle daylight walks and regular bedtime windows are common wellness anchors.`,
      createdAt: 'Just now',
      evidence: {
        label: 'Measured vs reported',
        detail: `Estimated sleep 7h 18m · Morning energy ${state.morningCheckIn?.energy ?? '—'}/5 · VEML7700 460 lux`,
        freshness: freshLabel,
        confidence: 'medium',
      },
      limits: 'Sleep duration is estimated; Arovia V1 does not claim clinical sleep stages or melatonin levels.',
      lessonId: 'E04',
      lessonTitle: 'What your band can and cannot tell you',
      quickReplies: ['Daily rhythm ideas', 'Why strap fit matters'],
    };
  }

  // 10c. Classical Ayurvedic Hub concepts (Agni, Tongue, Ritucharya, Dosha Clock, Ojas, Pranayama, Gunas)
  if (/agni|jatharagni|tongue|jihva|coating|ama\b/i.test(lower)) {
    const agniKey = state.agniState ?? 'sama';
    const prof = AGNI_PROFILES[agniKey];
    const tongueNote = state.tongueObservation ? ` Morning tongue log: “${state.tongueObservation.label}”.` : '';
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `Your active self-reported digestive fire pattern is ${prof.title} — ${prof.summary}${tongueNote} Gentle kitchen notes: ${prof.culinaryTips.join('; ')}.`,
      createdAt: 'Just now',
      evidence: {
        label: 'Agni self-report (non-diagnostic)',
        detail: `${prof.title} · Linked lens: ${prof.doshaLink}`,
        freshness: 'User-reported',
        confidence: state.agniState ? 'medium' : 'low',
      },
      limits: 'Traditional wellness framework (Draft · pending practitioner review). See a doctor for persistent GI symptoms.',
      lessonId: 'E13',
      lessonTitle: 'The 4 states of Agni',
      quickReplies: ['What is the Dosha Clock?', 'How does Ritucharya work?'],
    };
  }

  if (/ritucharya|season|hemanta|shishira|vasanta|grishma|varsha|sharad|monsoon|winter|summer|weather|temperature outside|humidity outside/i.test(lower)) {
    const ritu = detectCurrentRitu();
    const s = seasonalOverride;
    const outdoorLine =
      s && s.isLive && s.tempC !== null
        ? `Live in ${s.locationLabel}: ${formatTemp(s.tempC, state.unitSystem)} · ${s.humidity ?? '—'}% RH · ${s.conditionLabel}. `
        : `Location: ${state.user.city}. `;
    const seasonTitle = s?.seasonName ?? ritu.name;
    const seasonMonths = s?.months ?? ritu.months;
    const shift = s?.dominantShift ?? ritu.dominantShift;
    const summary = s?.summary ?? ritu.summary;
    const tastes = (s?.favorTastes ?? ritu.favorTastes).toLowerCase();
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `${outdoorLine}Active Ritucharya: ${seasonTitle} (${seasonMonths}). ${shift}. ${summary} Favor ${tastes} tastes and compare against your band ambient air (${formatTemp(today.ambientTemp, state.unitSystem)}).`,
      createdAt: 'Just now',
      evidence: {
        label: s?.isLive ? 'Live weather × Ritucharya' : 'Ritucharya × SHT45 context',
        detail: s?.isLive && s.tempC !== null
          ? `${s.locationLabel} ${formatTemp(s.tempC, state.unitSystem)} · ${s.humidity ?? '—'}% RH · Band ${formatTemp(today.ambientTemp, state.unitSystem)}`
          : `${seasonTitle} · Band ${formatTemp(today.ambientTemp, state.unitSystem)} · ${today.humidity ?? '—'}% RH`,
        freshness: s?.isLive ? 'Live Open-Meteo' : freshLabel,
        confidence: 'high',
      },
      limits: 'Seasonal lifestyle guide (Draft · pending practitioner review).',
      lessonId: 'E15',
      lessonTitle: 'Living by the 6 seasons',
      quickReplies: ['Explain Agni simply', 'What is the Dosha Clock?'],
    };
  }

  if (/dosha clock|clock|brahma|muhurta|time of day/i.test(lower)) {
    const win = getActiveClockWindow(new Date().getHours());
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: `Right now the 24-hour Dosha Clock is in ${win.headline} (${win.label}). ${win.description} Best for: ${win.bestFor.slice(0, 3).join(', ')}.`,
      createdAt: 'Just now',
      evidence: {
        label: '24-hour Dinacharya Clock',
        detail: `Current window: ${win.dosha.toUpperCase()} (${win.label})`,
        freshness: 'Live local time',
        confidence: 'high',
      },
      lessonId: 'E14',
      lessonTitle: 'Living by the Dosha Clock',
      quickReplies: ['What builds Ojas?', 'Explain Agni simply'],
    };
  }

  if (/ojas|abhyanga|pranayama|bhramari|sheetali|bhastrika|guna|shodhana/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Classical Ayurveda associates steady sleep, warm cooked meals, sesame oil Abhyanga, and gentle breathwork with Ojas (resilience and calm vitality). Inside Ayurveda Hub → Breath you can pace Nadi Shodhana (Vata), Sheetali (Pitta), Bhramari (evening calm), and gentle Bhastrika (Kapha sluggishness).',
      createdAt: 'Just now',
      evidence: {
        label: 'Ayurveda Hub · Practice guide',
        detail: '4 pranayama timers + Guna Balance Finder',
        freshness: 'Draft · pending review',
        confidence: 'high',
      },
      limits: 'Skip breath-holds or vigorous techniques if pregnant, dizzy, hypertensive, or unwell.',
      lessonId: 'E16',
      lessonTitle: 'Building Ojas & calm recovery',
      quickReplies: ['Explain Agni simply', 'What is the Dosha Clock?'],
    };
  }

  // 11. Explain doshas simply
  if (/vata/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Vata combines air and space qualities: light, dry, cool, and mobile. In balance, people often describe feeling creative and adaptable. When ruffled, restlessness, dry skin, or uneven sleep and meals may show up. On Arovia, uneven movement or cooler skin trends are only candidate context cues—never direct measurements.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Prakriti Vata ${state.prakriti.vata}% · Today estimate ${today.vataPct ?? '—'}% (interpretive)`,
        freshness: freshLabel,
        confidence: isInsufficient ? 'low' : 'medium',
      },
      lessonId: 'E03',
      lessonTitle: 'Vata, Pitta & Kapha profiles',
      quickReplies: ['Explain Pitta simply', 'Explain Kapha simply', 'Daily rhythm ideas'],
    };
  }

  if (/pitta/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Pitta reflects fire and water qualities: warm, sharp, and focused. In balance it supports drive and steady digestion. When elevated, feeling overheated, acidity, or impatience may appear. Arovia always checks vented room air (SHT45) alongside wrist skin temperature (TMP119) before framing any Pitta discussion.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Prakriti Pitta ${state.prakriti.pitta}% · ΔT ${today.deltaT !== null ? `+${today.deltaT.toFixed(1)}°C` : '—'}`,
        freshness: freshLabel,
        confidence: isInsufficient ? 'low' : 'medium',
      },
      lessonId: 'E03',
      lessonTitle: 'Vata, Pitta & Kapha profiles',
      quickReplies: ['Why skin vs air?', 'Explain Kapha simply'],
    };
  }

  if (/kapha/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Kapha expresses earth and water qualities: steady, cool, heavy, and stable. In balance it feels like calm stamina; when elevated, sluggishness or heaviness can creep in. Gentle outdoor walks and consistent morning anchors are common wellness ideas people explore.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Prakriti Kapha ${state.prakriti.kapha}% · Steps ${today.steps ?? '—'}`,
        freshness: freshLabel,
        confidence: isInsufficient ? 'low' : 'medium',
      },
      lessonId: 'E03',
      lessonTitle: 'Vata, Pitta & Kapha profiles',
      quickReplies: ['Daily rhythm ideas', 'What is my Prakriti?'],
    };
  }

  if (/rhythm|routine|habit|dinner|sleep/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'Small steady anchors tend to help more than strict rules. You can track three gentle cues inside Daily Rhythm: regular midday meals, a 3-minute slow-exhale breathing pause, and dimming screens 30 minutes before sleep.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Routine streak: ${state.user.routineStreakDays} days (calm consistency, no penalty)`,
        freshness: 'Today',
        confidence: 'medium',
      },
      limits: 'General wellness ideas pending practitioner review.',
      lessonId: 'E10',
      lessonTitle: 'Daily rhythm basics (Dinacharya)',
      quickReplies: ['What is Dinacharya?', 'What is my Prakriti?'],
    };
  }

  if (/fit|strap|sync|loose|10 day|baseline/i.test(lower)) {
    return {
      id: `msg-${Date.now()}-a`,
      role: 'assistant',
      text: 'A snug fit one finger-width above your wrist bone keeps FSR402 contact steady so optical pulse (PPG) and TMP119 skin temperature stay trustworthy. Arovia waits roughly 10 valid days before turning on baseline comparisons so you never see noisy early conclusions.',
      createdAt: 'Just now',
      evidence: {
        label: 'Based on',
        detail: `Strap fit: ${state.device.strapFit} · Usable PPG: ${state.device.usablePpgPercent}%`,
        freshness: freshLabel,
        confidence: state.device.strapFit === 'good' ? 'high' : 'low',
      },
      lessonId: 'E07',
      lessonTitle: 'Why strap fit matters',
      quickReplies: ['Why skin vs air?', 'What can the band read?'],
    };
  }

  // Fallback: honest, hedged, never hallucinates causality
  return {
    id: `msg-${Date.now()}-a`,
    role: 'assistant',
    text: isInsufficient
      ? 'I do not have enough clean data to draw a strong conclusion on that right now. Once strap contact and baseline history look steady, I can share clearer context alongside your check-ins.'
      : `Here is what I can honestly ground from your processed summaries: your Prakriti is ${state.prakriti.typeLabel} (from questionnaire), resting pulse is ${today.restingHr ?? '—'} bpm, HRV trend is ${today.hrvTrend ?? '—'} ms, and ΔT is ${today.deltaT !== null ? `+${today.deltaT.toFixed(1)}°C` : '—'}. I cannot diagnose or infer beyond those processed summaries and your check-in answers.`,
    createdAt: 'Just now',
    evidence: {
      label: 'Based on',
      detail: `Prakriti ${state.prakriti.typeLabel}, pulse ${today.restingHr ?? '—'} bpm, check-in ${state.vikriti.displayDate}`,
      freshness: freshLabel,
      confidence: isInsufficient ? 'low' : 'medium',
    },
    limits: 'Wellness guidance only. Try asking about ΔT, Prakriti, Vikriti, Vata/Pitta/Kapha, or strap fit.',
    quickReplies: ['Why is my skin temp higher?', 'What is my Prakriti?', 'Explain Vata simply'],
  };
}
