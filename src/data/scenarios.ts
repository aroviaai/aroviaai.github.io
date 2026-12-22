import type {
  ActivityEntry,
  AroviaState,
  BaselineBand,
  ContributorItem,
  DailyRhythmLog,
  DaySummarySnapshot,
  DeviceState,
  InsightCardData,
  MetricId,
  MetricSample,
  MetricSeries,
  PrakritiResult,
  ScenarioId,
  VikritiAssessment,
} from '../types/arovia';
import { computeDeltaT } from '../lib/domain';
import {
  createInitialEveningCheckIn,
  createInitialFoodLogs,
  createInitialMorningCheckIn,
} from './blueprint';

export interface ScenarioMeta {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  tag: string;
}

export const SCENARIO_CATALOG: ScenarioMeta[] = [
  {
    id: 'normal_week',
    label: 'Normal week',
    shortLabel: 'Normal',
    description: 'Baseline ready, good fit, ΔT +6.6°C, Wednesday gap in trend chart.',
    tag: 'Default UI v1',
  },
  {
    id: 'baseline_building',
    label: 'Days 1–10 (Baseline building)',
    shortLabel: 'Day 4/10',
    description: 'Day 4 of 10 after pairing. Hides comparisons and dosha estimates honestly.',
    tag: 'Trust rule',
  },
  {
    id: 'loose_strap',
    label: 'Loose strap',
    shortLabel: 'Loose fit',
    description: 'Rejected PPG windows, hatched chart gaps, and fit prompt.',
    tag: 'Data quality',
  },
  {
    id: 'missing_sync',
    label: 'Missing day / stale sync',
    shortLabel: 'Stale 28h',
    description: 'Band disconnected 28 hours ago. Muted UI with prominent timestamp.',
    tag: 'Sync state',
  },
  {
    id: 'hot_day_high_ambient',
    label: 'Hot day, high ambient',
    shortLabel: 'Hot air',
    description: 'Skin 34.6°C vs ambient 33.8°C (ΔT +0.8°C) — environmental context.',
    tag: 'Ambient ΔT',
  },
  {
    id: 'warm_skin_cool_ambient',
    label: 'Warm skin, cool ambient',
    shortLabel: 'ΔT +11.2°',
    description: 'Skin above baseline in cool air — Pitta-related low/medium confidence card.',
    tag: 'Band spec ex.',
  },
  {
    id: 'missed_checkin',
    label: 'Missed weekly check-in',
    shortLabel: 'Check-in due',
    description: 'Vikriti displays “Still learning” until you submit this week’s check-in.',
    tag: 'Vikriti rule',
  },
  {
    id: 'low_battery_charging',
    label: 'Low battery & charging',
    shortLabel: '14% charge',
    description: 'Battery at 14%, charging notice, haptic reminders paused.',
    tag: 'Device state',
  },
  {
    id: 'conflicting_retake',
    label: 'Conflicting Prakriti retake',
    shortLabel: 'Retake flag',
    description: 'Latest questionnaire shifted significantly — flagged for practitioner review.',
    tag: 'Pending review',
  },
];

function makeDateIso(daysAgo: number): string {
  const d = new Date('2026-12-19T13:05:00+05:30');
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

const WEEK_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEK_DATES = ['13 Dec', '14 Dec', '15 Dec', '16 Dec', '17 Dec', '18 Dec', '19 Dec'];

function buildSeriesSamples(
  metric: MetricId,
  unit: string,
  wValues: (number | null)[],
  wQuality: ('good' | 'degraded' | 'rejected' | 'missing')[],
  wReasons: (string | undefined)[],
  mBase: number,
  mAmp: number,
  smBase: number,
  smAmp: number,
  gapIndicesM: number[] = [8, 19],
  ambientOffset?: number
): Pick<MetricSeries, 'W' | 'M' | '6M'> {
  const W: MetricSample[] = wValues.map((v, idx) => {
    const daysAgo = 6 - idx;
    return {
      id: `${metric}-w-${idx}`,
      metric,
      value: v,
      unit,
      label: WEEK_DATES[idx],
      shortLabel: WEEK_DAYS[idx],
      windowStart: makeDateIso(daysAgo),
      windowEnd: makeDateIso(daysAgo),
      quality: wQuality[idx],
      qualityReason: wReasons[idx],
      ambientTemp: ambientOffset !== undefined && v !== null ? Number((26.2 + (idx % 3) * 0.4).toFixed(1)) : null,
      skinTemp: ambientOffset !== undefined && v !== null ? Number((26.2 + (idx % 3) * 0.4 + v).toFixed(1)) : null,
      source: metric.endsWith('_est') ? 'derived' : 'band',
    };
  });

  const M: MetricSample[] = Array.from({ length: 30 }, (_, idx) => {
    const daysAgo = 29 - idx;
    const isGap = gapIndicesM.includes(idx);
    const wave = Math.sin(idx * 0.65) * mAmp * 0.65 + Math.cos(idx * 0.35) * mAmp * 0.35;
    const val = isGap ? null : Number((mBase + wave).toFixed(unit === 'steps' || unit === 'bpm' || unit === 'ms' || unit === '%' ? 0 : 1));
    const dateObj = new Date('2026-12-19T12:00:00+05:30');
    dateObj.setDate(dateObj.getDate() - daysAgo);
    const dLabel = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return {
      id: `${metric}-m-${idx}`,
      metric,
      value: val,
      unit,
      label: dLabel,
      shortLabel: idx % 7 === 0 || idx === 29 ? dLabel.split(' ')[0] : '',
      windowStart: dateObj.toISOString(),
      windowEnd: dateObj.toISOString(),
      quality: isGap ? 'missing' : 'good',
      qualityReason: isGap ? 'Band not worn' : undefined,
      source: metric.endsWith('_est') ? 'derived' : 'band',
    };
  });

  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const sixM: MetricSample[] = Array.from({ length: 24 }, (_, idx) => {
    const wave = Math.sin(idx * 0.5) * smAmp * 0.7 + Math.cos(idx * 0.28) * smAmp * 0.3;
    const isGap = idx === 11;
    const val = isGap ? null : Number((smBase + wave).toFixed(unit === 'steps' || unit === 'bpm' || unit === 'ms' || unit === '%' ? 0 : 1));
    const mIdx = Math.min(5, Math.floor(idx / 4));
    return {
      id: `${metric}-6m-${idx}`,
      metric,
      value: val,
      unit,
      label: `Wk ${idx + 1} · ${months[mIdx]}`,
      shortLabel: idx % 4 === 0 ? months[mIdx] : '',
      windowStart: makeDateIso((23 - idx) * 7),
      windowEnd: makeDateIso((23 - idx) * 7),
      quality: isGap ? 'missing' : 'good',
      qualityReason: isGap ? 'Low wear week' : undefined,
      source: metric.endsWith('_est') ? 'derived' : 'band',
    };
  });

  return { W, M, '6M': sixM };
}

export interface ScenarioBundle {
  device: DeviceState;
  baselineDays: number;
  baselineReady: boolean;
  days: DaySummarySnapshot[];
  series: Record<MetricId, MetricSeries>;
  contributors: Record<'vata' | 'pitta' | 'kapha', ContributorItem[]>;
  insights: InsightCardData[];
  coachNote: string;
  seasonalNote: {
    title: string;
    season: string;
    body: string;
    ambientSummary: string;
    suggestions: string[];
  };
  vikritiOverride?: Partial<VikritiAssessment>;
  prakritiOverride?: Partial<PrakritiResult>;
}

export function buildScenarioBundle(scenario: ScenarioId): ScenarioBundle {
  const isBaselineBuilding = scenario === 'baseline_building';
  const isLooseStrap = scenario === 'loose_strap';
  const isStale = scenario === 'missing_sync';
  const isHotDay = scenario === 'hot_day_high_ambient';
  const isWarmSkinCoolAir = scenario === 'warm_skin_cool_ambient';
  const isMissedCheckin = scenario === 'missed_checkin';
  const isLowBattery = scenario === 'low_battery_charging';

  const baselineDays = isBaselineBuilding ? 4 : 10;
  const baselineReady = !isBaselineBuilding;

  const todaySkin = isHotDay ? 34.6 : isWarmSkinCoolAir ? 34.4 : isLooseStrap ? null : isStale ? null : 33.4;
  const todayAmbient = isHotDay ? 33.8 : isWarmSkinCoolAir ? 23.2 : 26.8;
  const todayHumidity = isHotDay ? 68 : isWarmSkinCoolAir ? 42 : 58;
  const todayDeltaT = computeDeltaT(todaySkin, todayAmbient);
  const todayRhr = isLooseStrap || isStale ? null : isWarmSkinCoolAir ? 63 : 58;
  const todayHrv = isLooseStrap || isStale ? null : isWarmSkinCoolAir ? 54 : 64;
  const todaySteps = isStale ? null : isHotDay ? 5120 : 6840;
  const usablePpg = isLooseStrap ? 41 : isStale ? 0 : isBaselineBuilding ? 89 : 94;

  const vataPct = isBaselineBuilding || isStale ? null : isLooseStrap ? null : isWarmSkinCoolAir ? 24 : 38;
  const pittaPct = isBaselineBuilding || isStale ? null : isLooseStrap ? null : isWarmSkinCoolAir ? 48 : isHotDay ? 22 : 12;
  const kaphaPct = isBaselineBuilding || isStale ? null : isLooseStrap ? null : 22;

  const battery = isLowBattery ? 14 : isStale ? 52 : 84;
  const syncLabel = isStale ? '28h ago' : isLowBattery ? 'Charging · 9m ago' : '4m ago';

  const device: DeviceState = {
    id: 'arovia-band-01',
    name: 'Arovia Band',
    firmwareVersion: 'v0.9.4 · Zephyr 4.5',
    hardwareRevision: 'nRF52840 Rev2.0 (4L HDI)',
    pairedAt: '2026-12-02T09:15:00+05:30',
    lastSyncAt: isStale ? makeDateIso(1.16) : '2026-12-19T16:49:00+05:30',
    lastSyncLabel: syncLabel,
    connectionState: isStale ? 'stale' : isLowBattery ? 'charging' : 'connected',
    batteryLevel: battery,
    isCharging: isLowBattery,
    usablePpgPercent: usablePpg,
    strapFit: isLooseStrap ? 'rejected' : isStale ? 'missing' : 'good',
    strapFitNote: isLooseStrap
      ? 'Loose contact detected since 11:20 · tighten one notch'
      : isStale
      ? 'No contact stream while disconnected'
      : 'Snug, good contact',
    locationLogsEnabled: false,
    hapticRemindersEnabled: !isLowBattery,
    dfuAvailable: 'v0.9.5-beta',
    powerMode: 'daily_green25',
    sensors: [
      {
        id: 'ppg',
        label: 'Pulse (PPG)',
        chip: 'MAX86141 + SFH7072',
        detail: isLooseStrap
          ? '41% usable · paused during loose contact'
          : isStale
          ? 'No fresh packets in 28h'
          : `${usablePpg}% usable · HRV needs a steady signal`,
        quality: isLooseStrap ? 'rejected' : isStale ? 'missing' : 'good',
        bars: isLooseStrap ? 1 : isStale ? 0 : 3,
        statusLabel: isLooseStrap ? 'Poor' : isStale ? 'Stale' : 'Good',
      },
      {
        id: 'imu',
        label: 'Motion',
        chip: 'BMI270',
        detail: isStale ? 'Last uploaded yesterday 12:40' : 'Steps and movement',
        quality: isStale ? 'missing' : 'good',
        bars: isStale ? 0 : 3,
        statusLabel: isStale ? 'Stale' : 'Good',
      },
      {
        id: 'fsr',
        label: 'Strap fit',
        chip: 'FSR402',
        detail: isLooseStrap
          ? 'Low pressure on wrist · slide above wrist bone'
          : isStale
          ? 'Waiting for band reconnect'
          : 'Snug, good contact',
        quality: isLooseStrap ? 'rejected' : isStale ? 'missing' : 'good',
        bars: isLooseStrap ? 1 : isStale ? 0 : 3,
        statusLabel: isLooseStrap ? 'Loose' : isStale ? 'Stale' : 'Good',
      },
      {
        id: 'tmp119',
        label: 'Skin temperature',
        chip: 'TMP119',
        detail: todaySkin !== null ? `${todaySkin.toFixed(1)}°C at the wrist` : 'Rejected due to air gap / no sync',
        quality: isLooseStrap ? 'degraded' : isStale ? 'missing' : 'good',
        bars: isLooseStrap ? 1 : isStale ? 0 : 3,
        statusLabel: isLooseStrap ? 'Gap' : isStale ? 'Stale' : 'Good',
      },
      {
        id: 'sht45',
        label: 'Air and humidity',
        chip: 'SHT45',
        detail: isStale ? 'No recent vent sample' : `${todayAmbient.toFixed(1)}°C · ${todayHumidity}% RH`,
        quality: isStale ? 'missing' : 'good',
        bars: isStale ? 0 : 3,
        statusLabel: isStale ? 'Stale' : 'Good',
      },
      {
        id: 'veml7700',
        label: 'Ambient light',
        chip: 'VEML7700',
        detail: isStale ? 'No recent light reading' : isHotDay ? '820 lux · bright daylight (planned V1.5)' : '460 lux · simulated (planned V1.5)',
        quality: isStale ? 'missing' : 'good',
        bars: isStale ? 0 : 3,
        statusLabel: isStale ? 'Stale' : 'Sim',
      },
    ],
  };

  const days: DaySummarySnapshot[] = [
    {
      offset: 0,
      label: 'Today',
      dateShort: '19 Dec',
      hasData: !isStale,
      missingReason: isStale ? 'Band has not synced in 28 hours' : undefined,
      vataPct,
      pittaPct,
      kaphaPct,
      restingHr: todayRhr,
      hrvTrend: todayHrv,
      skinTemp: todaySkin,
      ambientTemp: isStale ? null : todayAmbient,
      humidity: isStale ? null : todayHumidity,
      deltaT: todayDeltaT,
      steps: todaySteps,
      activeMinutes: isStale ? null : 46,
      readiness: isBaselineBuilding || isLooseStrap || isStale ? null : isWarmSkinCoolAir ? 64 : 78,
      routinePct: 60,
      usablePpgPct: usablePpg,
      activityPattern: isStale ? 'No data' : isWarmSkinCoolAir ? 'Slightly uneven' : 'Uneven',
    },
    {
      offset: -1,
      label: 'Yesterday',
      dateShort: '18 Dec',
      hasData: true,
      vataPct: isBaselineBuilding ? null : 31,
      pittaPct: isBaselineBuilding ? null : 16,
      kaphaPct: isBaselineBuilding ? null : 19,
      restingHr: 59,
      hrvTrend: 62,
      skinTemp: 33.8,
      ambientTemp: 25.9,
      humidity: 54,
      deltaT: 7.9,
      steps: 8210,
      activeMinutes: 61,
      readiness: isBaselineBuilding ? null : 74,
      routinePct: 80,
      usablePpgPct: 92,
      activityPattern: 'Steady',
    },
    {
      offset: -2,
      label: 'Thu',
      dateShort: '17 Dec',
      hasData: true,
      vataPct: isBaselineBuilding ? null : 28,
      pittaPct: isBaselineBuilding ? null : 14,
      kaphaPct: isBaselineBuilding ? null : 20,
      restingHr: 57,
      hrvTrend: 63,
      skinTemp: 33.0,
      ambientTemp: 26.8,
      humidity: 56,
      deltaT: 6.2,
      steps: 7490,
      activeMinutes: 52,
      readiness: isBaselineBuilding ? null : 81,
      routinePct: 100,
      usablePpgPct: 95,
      activityPattern: 'Steady',
    },
    {
      offset: -3,
      label: 'Wed',
      dateShort: '16 Dec',
      hasData: false,
      missingReason: 'Band was not worn on Wednesday.',
      vataPct: null,
      pittaPct: null,
      kaphaPct: null,
      restingHr: null,
      hrvTrend: null,
      skinTemp: null,
      ambientTemp: null,
      humidity: null,
      deltaT: null,
      steps: null,
      activeMinutes: null,
      readiness: null,
      routinePct: 40,
      usablePpgPct: 0,
      activityPattern: 'No data',
    },
    {
      offset: -4,
      label: 'Tue',
      dateShort: '15 Dec',
      hasData: true,
      vataPct: isBaselineBuilding ? null : 26,
      pittaPct: isBaselineBuilding ? null : 15,
      kaphaPct: isBaselineBuilding ? null : 24,
      restingHr: 58,
      hrvTrend: 61,
      skinTemp: 33.7,
      ambientTemp: 26.4,
      humidity: 57,
      deltaT: 7.3,
      steps: 6120,
      activeMinutes: 39,
      readiness: isBaselineBuilding ? null : 76,
      routinePct: 60,
      usablePpgPct: 90,
      activityPattern: 'Slightly uneven',
    },
    {
      offset: -5,
      label: 'Mon',
      dateShort: '14 Dec',
      hasData: true,
      vataPct: isBaselineBuilding ? null : 24,
      pittaPct: isBaselineBuilding ? null : 11,
      kaphaPct: isBaselineBuilding ? null : 25,
      restingHr: 56,
      hrvTrend: 65,
      skinTemp: 32.9,
      ambientTemp: 26.7,
      humidity: 55,
      deltaT: 6.2,
      steps: 9040,
      activeMinutes: 67,
      readiness: isBaselineBuilding ? null : 84,
      routinePct: 100,
      usablePpgPct: 96,
      activityPattern: 'Steady',
    },
    {
      offset: -6,
      label: 'Sun',
      dateShort: '13 Dec',
      hasData: true,
      vataPct: isBaselineBuilding ? null : 22,
      pittaPct: isBaselineBuilding ? null : 12,
      kaphaPct: isBaselineBuilding ? null : 28,
      restingHr: 57,
      hrvTrend: 64,
      skinTemp: 33.2,
      ambientTemp: 26.4,
      humidity: 52,
      deltaT: 6.8,
      steps: 5340,
      activeMinutes: 34,
      readiness: isBaselineBuilding ? null : 79,
      routinePct: 80,
      usablePpgPct: 93,
      activityPattern: 'Steady',
    },
  ];

  const base = (metric: MetricId, low: number, mid: number, high: number, unit: string): BaselineBand => ({
    metric,
    low,
    mid,
    high,
    unit,
    daysOfData: baselineDays,
    targetDays: 10,
    status: baselineReady ? 'ready' : 'building',
  });

  const deltaTW = isHotDay
    ? [6.5, 6.1, 7.0, null, 6.0, 6.8, 0.8]
    : isWarmSkinCoolAir
    ? [6.5, 6.1, 7.2, null, 6.3, 8.9, 11.2]
    : isLooseStrap
    ? [6.5, 6.1, 7.1, null, 6.2, 7.9, null]
    : isStale
    ? [6.5, 6.1, 7.1, null, 6.2, 7.9, null]
    : [6.5, 6.1, 7.1, null, 6.1, 7.2, 6.6];

  const deltaTQ: ('good' | 'degraded' | 'rejected' | 'missing')[] = isLooseStrap
    ? ['good', 'good', 'good', 'missing', 'good', 'good', 'rejected']
    : isStale
    ? ['good', 'good', 'good', 'missing', 'good', 'good', 'missing']
    : ['good', 'good', 'good', 'missing', 'good', 'good', 'good'];

  const deltaTR = isLooseStrap
    ? [undefined, undefined, undefined, 'Band not worn', undefined, undefined, 'Loose strap']
    : isStale
    ? [undefined, undefined, undefined, 'Band not worn', undefined, undefined, 'Not synced (28h)']
    : [undefined, undefined, undefined, 'Band not worn', undefined, undefined, undefined];

  const deltaTNarrative = isHotDay
    ? 'Your wrist ran only 0.8°C warmer than the surrounding air today because ambient air jumped to 33.8°C. Environment explains most of the warmth.'
    : isWarmSkinCoolAir
    ? 'Your skin temperature rose above your usual range while the room stayed cool (23.2°C), widening ΔT to +11.2°C. Skin temperature alone cannot establish fever or Pitta aggravation.'
    : isLooseStrap
    ? 'Saturday’s ΔT segment was rejected because strap contact loosened. Wednesday also has no data because the band was not worn.'
    : isStale
    ? 'Showing data through Friday. Saturday is blank until your band reconnects and syncs.'
    : 'Your wrist ran about 6.6°C warmer than the surrounding air, close to your usual. Wednesday has no data because the band was not worn.';

  const commonGap = (arr: (number | null)[]) =>
    arr.map((v) => (v === null ? 'missing' : 'good')) as ('good' | 'degraded' | 'rejected' | 'missing')[];

  const rhrW = isLooseStrap
    ? [57, 56, 58, null, 57, 59, null]
    : isStale
    ? [57, 56, 58, null, 57, 59, null]
    : isWarmSkinCoolAir
    ? [57, 56, 58, null, 57, 60, 63]
    : [57, 56, 58, null, 57, 59, 58];

  const hrvW = isLooseStrap || isStale
    ? [64, 65, 61, null, 63, 62, null]
    : isWarmSkinCoolAir
    ? [64, 65, 61, null, 63, 58, 54]
    : [64, 65, 61, null, 63, 62, 64];

  const skinW = isHotDay
    ? [33.2, 32.9, 33.7, null, 33.0, 33.8, 34.6]
    : isWarmSkinCoolAir
    ? [33.2, 32.9, 33.7, null, 33.0, 34.1, 34.4]
    : isLooseStrap || isStale
    ? [33.2, 32.9, 33.7, null, 33.0, 33.8, null]
    : [33.2, 32.9, 33.7, null, 33.0, 33.8, 33.4];

  const ambW = isHotDay
    ? [26.4, 26.7, 26.4, null, 26.8, 25.9, 33.8]
    : isWarmSkinCoolAir
    ? [26.4, 26.7, 26.4, null, 26.8, 25.2, 23.2]
    : isStale
    ? [26.4, 26.7, 26.4, null, 26.8, 25.9, null]
    : [26.4, 26.7, 26.4, null, 26.8, 25.9, 26.8];

  const stepsW = isStale
    ? [5340, 9040, 6120, null, 7490, 8210, null]
    : isHotDay
    ? [5340, 9040, 6120, null, 7490, 8210, 5120]
    : [5340, 9040, 6120, null, 7490, 8210, 6840];

  const humW = isHotDay
    ? [52, 55, 57, null, 56, 54, 68]
    : isWarmSkinCoolAir
    ? [52, 55, 57, null, 56, 48, 42]
    : isStale
    ? [52, 55, 57, null, 56, 54, null]
    : [52, 55, 57, null, 56, 54, 58];

  const vataW = isBaselineBuilding ? [null, null, null, null, null, null, null] : isStale || isLooseStrap ? [22, 24, 26, null, 28, 31, null] : [22, 24, 26, null, 28, 31, vataPct];
  const pittaW = isBaselineBuilding ? [null, null, null, null, null, null, null] : isStale || isLooseStrap ? [12, 11, 15, null, 14, 16, null] : [12, 11, 15, null, 14, 16, pittaPct];
  const kaphaW = isBaselineBuilding ? [null, null, null, null, null, null, null] : isStale || isLooseStrap ? [28, 25, 24, null, 20, 19, null] : [28, 25, 24, null, 20, 19, kaphaPct];

  const series: Record<MetricId, MetricSeries> = {
    delta_t: {
      metric: 'delta_t',
      title: 'Skin vs air',
      shortTitle: 'Skin vs air (ΔT)',
      unit: '°C',
      sensorLabel: 'TMP119 − SHT45',
      description: 'Wrist skin temperature minus vented surrounding-air temperature.',
      chartType: 'line',
      colorVar: 'var(--brand-sage)',
      disclaimer: 'Wrist skin temperature depends on fit and room conditions. It is not body temperature.',
      learnLessonId: 'E05',
      baseline: base('delta_t', 5.8, 6.7, 7.8, '°C'),
      ...buildSeriesSamples('delta_t', '°C', deltaTW, deltaTQ, deltaTR, 6.6, 1.1, 6.5, 0.9, [8, 19], 26),
      priorWeekAvg: 6.2,
      priorMonthAvg: 6.4,
      narrativeW: deltaTNarrative,
      narrativeM: 'Across the last 30 days your ΔT stayed mostly between 5.8°C and 7.8°C. Two unworn days are left blank.',
      narrative6M: 'Over six months your wrist-to-air difference gently widened as winter evenings turned cooler.',
    },
    skin_temp: {
      metric: 'skin_temp',
      title: 'Skin temperature',
      shortTitle: 'Skin temp',
      unit: '°C',
      sensorLabel: 'TMP119',
      description: 'Skin-facing wrist temperature trend. Never core temperature or fever detection.',
      chartType: 'line',
      colorVar: 'var(--brand-terracotta)',
      disclaimer: 'Affected by fit, blood flow, room temperature and device warmth. Never a fever reading.',
      learnLessonId: 'E05',
      baseline: base('skin_temp', 32.8, 33.4, 34.0, '°C'),
      ...buildSeriesSamples('skin_temp', '°C', skinW, deltaTQ, deltaTR, 33.3, 0.5, 33.5, 0.5),
      priorWeekAvg: 33.1,
      priorMonthAvg: 33.2,
      narrativeW: 'Wrist temperature stayed within your usual 32.8–34.0°C band on most valid days, with Wednesday left blank.',
      narrativeM: 'Monthly wrist temperature remained consistent; read alongside ambient air for context.',
      narrative6M: 'Seasonal decline in ambient air correlates slightly with cooler wrist readings since October.',
    },
    ambient_temp: {
      metric: 'ambient_temp',
      title: 'Ambient air',
      shortTitle: 'Ambient air',
      unit: '°C',
      sensorLabel: 'SHT45',
      description: 'Vented surrounding-air temperature measured away from wrist and PCB heat.',
      chartType: 'line',
      colorVar: 'var(--brand-sand)',
      disclaimer: 'Local micro-climate around your wrist sleeve and room; separate from phone weather.',
      learnLessonId: 'E11',
      baseline: base('ambient_temp', 25.0, 26.5, 28.0, '°C'),
      ...buildSeriesSamples('ambient_temp', '°C', ambW, commonGap(ambW), ambW.map((v) => (v === null ? 'No sync / not worn' : undefined)), 26.4, 1.8, 28.0, 3.0),
      priorWeekAvg: 26.1,
      priorMonthAvg: 26.9,
      narrativeW: isHotDay
        ? 'Air temperature surged to 33.8°C today—showing why your wrist also felt warmer.'
        : 'Surrounding air stayed mild around 26°C across worn days.',
      narrativeM: 'Mild seasonal cooling across late November and December.',
      narrative6M: 'Cooler winter air compared with humid late-monsoon months.',
    },
    ambient_humidity: {
      metric: 'ambient_humidity',
      title: 'Air humidity',
      shortTitle: 'Humidity',
      unit: '%',
      sensorLabel: 'SHT45',
      description: 'Relative humidity from the vented ambient sensor.',
      chartType: 'line',
      colorVar: 'var(--brand-sage)',
      disclaimer: 'Environmental context only; dry winter air can feel different on skin.',
      learnLessonId: 'E11',
      baseline: base('ambient_humidity', 46, 55, 64, '%'),
      ...buildSeriesSamples('ambient_humidity', '%', humW, commonGap(humW), humW.map((v) => (v === null ? 'Band not worn' : undefined)), 54, 8, 62, 12),
      priorWeekAvg: 57,
      priorMonthAvg: 59,
      narrativeW: 'Drier winter air sat near the middle of your recent indoor range.',
      narrativeM: 'Humidity eased gradually through December.',
      narrative6M: 'Monsoon peaks eased into drier post-monsoon air.',
    },
    ambient_light: {
      metric: 'ambient_light',
      title: 'Ambient light',
      shortTitle: 'Daylight',
      unit: 'lux',
      sensorLabel: 'VEML7700',
      description: 'Ambient light intensity and daylight exposure patterns (does not directly measure melatonin or circadian phase).',
      chartType: 'bar',
      colorVar: 'var(--brand-sand)',
      disclaimer: 'Light intensity context only; does not directly measure melatonin or circadian phase.',
      learnLessonId: 'E10',
      baseline: base('ambient_light', 320, 480, 740, 'lux'),
      ...buildSeriesSamples('ambient_light', 'lux', [520, 610, 410, null, 490, 580, isStale ? null : isHotDay ? 820 : 460], commonGap(stepsW), stepsW.map((v) => (v === null ? 'Band not worn' : undefined)), 510, 140, 560, 180),
      priorWeekAvg: 495,
      priorMonthAvg: 525,
      narrativeW: 'Midday light exposure stayed close to your usual indoor-plus-walk range. Wednesday is blank.',
      narrativeM: 'Consistent outdoor morning light across most weeks.',
      narrative6M: 'Slightly softer afternoon light intensity entering December.',
    },
    resting_hr: {
      metric: 'resting_hr',
      title: 'Resting pulse',
      shortTitle: 'Resting pulse',
      unit: 'bpm',
      sensorLabel: 'MAX86141 + SFH7072',
      description: 'Daily resting optical pulse estimated only from snug, low-motion windows.',
      chartType: 'line',
      colorVar: 'var(--brand-sage)',
      disclaimer: 'Quality-gated optical estimate. Not a diagnostic or clinical ECG value.',
      learnLessonId: 'E06',
      baseline: base('resting_hr', 56, 58, 60, 'bpm'),
      ...buildSeriesSamples('resting_hr', 'bpm', rhrW, deltaTQ, deltaTR, 58, 2.2, 58.2, 2.0),
      priorWeekAvg: 57.6,
      priorMonthAvg: 58.0,
      narrativeW: isLooseStrap
        ? 'Today’s resting pulse was withheld because strap contact dropped below quality thresholds.'
        : isWarmSkinCoolAir
        ? 'Resting pulse ticked up to 63 bpm alongside warmer wrist temperature—worth checking in calmly.'
        : 'Your resting pulse stayed steady inside your usual 56 to 60 bpm range.',
      narrativeM: 'Resting pulse fluctuated narrowly inside your typical personal range.',
      narrative6M: 'Six-month trend remained calm and consistent.',
    },
    heart_rate: {
      metric: 'heart_rate',
      title: 'Heart rate',
      shortTitle: 'Live pulse',
      unit: 'bpm',
      sensorLabel: 'MAX86141 + SFH7072',
      description: 'Optical wrist pulse stream gated by motion (BMI270) and contact (FSR402).',
      chartType: 'line',
      colorVar: 'var(--brand-terracotta)',
      disclaimer: 'Optical PPG may differ from chest ECG during vigorous wrist movement.',
      learnLessonId: 'E06',
      baseline: base('heart_rate', 56, 70, 92, 'bpm'),
      ...buildSeriesSamples('heart_rate', 'bpm', [68, 72, 69, null, 71, 74, isLooseStrap || isStale ? null : 70], deltaTQ, deltaTR, 70, 6, 71, 5),
      priorWeekAvg: 71,
      priorMonthAvg: 70,
      narrativeW: 'Daily average pulse stayed calm on valid worn days.',
      narrativeM: 'Consistent resting and walking pulse windows over the month.',
      narrative6M: 'Steady long-term average across six months.',
    },
    hrv_trend: {
      metric: 'hrv_trend',
      title: 'HRV trend',
      shortTitle: 'HRV trend',
      unit: 'ms',
      sensorLabel: 'PPG intervals (beta)',
      description: 'Personal beat-to-beat interval trend from steady, low-motion optical segments.',
      chartType: 'line',
      colorVar: 'var(--brand-sage)',
      disclaimer: 'Personal trend only—not clinical ECG HRV. Validate before clinical use.',
      learnLessonId: 'E06',
      baseline: base('hrv_trend', 58, 61, 64, 'ms'),
      ...buildSeriesSamples('hrv_trend', 'ms', hrvW, deltaTQ, deltaTR, 62, 4, 61, 4),
      priorWeekAvg: 61,
      priorMonthAvg: 60.5,
      narrativeW: isLooseStrap
        ? 'HRV trend paused today—optical pulse usability dropped to 41% due to loose strap fit.'
        : isWarmSkinCoolAir
        ? 'HRV trend eased to 54 ms, slightly below your usual 58 to 64 ms band.'
        : 'HRV trend held near the top of your usual 58 to 64 ms range on valid windows.',
      narrativeM: 'Steady baseline band across the month, with two unworn days left blank.',
      narrative6M: 'Mildly steadier interval trends during consistent sleep weeks.',
    },
    steps: {
      metric: 'steps',
      title: 'Steps & activity',
      shortTitle: 'Steps',
      unit: 'steps',
      sensorLabel: 'BMI270 IMU',
      description: 'Daily step count estimate from wrist motion sensing.',
      chartType: 'bar',
      colorVar: 'var(--brand-sand)',
      disclaimer: 'Estimated from wrist motion; pushing a stroller or cycling counts lower.',
      learnLessonId: 'E04',
      baseline: base('steps', 5500, 7200, 9000, 'steps'),
      ...buildSeriesSamples('steps', 'steps', stepsW, commonGap(stepsW), stepsW.map((v) => (v === null ? 'Band not worn' : undefined)), 7100, 1800, 7000, 1200),
      priorWeekAvg: 6980,
      priorMonthAvg: 7150,
      narrativeW: 'You averaged around 6.9k steps on worn days. Wednesday is blank because the band was off.',
      narrativeM: 'Active weekday commutes kept averages inside your usual range.',
      narrative6M: 'Slightly higher movement in October and November compared with peak monsoon.',
    },
    activity_rhythm: {
      metric: 'activity_rhythm',
      title: 'Activity rhythm',
      shortTitle: 'Rhythm',
      unit: '%',
      sensorLabel: 'BMI270 IMU',
      description: 'Regularity of movement timing across the day vs your usual pattern.',
      chartType: 'bar',
      colorVar: 'var(--brand-sand)',
      disclaimer: 'Pattern regularity indicator—uneven days are common during travel or deadlines.',
      learnLessonId: 'E10',
      baseline: base('activity_rhythm', 68, 78, 90, '%'),
      ...buildSeriesSamples('activity_rhythm', '%', [82, 85, 74, null, 81, 80, isStale ? null : 56], commonGap(stepsW), stepsW.map((v) => (v === null ? 'No data' : undefined)), 78, 12, 77, 8),
      priorWeekAvg: 80,
      priorMonthAvg: 78,
      narrativeW: 'Movement arrived in uneven bursts today compared with your steadier mid-week rhythm.',
      narrativeM: 'Mostly even weekday timing with softer weekend swings.',
      narrative6M: 'Consistent rhythm through autumn.',
    },
    strap_contact: {
      metric: 'strap_contact',
      title: 'Strap contact',
      shortTitle: 'Strap fit',
      unit: '%',
      sensorLabel: 'FSR402',
      description: 'Percentage of worn time with snug contact usable for PPG gating.',
      chartType: 'bar',
      colorVar: 'var(--brand-sage)',
      disclaimer: 'Gates trust in optical pulse and skin temperature trends.',
      learnLessonId: 'E07',
      baseline: base('strap_contact', 85, 92, 98, '%'),
      ...buildSeriesSamples('strap_contact', '%', [93, 96, 90, null, 95, 92, usablePpg], commonGap(stepsW), stepsW.map((v) => (v === null ? 'Band not worn' : undefined)), 92, 5, 91, 4),
      priorWeekAvg: 91,
      priorMonthAvg: 92,
      narrativeW: isLooseStrap
        ? 'Contact quality fell to 41% today—tighten one notch above your wrist bone.'
        : 'Snug fit kept usable optical data above 90% on all worn days.',
      narrativeM: 'Reliable contact across nearly every worn day.',
      narrative6M: 'Stable fit quality since onboarding.',
    },
    vata_est: {
      metric: 'vata_est',
      title: 'Vata estimate',
      shortTitle: 'Vata',
      unit: '%',
      sensorLabel: 'Interpretive · beta',
      description: 'Interpretive Vata imbalance estimate combining activity rhythm, pulse, and check-ins. Never a direct measurement.',
      chartType: 'line',
      colorVar: 'var(--dosha-vata)',
      disclaimer: 'Interpretive estimate, not measured by the band and not a diagnosis.',
      learnLessonId: 'E03',
      baseline: base('vata_est', 10, 22, 34, '%'),
      ...buildSeriesSamples('vata_est', '%', vataW, commonGap(vataW), vataW.map((v) => (v === null ? (isBaselineBuilding ? 'Baseline building' : 'No valid data') : undefined)), 25, 8, 26, 7),
      priorWeekAvg: 24,
      priorMonthAvg: 25,
      narrativeW: isBaselineBuilding
        ? 'Hidden while your 10-day baseline builds (Day 4 of 10).'
        : 'Vata edged mildly higher on Saturday alongside an uneven activity pattern.',
      narrativeM: 'Mostly low-to-mild interpretive variation across December.',
      narrative6M: 'Slightly higher mild readings as cool dry air arrived in late November.',
    },
    pitta_est: {
      metric: 'pitta_est',
      title: 'Pitta estimate',
      shortTitle: 'Pitta',
      unit: '%',
      sensorLabel: 'Interpretive · beta',
      description: 'Interpretive Pitta imbalance estimate pairing ΔT, pulse, and check-ins. Never a direct measurement.',
      chartType: 'line',
      colorVar: 'var(--dosha-pitta)',
      disclaimer: 'Interpretive estimate, not measured by the band and not a diagnosis.',
      learnLessonId: 'E03',
      baseline: base('pitta_est', 8, 15, 25, '%'),
      ...buildSeriesSamples('pitta_est', '%', pittaW, commonGap(pittaW), pittaW.map((v) => (v === null ? 'No valid data' : undefined)), 15, 6, 19, 8),
      priorWeekAvg: 14,
      priorMonthAvg: 17,
      narrativeW: isWarmSkinCoolAir
        ? 'Pitta estimate rose to 48% on Saturday as wrist temperature rose in cool air—medium confidence until paired with your check-in.'
        : 'Pitta remained inside your balanced range across worn days.',
      narrativeM: 'Steady and balanced through cooler December air.',
      narrative6M: 'Eased downward compared with warm August and September weeks.',
    },
    kapha_est: {
      metric: 'kapha_est',
      title: 'Kapha estimate',
      shortTitle: 'Kapha',
      unit: '%',
      sensorLabel: 'Interpretive · beta',
      description: 'Interpretive Kapha imbalance estimate combining movement pace, pulse, and check-ins.',
      chartType: 'line',
      colorVar: 'var(--dosha-kapha)',
      disclaimer: 'Interpretive estimate, not measured by the band and not a diagnosis.',
      learnLessonId: 'E03',
      baseline: base('kapha_est', 10, 20, 30, '%'),
      ...buildSeriesSamples('kapha_est', '%', kaphaW, commonGap(kaphaW), kaphaW.map((v) => (v === null ? 'No valid data' : undefined)), 22, 6, 23, 6),
      priorWeekAvg: 21,
      priorMonthAvg: 22,
      narrativeW: 'Kapha held steady in the low-mild zone with regular walking most days.',
      narrativeM: 'Stable pattern with no prolonged sluggish shifts.',
      narrative6M: 'Steady across six months.',
    },
  };

  const contributors: Record<'vata' | 'pitta' | 'kapha', ContributorItem[]> = {
    vata: [
      {
        id: 'c-v-rhythm',
        label: 'Activity rhythm',
        subtitle: isStale ? 'No sync today' : 'Uneven vs your usual',
        valueLabel: isStale ? 'No data' : 'Uneven',
        bars: 3,
        tone: isStale ? 'muted' : 'terracotta',
        linkedMetric: 'activity_rhythm',
        linkedSource: 'band',
      },
      {
        id: 'c-v-rhr',
        label: 'Resting pulse',
        subtitle: todayRhr ? 'Usual 56 to 60 bpm' : 'Paused — check strap / sync',
        valueLabel: todayRhr ? `${todayRhr} bpm` : '—',
        bars: todayRhr ? 1 : 1,
        tone: todayRhr ? 'sage' : 'muted',
        linkedMetric: 'resting_hr',
        linkedSource: 'band',
      },
      {
        id: 'c-v-hrv',
        label: 'HRV trend',
        subtitle: todayHrv ? 'Usual 58 to 64 ms' : 'Needs steady optical fit',
        valueLabel: todayHrv ? `${todayHrv} ms` : '—',
        bars: todayHrv ? 1 : 1,
        tone: todayHrv ? 'sage' : 'muted',
        linkedMetric: 'hrv_trend',
        linkedSource: 'band',
      },
      {
        id: 'c-v-digestion',
        label: 'Digestion',
        subtitle: isMissedCheckin ? 'Check-in overdue' : 'From your check-in, 17 Dec',
        valueLabel: isMissedCheckin ? 'Pending' : 'Steady',
        bars: 1,
        tone: isMissedCheckin ? 'muted' : 'sage',
        linkedSource: 'checkin',
      },
    ],
    pitta: [
      {
        id: 'c-p-delta',
        label: 'Skin vs air (ΔT)',
        subtitle: todayAmbient ? `Wrist ${todaySkin?.toFixed(1) ?? '—'}° vs air ${todayAmbient.toFixed(1)}°` : 'Waiting for sync',
        valueLabel: todayDeltaT !== null ? `+${todayDeltaT.toFixed(1)}°` : '—',
        bars: isWarmSkinCoolAir ? 3 : 1,
        tone: isWarmSkinCoolAir ? 'terracotta' : todayDeltaT === null ? 'muted' : 'sage',
        linkedMetric: 'delta_t',
        linkedSource: 'band',
      },
      {
        id: 'c-p-rhr',
        label: 'Resting pulse',
        subtitle: todayRhr ? 'Usual 56 to 60 bpm' : 'No valid segment',
        valueLabel: todayRhr ? `${todayRhr} bpm` : '—',
        bars: isWarmSkinCoolAir ? 2 : 1,
        tone: isWarmSkinCoolAir ? 'sand' : todayRhr ? 'sage' : 'muted',
        linkedMetric: 'resting_hr',
        linkedSource: 'band',
      },
      {
        id: 'c-p-ambient',
        label: 'Ambient air',
        subtitle: isHotDay ? 'Hot afternoon context' : 'Vented SHT45 reading',
        valueLabel: isStale ? '—' : `${todayAmbient.toFixed(1)}°C`,
        bars: isHotDay ? 2 : 1,
        tone: isHotDay ? 'sand' : 'sage',
        linkedMetric: 'ambient_temp',
        linkedSource: 'band',
      },
      {
        id: 'c-p-mind',
        label: 'Mind & mood',
        subtitle: isMissedCheckin ? 'Check-in overdue' : 'From your check-in, 17 Dec',
        valueLabel: isMissedCheckin ? 'Pending' : 'Calm',
        bars: 1,
        tone: isMissedCheckin ? 'muted' : 'sage',
        linkedSource: 'checkin',
      },
    ],
    kapha: [
      {
        id: 'c-k-steps',
        label: 'Steps & pace',
        subtitle: 'Usual 5.5k to 9.0k',
        valueLabel: todaySteps ? `${(todaySteps / 1000).toFixed(1)}k` : '—',
        bars: 1,
        tone: todaySteps ? 'sage' : 'muted',
        linkedMetric: 'steps',
        linkedSource: 'band',
      },
      {
        id: 'c-k-rhr',
        label: 'Resting pulse',
        subtitle: 'Usual 56 to 60 bpm',
        valueLabel: todayRhr ? `${todayRhr} bpm` : '—',
        bars: 1,
        tone: todayRhr ? 'sage' : 'muted',
        linkedMetric: 'resting_hr',
        linkedSource: 'band',
      },
      {
        id: 'c-k-humidity',
        label: 'Air humidity',
        subtitle: 'SHT45 environmental context',
        valueLabel: isStale ? '—' : `${todayHumidity}% RH`,
        bars: 1,
        tone: isStale ? 'muted' : 'sage',
        linkedMetric: 'ambient_humidity',
        linkedSource: 'band',
      },
      {
        id: 'c-k-energy',
        label: 'Morning energy',
        subtitle: isMissedCheckin ? 'Check-in overdue' : 'From your check-in, 17 Dec',
        valueLabel: isMissedCheckin ? 'Pending' : 'Even',
        bars: 2,
        tone: isMissedCheckin ? 'muted' : 'sand',
        linkedSource: 'checkin',
      },
    ],
  };

  const insights: InsightCardData[] = [
    {
      id: 'insight-primary',
      dosha: isWarmSkinCoolAir || isHotDay ? 'pitta' : 'vata',
      title: isWarmSkinCoolAir
        ? 'Skin temp above usual in cool air'
        : isHotDay
        ? 'Warm room explains today’s wrist temp'
        : isLooseStrap
        ? 'Fit pause — pulse signals withheld'
        : 'Vata looks mildly elevated today',
      headline: isWarmSkinCoolAir
        ? 'Your wrist skin temperature ran above your personal baseline while the surrounding air stayed cool.'
        : isHotDay
        ? 'Your wrist skin temperature rose alongside warmer surrounding air (33.8°C), keeping ΔT small.'
        : isLooseStrap
        ? 'Strap contact loosened today, so Arovia paused pulse and HRV estimates rather than inventing values.'
        : 'Your recent readings may fit a mildly elevated Vata pattern, mainly from an uneven daily activity pattern.',
      observed: isWarmSkinCoolAir
        ? 'Skin 34.4°C vs ambient 23.2°C (ΔT +11.2°C), resting pulse 63 bpm, HRV trend 54 ms on 19 Dec.'
        : isHotDay
        ? 'Skin 34.6°C vs ambient 33.8°C (ΔT +0.8°C), humidity 68% RH on 19 Dec.'
        : isLooseStrap
        ? 'FSR402 contact low since 11:20; PPG usability dropped to 41%.'
        : 'Uneven activity rhythm, resting pulse 58 bpm, HRV trend 64 ms, ΔT +6.6°C (94% PPG usable).',
      userReported: isMissedCheckin
        ? 'Weekly check-in not completed yet — confidence is reduced until you log the last 7 days.'
        : '17 Dec check-in: digestion steady, sleep restful, mild evening restlessness noted.',
      comparedWith: isBaselineBuilding
        ? 'Baseline still building (Day 4 of 10) — no comparisons enabled yet.'
        : 'Your personal 10-day baseline (resting pulse 56–60 bpm, ΔT 5.8–7.8°C, HRV 58–64 ms).',
      confidence: isBaselineBuilding || isLooseStrap || isStale || isMissedCheckin ? 'low' : isWarmSkinCoolAir ? 'medium' : 'medium',
      confidenceReason: isLooseStrap
        ? 'Optical signal usability fell to 41% due to loose strap contact.'
        : isMissedCheckin
        ? 'No weekly check-in on file for this period.'
        : isWarmSkinCoolAir
        ? 'Temperature alone cannot confirm a Pitta pattern; awaiting your next check-in.'
        : 'Consistent 94% usable PPG data paired with your 17 Dec check-in.',
      mayMean: isWarmSkinCoolAir
        ? 'This may be relevant to a Pitta-related wellness discussion, but temperature alone cannot establish Pitta aggravation. Room conditions, sleep, and your questionnaire responses should also be considered.'
        : isHotDay
        ? 'A small ΔT (+0.8°C) suggests environmental warmth is the main driver rather than an internal pattern shift.'
        : isLooseStrap
        ? 'Snug wrist placement usually restores clean PPG and skin-temperature contact within a minute.'
        : 'An irregular movement rhythm can sometimes feel scattering or ungrounded. Because pulse and temperature remain inside your usual range, the band alone cannot say more.',
      doesNotMean:
        'Not a direct dosha measurement, not core body temperature, not fever detection, and not a medical diagnosis.',
      suggestions: isLooseStrap
        ? [
            'Slide the band one finger-width above your wrist bone.',
            'Tighten one notch so it stays steady without pinching.',
            'Open Fit Calibration to verify live FSR402 contact.',
          ]
        : isWarmSkinCoolAir
        ? [
            'Note how you feel in Ask or tonight’s Daily Rhythm log.',
            'Drink water comfortably and take a brief cool-air break.',
            'Check with a thermometer if you feel physically feverish or unwell.',
          ]
        : [
            'Consider an unhurried, warm dinner at a steady time tonight.',
            'Try a 3-minute calm breathing break before winding down.',
            'Keep movement gentle and evenly paced tomorrow if today felt rushed.',
          ],
      learnLessonId: isWarmSkinCoolAir || isHotDay ? 'E05' : isLooseStrap ? 'E07' : 'E03',
      whenToSeekCare:
        'If you experience fever, chest discomfort, severe fatigue, dizziness, or worsening symptoms, please consult a qualified doctor.',
      updatedLabel: syncLabel,
      helpful: null,
    },
    {
      id: 'insight-ambient',
      dosha: 'pitta',
      title: 'Skin vs air context explained',
      headline: isHotDay
        ? 'High ambient heat narrowed ΔT to +0.8°C.'
        : 'Wrist stayed +6.6°C above vented room air — close to your usual.',
      observed: `TMP119 ${todaySkin?.toFixed(1) ?? '—'}°C · SHT45 ${todayAmbient.toFixed(1)}°C · ${todayHumidity}% RH.`,
      userReported: 'No warm-flush discomfort flagged in your last check-in.',
      comparedWith: 'Your typical ΔT range of 5.8°C to 7.8°C.',
      confidence: isStale || isLooseStrap ? 'low' : 'high',
      confidenceReason: 'Both TMP119 and vented SHT45 sensors reported steady readings.',
      mayMean: 'Separating wrist heat from air heat keeps interpretation grounded—especially across changing Indian seasons.',
      doesNotMean: 'Does not measure core temperature or detect fever. GPS is not involved in ΔT.',
      suggestions: ['Tap Trend View to inspect W, M, and 6M baselines.', 'Read micro-lesson E05 on ΔT basics.'],
      learnLessonId: 'E05',
      whenToSeekCare: 'Use a validated clinical thermometer if you suspect a fever.',
      updatedLabel: syncLabel,
      helpful: null,
    },
  ];

  const coachNote = isBaselineBuilding
    ? 'Welcome to Day 4 of 10. I am learning your typical pulse, movement, and skin-vs-air ranges first—no baseline comparisons or dosha estimates yet.'
    : isLooseStrap
    ? 'Your strap looked loose since 11:20, so pulse and HRV estimates are paused rather than guessed. Tightening one notch should bring clean readings back.'
    : isStale
    ? 'Your band last synced 28 hours ago. Yesterday’s numbers are kept labelled so stale data is never shown as today’s.'
    : isHotDay
    ? 'Today’s air ran warmer (33.8°C), which narrowed your skin-vs-air gap to +0.8°C. Environment explains most of today’s wrist warmth.'
    : isWarmSkinCoolAir
    ? 'Your skin-temperature trend rose above baseline while the room stayed cool. This may fit a Pitta-related discussion, though temperature alone cannot confirm it.'
    : isMissedCheckin
    ? 'Your weekly check-in is due. Until we hear how the last 7 days felt, your Vikriti card stays in Still learning mode.'
    : isLowBattery
    ? 'Your band is at 14% and charging. Haptic reminders pause while charging so the cell refills smoothly.'
    : 'Your Vata looks a little elevated today, mostly from an uneven daily activity pattern. This is an interpretive estimate, not a measurement or a diagnosis. Want to look at it together?';

  return {
    device,
    baselineDays,
    baselineReady,
    days,
    series,
    contributors,
    insights,
    coachNote,
    seasonalNote: {
      title: 'Early winter air (Hemanta)',
      season: 'December · Draft pending practitioner review',
      body: isHotDay
        ? 'Outdoor air warmed sharply today despite the December calendar. Checking SHT45 ambient humidity alongside your wrist trend helps keep suggestions relevant.'
        : 'Cooler evenings and drier air (around 50–58% RH indoors) are common in December. Some people find steady warm meals and consistent wind-down cues grounding in this season.',
      ambientSummary: `Recent vented ambient avg: ${todayAmbient.toFixed(1)}°C · ${todayHumidity}% RH`,
      suggestions: [
        'Notice whether dry air pairs with rougher skin or restless nights in your weekly check-in.',
        'Gentle warmth and regular hydration often feel supportive during cooler weeks.',
        'Seasonal adjustment weights remain under practitioner review.',
      ],
    },
    vikritiOverride: isBaselineBuilding
      ? {
          status: 'still_learning',
          confidence: 'low',
          confidenceReason: 'Day 4 of 10 baseline window — still collecting typical ranges.',
          summary: 'Still learning your baseline rhythm before comparing current shifts.',
        }
      : isMissedCheckin
      ? {
          status: 'still_learning',
          confidence: 'low',
          confidenceReason: 'Weekly check-in pending for the last 7 days.',
          summary: 'Complete your 6-question weekly check-in so Vikriti reflects your lived experience.',
        }
      : undefined,
    prakritiOverride:
      scenario === 'conflicting_retake'
        ? {
            conflictNote:
              'Your latest retake shifted by 24 points compared with your 2 Dec result (Vata-Pitta → Kapha-Pitta). How conflicting retakes are reconciled is pending practitioner review.',
          }
        : undefined,
  };
}

export function createInitialRhythmLogs(): Record<string, DailyRhythmLog> {
  return {
    '2026-12-19': {
      dateKey: '2026-12-19',
      savedAt: '13:10',
      notes: 'Steady morning walk; afternoon meetings ran a bit back-to-back.',
      items: [
        { id: 'warm_water', section: 'daytime', label: 'Warm water on waking', detail: 'Morning hydration anchor', done: true, linkedDosha: 'kapha' },
        { id: 'regular_meals', section: 'daytime', label: 'Regular midday meal', detail: 'Unhurried lunch near usual hour', done: true, linkedDosha: 'pitta' },
        { id: 'breathing_break', section: 'daytime', label: '3-minute breathing break', detail: 'Slow exhale reset', done: false, linkedDosha: 'vata' },
        { id: 'sunlight_walk', section: 'daytime', label: 'Outdoor walk / daylight', detail: '20+ minutes gentle pace', done: true, linkedDosha: 'kapha' },
        { id: 'wind_down', section: 'nighttime', label: 'Calm screen wind-down', detail: '30 min before sleep', done: false, linkedDosha: 'vata' },
        { id: 'light_dinner', section: 'nighttime', label: 'Earlier warm dinner', detail: '2+ hours before bed', done: false, linkedDosha: 'pitta' },
        { id: 'symptom_check', section: 'status', label: 'Felt overly warm / restless / sluggish?', detail: 'Optional note for check-in context', done: false },
      ],
    },
  };
}

export function createInitialActivities(): ActivityEntry[] {
  return [
    {
      id: 'act-1',
      title: 'Walking',
      category: 'walking',
      valueChip: '6.8k',
      chipTone: 'sand',
      timeRange: '13:05',
      durationMin: 46,
      steps: 6840,
      avgHr: 98,
      wornOn: 'left_wrist',
      notes: 'Post-lunch brisk walk around the neighbourhood.',
      dateOffset: 0,
    },
    {
      id: 'act-2',
      title: 'Gentle yoga flow',
      category: 'yoga',
      valueChip: '30m',
      chipTone: 'sage',
      timeRange: '07:20',
      durationMin: 30,
      avgHr: 84,
      wornOn: 'left_wrist',
      notes: 'Slow stretching and breath awareness.',
      dateOffset: -1,
    },
    {
      id: 'act-3',
      title: 'Pranayama break',
      category: 'pranayama',
      valueChip: '10m',
      chipTone: 'sage',
      timeRange: '18:45',
      durationMin: 10,
      avgHr: 66,
      wornOn: 'left_wrist',
      dateOffset: -2,
    },
  ];
}

export function createInitialState(): AroviaState {
  const bundle = buildScenarioBundle('normal_week');
  const initialPrakriti: PrakritiResult = {
    id: 'prakriti-2026-12-02',
    vata: 44,
    pitta: 34,
    kapha: 22,
    typeLabel: 'Vata-Pitta',
    classification: 'dual',
    questionnaireVersion: 'v0.9-draft',
    takenAt: '2026-12-02T10:12:00+05:30',
    takenLabel: '2 Dec',
    source: 'questionnaire',
    summary:
      'Your questionnaire responses lean toward Vata and Pitta tendencies (adaptable energy and quick focus). This reflects your baseline constitution, never live band sensors, and is pending practitioner review.',
    answers: {
      frame_build: 'v',
      frame_joints: 'v',
      skin_texture: 'p',
      hair_type: 'v',
      appetite: 'p',
      digestion_feel: 'v',
      sleep_depth: 'v',
      sleep_onset: 'p',
      energy_pace: 'v',
      temperament: 'p',
      climate_pref: 'v',
      perspiration: 'p',
    },
  };

  const initialVikriti: VikritiAssessment = {
    id: 'vikriti-2026-12-17',
    generatedAt: '2026-12-17T20:15:00+05:30',
    displayDate: '17 Dec',
    status: 'active',
    confidence: 'medium',
    confidenceReason: 'Based on 2 weekly check-ins and 94% usable PPG data.',
    directions: {
      vata: 'rising',
      pitta: 'steady',
      kapha: 'steady',
    },
    estimates: { vata: 38, pitta: 12, kapha: 22 },
    severity: { vata: 'mild', pitta: 'balanced', kapha: 'mild' },
    contributingAnswers: ['Digestion: Steady', 'Sleep: Restful', 'Mind: Busy / slightly restless'],
    contributingBandTrends: ['Uneven daily activity rhythm', 'Resting pulse 58 bpm (usual 56–60)', 'ΔT +6.6°C (usual 5.8–7.8)'],
    summary:
      'Compared with your Vata-Pitta baseline, recent signals and check-in notes gently point toward a mild Vata shift—mainly from uneven movement timing. Confidence is medium.',
    limits: 'Interpretive wellness indicator, not a direct dosha measurement or medical diagnosis.',
  };

  return {
    theme: 'light',
    scenario: 'normal_week',
    user: {
      id: 'user-arjun',
      name: 'Arjun Mehta',
      initials: 'A',
      ageRange: '28–34',
      city: 'Bengaluru',
      language: 'en',
      createdAt: '2026-12-02T09:00:00+05:30',
      routineStreakDays: 7,
      onboardingCompleted: true,
    },
    consents: [
      {
        type: 'data_processing',
        label: 'Wellness data processing',
        description: 'Process band aggregates, baselines, and check-ins to generate wellness summaries (DPDP Act).',
        granted: true,
        timestamp: '2026-12-02T09:05:00+05:30',
        version: 'v1.0',
        required: true,
      },
      {
        type: 'chatbot_context',
        label: 'Arovia Ask context',
        description: 'Share processed summaries and quality flags with the assistant so replies stay grounded.',
        granted: true,
        timestamp: '2026-12-02T09:05:00+05:30',
        version: 'v1.0',
      },
      {
        type: 'notifications',
        label: 'Gentle reminders & check-in nudges',
        description: 'Sync notices, weekly check-in prompts, and optional Dinacharya reminders.',
        granted: true,
        timestamp: '2026-12-02T09:06:00+05:30',
        version: 'v1.0',
      },
      {
        type: 'location_opt_in',
        label: 'Optional location tagging',
        description: 'Off by default. Phone GPS tags outdoor walks only if you switch it on.',
        granted: false,
        timestamp: '2026-12-02T09:06:00+05:30',
        version: 'v1.0',
      },
    ],
    device: bundle.device,
    prakriti: initialPrakriti,
    prakritiHistory: [initialPrakriti],
    checkIns: [
      {
        id: 'ci-2026-12-17',
        weekStart: '2026-12-11',
        completedAt: '2026-12-17T20:15:00+05:30',
        displayDate: '17 Dec',
        windowDays: 7,
        answers: {
          digestion: 'steady',
          bowels: 'regular',
          sleep: 'restful',
          energy: 'uneven',
          mind: 'restless',
          skin_body: 'usual',
        },
      },
      {
        id: 'ci-2026-12-10',
        weekStart: '2026-12-04',
        completedAt: '2026-12-10T19:40:00+05:30',
        displayDate: '10 Dec',
        windowDays: 7,
        answers: {
          digestion: 'steady',
          bowels: 'regular',
          sleep: 'restful',
          energy: 'even',
          mind: 'calm',
          skin_body: 'usual',
        },
      },
    ],
    vikriti: initialVikriti,
    vikritiHistory: [initialVikriti],
    rhythmLogs: createInitialRhythmLogs(),
    activities: createInitialActivities(),
    weeklyPlan: [
      {
        id: 'plan-1',
        title: 'Consistent midday meal',
        cadence: 'Daily anchor',
        daysDone: 5,
        targetDays: 7,
        doneToday: true,
        description: 'Eat lunch inside a calm 60-minute window.',
      },
      {
        id: 'plan-2',
        title: '3-minute breathing break',
        cadence: 'Afternoon pause',
        daysDone: 3,
        targetDays: 7,
        doneToday: false,
        description: 'Slow nasal inhales and gentle extended exhales.',
      },
      {
        id: 'plan-3',
        title: 'Screen wind-down before sleep',
        cadence: 'Nightly cue',
        daysDone: 4,
        targetDays: 7,
        doneToday: false,
        description: 'Dim screens 30 minutes before turning in.',
      },
      {
        id: 'plan-4',
        title: 'Weekly Vikriti check-in',
        cadence: 'Once a week',
        daysDone: 1,
        targetDays: 1,
        doneToday: true,
        description: 'Six short questions to anchor your current state.',
      },
    ],
    haptics: [
      {
        id: 'hap-1',
        label: 'Morning warm-water cue',
        time: '07:30',
        pattern: 'gentle_pulse',
        enabled: true,
        days: 'Mon–Sun',
        description: 'Single soft wrist pulse.',
      },
      {
        id: 'hap-2',
        label: 'Posture & stretch pause',
        time: '15:30',
        pattern: 'double_tap',
        enabled: true,
        days: 'Mon–Fri',
        description: 'Two light taps. PPG sampling pauses during buzz.',
      },
      {
        id: 'hap-3',
        label: 'Evening wind-down',
        time: '22:00',
        pattern: 'long_wave',
        enabled: false,
        days: 'Mon–Sun',
        description: 'Slow fading pulse before bedtime.',
      },
    ],
    notifications: [
      {
        id: 'n-1',
        title: 'Mild Vata pattern noted',
        body: 'Uneven daily activity today pushed your interpretive Vata estimate to 38%.',
        timeLabel: '4m ago',
        type: 'insight',
        read: false,
        actionRoute: { name: 'dosha_detail', dosha: 'vata' },
        actionLabel: 'Inspect',
      },
      {
        id: 'n-2',
        title: 'Band synced cleanly',
        body: '94% of optical pulse windows passed quality gating. Battery at 84%.',
        timeLabel: '4m ago',
        type: 'sync',
        read: true,
        actionRoute: { name: 'device' },
        actionLabel: 'Band status',
      },
      {
        id: 'n-3',
        title: 'Micro-lesson unlocked: ΔT basics',
        body: 'Learn why skin temperature is always shown beside vented room air.',
        timeLabel: 'Yesterday',
        type: 'lesson',
        read: false,
        actionRoute: { name: 'lesson', lessonId: 'E05' },
        actionLabel: 'Read 90s',
      },
    ],
    chatThreads: [
      {
        id: 'thread-default',
        title: 'Vata imbalance, Today',
        contextLabel: 'Viewing: Vata imbalance, Today',
        updatedAt: '4m ago',
        messages: [
          {
            id: 'm-1',
            role: 'assistant',
            text: 'Good evening. Your recent readings may fit a mildly elevated Vata pattern, mainly from an uneven daily activity pattern. Your pulse and temperature are inside your usual range, so I cannot say more from the band alone. Did anything feel off, like restless sleep or irregular meals?',
            createdAt: '4m ago',
            evidence: {
              label: 'Based on',
              detail: 'Activity rhythm, pulse 58 bpm, check-in on 17 Dec',
              freshness: 'Updated 4 min ago',
              confidence: 'medium',
              qualityNote: 'Signal confidence: good',
            },
            quickReplies: ['Restless sleep', 'Irregular meals', 'Nothing unusual'],
            lessonId: 'E03',
            lessonTitle: 'Vata, Pitta & Kapha profiles',
          },
        ],
      },
    ],
    activeThreadId: 'thread-default',
    lessonProgress: {
      E01: { completed: true, quizAnswered: 1, quizCorrect: true, completedAt: '2 Dec' },
      E02: { completed: true, quizAnswered: 0, quizCorrect: true, completedAt: '2 Dec' },
      E04: { completed: true, quizAnswered: 0, quizCorrect: true, completedAt: '3 Dec' },
    },
    insightRatings: {},
    todayConfig: {
      heroMode: 'dosha_estimates',
      showSignalAndPrakriti: true,
      showCoachNote: true,
      showCoreVitals: true,
      showDailyOutlook: true,
      showActivities: true,
      showSeasonalNote: true,
      showWeeklyCheckInCard: true,
    },
    selectedDateOffset: 0,
    hintDevanagari: false,
    hydrationMl: 1800,
    hydrationHistory: [1500, 2000, 1800, 2200, 2400, 1900, 1800],
    sleepTargetTime: '22:30',
    unitSystem: 'metric',
    foodLogs: createInitialFoodLogs(),
    morningCheckIn: createInitialMorningCheckIn(),
    eveningCheckIn: createInitialEveningCheckIn(),
    blueprintChecked: {},
  };
}
