import { describe, expect, it } from 'vitest';
import {
  buildEstimatedSleepCycles,
  checkSafetyEscalation,
  classifyDoshaSeverity,
  computeDeltaT,
  computeDynamicDoshaAdjustments,
  computePrakritiResult,
  computeRoutineCompletion,
  computeVikritiAssessment,
  estimateCaloriesFromSteps,
  estimateRemainingBatteryHours,
  formatDeltaT,
  formatDistanceFromSteps,
  formatTemp,
  generateAskResponse,
} from '../lib/domain';
import {
  crc16CcittFalse,
  decodeSensorFrame,
  encodeHapticCmd,
  encodePpgModeCmd,
  encodeReplayCmd,
  encodeTempFrame,
} from '../lib/bleClient';
import { buildChatMarkdown, buildReportsCsv } from '../lib/export';
import { buildScenarioBundle, createInitialState } from '../data/scenarios';
import { BLUEPRINT_CHECKLIST, computeDoshaFactors } from '../data/blueprint';
import { buildDynamicSeasonalNote, describeWmoCode, type LiveWeatherSnapshot } from '../lib/seasonalWeather';
import {
  buildBuiltInFlashcards,
  buildNotebookLmSourcePack,
  buildQuizBlitzRound,
  bumpStudyStreakAndXp,
  parseNotebookLmCsv,
} from '../lib/studyStudio';
import { CAD_FIT_CHECKS, CAD_META, CAD_SUBASSEMBLIES } from '../data/cadSpec';
import {
  BLE_RELIABILITY_EXPERIMENTS,
  FIRMWARE_BUILD_SUMMARY,
  FULL_BAND_REPLAY_SAMPLES,
  KICAD_REV2_SUMMARY,
  LTSPICE_CIRCUITS,
  POWER_SCENARIOS,
  PPG_EXPERIMENTS,
  SENSOR_SIM_CARDS,
} from '../data/simulationTelemetry';
import { BLE_CONTROL_OPCODES, BLE_SERVICES } from '../data/bleContract';
import {
  AGNI_PROFILES,
  detectCurrentRitu,
  formatClockTime12h,
  formatRemainingDuration,
  getActiveClockWindow,
  getClockWindowProgress,
  PRANAYAMA_TECHNIQUES,
  SHAD_RASA_MATRIX,
} from '../data/ayurveda';
import { LESSONS } from '../data/education';
import { ACTIVITY_MODES, estimateActivityCalories, getActivityCardioPct, getActivityMode } from '../data/activityModes';

describe('computeDeltaT', () => {
  it('computes TMP119 minus SHT45 accurately', () => {
    expect(computeDeltaT(33.4, 26.8)).toBe(6.6);
    expect(computeDeltaT(34.6, 33.8)).toBe(0.8);
    expect(computeDeltaT(34.4, 23.2)).toBe(11.2);
  });

  it('returns null when either sensor reading is missing', () => {
    expect(computeDeltaT(null, 26.8)).toBeNull();
    expect(computeDeltaT(33.4, null)).toBeNull();
  });
});

describe('computePrakritiResult', () => {
  it('identifies single-dosha when dominant >= 60%', () => {
    const allVata = {
      frame_build: 'v',
      frame_joints: 'v',
      skin_texture: 'v',
      hair_type: 'v',
      appetite: 'v',
      digestion_feel: 'v',
      sleep_depth: 'v',
      sleep_onset: 'v',
      energy_pace: 'p',
      temperament: 'p',
      climate_pref: 'k',
      perspiration: 'k',
    };
    const res = computePrakritiResult(allVata);
    expect(res.classification).toBe('single');
    expect(res.typeLabel).toBe('Vata');
    expect(res.vata + res.pitta + res.kapha).toBe(100);
  });

  it('flags conflicting retake shifts >= 18 points', () => {
    const state = createInitialState();
    const kaphaHeavy = {
      frame_build: 'k',
      frame_joints: 'k',
      skin_texture: 'k',
      hair_type: 'k',
      appetite: 'k',
      digestion_feel: 'k',
      sleep_depth: 'k',
      sleep_onset: 'k',
      energy_pace: 'p',
      temperament: 'p',
      climate_pref: 'p',
      perspiration: 'p',
    };
    const res = computePrakritiResult(kaphaHeavy, state.prakriti);
    expect(res.conflictNote).toBeDefined();
    expect(res.conflictNote).toContain('practitioner review');
  });
});

describe('classifyDoshaSeverity', () => {
  it('maps estimates to calm severity buckets', () => {
    expect(classifyDoshaSeverity(12)).toBe('balanced');
    expect(classifyDoshaSeverity(38)).toBe('mild');
    expect(classifyDoshaSeverity(48)).toBe('elevated');
  });
});

describe('scenarios & data integrity', () => {
  it('shows continuous 7-day normal week ΔT series averaging 6.6°C while preserving genuine missing_sync nulls', () => {
    const bundle = buildScenarioBundle('normal_week');
    expect(bundle.series.delta_t.W.every((s) => s.value !== null && s.quality === 'good')).toBe(true);
    const valid = bundle.series.delta_t.W.map((s) => s.value as number);
    const avg = Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1));
    expect(avg).toBe(6.6);

    const stale = buildScenarioBundle('missing_sync');
    const sat = stale.series.delta_t.W[6];
    expect(sat.value).toBeNull();
    expect(sat.quality).toBe('missing');
  });

  it('hides dosha estimates and baseline comparisons during baseline building (Day 4/10)', () => {
    const bundle = buildScenarioBundle('baseline_building');
    expect(bundle.baselineReady).toBe(false);
    expect(bundle.baselineDays).toBe(4);
    expect(bundle.days[0].vataPct).toBeNull();
    expect(bundle.days[0].readiness).toBeNull();
  });

  it('withholds pulse and HRV during loose strap scenario', () => {
    const bundle = buildScenarioBundle('loose_strap');
    expect(bundle.device.strapFit).toBe('rejected');
    expect(bundle.days[0].restingHr).toBeNull();
    expect(bundle.days[0].hrvTrend).toBeNull();
  });
});

describe('computeVikritiAssessment', () => {
  it('stays still_learning when baseline days < 10', () => {
    const bundle = buildScenarioBundle('baseline_building');
    const res = computeVikritiAssessment(
      {
        id: 'ci-test',
        weekStart: '2026-12-12',
        completedAt: '2026-12-19',
        displayDate: '19 Dec',
        windowDays: 7,
        answers: { digestion: 'sharp', sleep: 'warm' },
      },
      bundle.days[0],
      4,
      1
    );
    expect(res.status).toBe('still_learning');
    expect(res.confidence).toBe('low');
  });
});

describe('computeRoutineCompletion', () => {
  it('excludes status item from trackable percentage', () => {
    const state = createInitialState();
    const res = computeRoutineCompletion(state.rhythmLogs['2026-12-19']);
    expect(res.total).toBe(6);
    expect(res.done).toBe(3);
    expect(res.pct).toBe(50);
  });
});

describe('Ask clinical guardrails & safety escalation', () => {
  it('triggers escalation for concerning medical symptoms', () => {
    expect(checkSafetyEscalation('I have chest pain and shortness of breath')).toBe(true);
    expect(checkSafetyEscalation('I have mild restless sleep')).toBe(false);

    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const msg = generateAskResponse('I have chest pain right now', state, bundle.days[0]);
    expect(msg.escalation).toBe(true);
    expect(msg.text.toLowerCase()).toContain('emergency');
  });

  it('refuses fever claims and cites wrist skin limitation', () => {
    const state = createInitialState();
    const bundle = buildScenarioBundle('warm_skin_cool_ambient');
    const msg = generateAskResponse('Do I have a fever?', state, bundle.days[0]);
    expect(msg.text.toLowerCase()).toContain('cannot detect fever');
    expect(msg.evidence?.detail).toContain('TMP119');
  });

  it('explains why EDA/stress sensing is omitted in V1', () => {
    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const msg = generateAskResponse('Where is my stress monitor?', state, bundle.days[0]);
    expect(msg.text).toContain('AD5940');
    expect(msg.text.toLowerCase()).toContain('deferred');
  });

  it('references logged meals in food queries and notes sleep estimation limits', () => {
    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const foodMsg = generateAskResponse('What foods may aggravate Pitta?', state, bundle.days[0]);
    expect(foodMsg.evidence?.label.toLowerCase()).toContain('user-reported');
    expect(foodMsg.text.toLowerCase()).toContain('dal tadka');

    const sleepMsg = generateAskResponse('How was my sleep this week?', state, bundle.days[0]);
    expect(sleepMsg.text.toLowerCase()).toContain('no validated clinical sleep stages');
    expect(sleepMsg.text).toContain('VEML7700');
  });
});

describe('product blueprint completeness & factor separation', () => {
  it('contains all 57 blueprint requirements across 8 categories', () => {
    const total = BLUEPRINT_CHECKLIST.reduce((sum, c) => sum + c.items.length, 0);
    expect(BLUEPRINT_CHECKLIST).toHaveLength(8);
    expect(total).toBe(57);
  });

  it('includes VEML7700 ambient light sensor and trend series', () => {
    const bundle = buildScenarioBundle('normal_week');
    expect(bundle.device.sensors.some((s) => s.id === 'veml7700')).toBe(true);
    expect(bundle.series.ambient_light.sensorLabel).toBe('VEML7700');
  });

  it('separates wearable, environment, and reported dosha factors accurately', () => {
    const state = createInitialState();
    const bundle = buildScenarioBundle('hot_day_high_ambient');
    const pittaFactors = computeDoshaFactors(
      'pitta',
      bundle.days[0],
      state.foodLogs,
      state.morningCheckIn,
      state.eveningCheckIn
    );
    expect(pittaFactors.some((f) => f.source === 'environment')).toBe(true);
    expect(pittaFactors.some((f) => f.source === 'reported')).toBe(true);
  });
});

describe('Phase 2 simulations, CAD twin, units, & BLE contract', () => {
  it('converts temperature and ΔT cleanly across metric and imperial', () => {
    expect(formatTemp(33.4, 'metric')).toBe('33.4°C');
    expect(formatTemp(33.4, 'imperial')).toBe('92.1°F');
    expect(formatTemp(null, 'imperial')).toBe('—');
    expect(formatDeltaT(6.6, 'metric')).toBe('+6.6°C');
    expect(formatDeltaT(6.6, 'imperial')).toBe('+11.9°F');
  });

  it('estimates remaining battery hours from Phase 2 PMIC budget modes', () => {
    expect(estimateRemainingBatteryHours(100, 'perf_3led')).toBeCloseTo(73.9, 1);
    expect(estimateRemainingBatteryHours(100, 'workout_green50')).toBeCloseTo(135.5, 1);
    expect(estimateRemainingBatteryHours(100, 'daily_green25')).toBeCloseTo(214.2, 1);
    expect(estimateRemainingBatteryHours(50, 'sleep_lp')).toBeCloseTo(327.8, 1);
  });

  it('loads all 10 CAD sub-assemblies and flags real PCB/battery/vent fit checks', () => {
    expect(CAD_SUBASSEMBLIES).toHaveLength(10);
    expect(CAD_META.kicadPcbLengthMm).toBeGreaterThan(CAD_META.pcbSlotLengthMm);
    expect(CAD_FIT_CHECKS.find((c) => c.id === 'fit-pcb')?.status).toBe('fail');
    expect(CAD_FIT_CHECKS.find((c) => c.id === 'fit-tmp')?.status).toBe('pass');
    expect(CAD_FIT_CHECKS.find((c) => c.id === 'fit-sht')?.status).toBe('missing');
  });

  it('contains reconciled Phase 2 telemetry, LTspice, KiCad, & Zephyr data', () => {
    expect(FULL_BAND_REPLAY_SAMPLES).toHaveLength(150);
    expect(POWER_SCENARIOS).toHaveLength(7);
    expect(PPG_EXPERIMENTS).toHaveLength(11);
    expect(BLE_RELIABILITY_EXPERIMENTS).toHaveLength(6);
    expect(LTSPICE_CIRCUITS).toHaveLength(6);
    expect(SENSOR_SIM_CARDS).toHaveLength(9);
    expect(KICAD_REV2_SUMMARY.bomPopulated + KICAD_REV2_SUMMARY.bomDnp).toBe(KICAD_REV2_SUMMARY.bomTotal);
    expect(KICAD_REV2_SUMMARY.ercViolations).toBe(0);
    expect(KICAD_REV2_SUMMARY.drcViolations).toBe(0);
    expect(FIRMWARE_BUILD_SUMMARY.replayRingFrames).toBe(128);
    expect(BLE_SERVICES.some((s) => s.uuidHint.startsWith('AA550000'))).toBe(true);
    expect(BLE_CONTROL_OPCODES.map((o) => o.opcode)).toEqual(['0x01', '0x02', '0x03']);
  });

  it('answers CAD fit and battery/firmware questions accurately in Ask', () => {
    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const cadAns = generateAskResponse('Does the PCB fit the CAD enclosure?', state, bundle.days[0]);
    expect(cadAns.text).toContain('aroviaandfinalll.f3d');
    expect(cadAns.text).toContain('44.0');

    const batAns = generateAskResponse('How long does the battery last?', state, bundle.days[0]);
    expect(batAns.text).toContain('73.9');
    expect(batAns.limits).toContain('PPK2');
  });

  it('encodes/decodes binary BLE frames with exact CRC-16/CCITT-FALSE', () => {
    const pkt = encodeTempFrame(42, 123456789n, [33.25, 33.5]);
    const decoded = decodeSensorFrame(pkt);
    expect(decoded).not.toBeNull();
    expect(decoded?.crcValid).toBe(true);
    expect(decoded?.seqNum).toBe(42);
    expect(decoded?.streamId).toBe(3);
    expect(decoded?.deviceTickUs).toBe(123456789n);
    expect(decoded?.tempSamplesC).toEqual([33.25, 33.5]);

    // Flip a byte and confirm CRC rejects corruption
    pkt[16] ^= 0xff;
    expect(decodeSensorFrame(pkt)?.crcValid).toBe(false);

    // Control point opcodes
    expect(Array.from(encodeReplayCmd(0x1234))).toEqual([0x01, 0x34, 0x12]);
    expect(Array.from(encodeHapticCmd(5))).toEqual([0x02, 0x05]);
    expect(Array.from(encodePpgModeCmd(2))).toEqual([0x03, 0x02]);
    expect(crc16CcittFalse(new Uint8Array([0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39]))).toBe(0x29b1);
  });

  it('computes dynamic Vata/Pitta/Kapha shifts from logs without altering missing days', () => {
    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const adj = computeDynamicDoshaAdjustments(
      {
        ...state,
        foodLogs: [
          {
            id: 'f-spicy',
            mealType: 'dinner',
            time: '20:00',
            description: 'Chili paneer',
            heaviness: 'heavy',
            tastes: ['pungent'],
            spicy: 5,
            oily: 4,
            dairy: true,
            caffeine: false,
            highSugar: false,
            alcohol: false,
            dateKey: '2026-12-19',
          },
        ],
      },
      bundle.days[0]
    );
    expect(adj.pittaDelta).toBeGreaterThan(0);
    expect(adj.kaphaDelta).toBeGreaterThan(0);

    const missing = buildScenarioBundle('missing_sync');
    const missingAdj = computeDynamicDoshaAdjustments(state, missing.days[0]);
    expect(missingAdj).toEqual({ vataDelta: 0, pittaDelta: 0, kaphaDelta: 0, notes: [] });
  });

  it('formats distance units and generates CSV/Markdown exports cleanly', () => {
    expect(formatDistanceFromSteps(6840, 'metric')).toBe('5.2 km');
    expect(formatDistanceFromSteps(6840, 'imperial')).toBe('3.2 mi');
    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const csv = buildReportsCsv(state, bundle.days);
    expect(csv).toContain('vata_pct_est,pitta_pct_est,kapha_pct_est');
    expect(csv).toContain('interpretive wellness estimates');
    const md = buildChatMarkdown(state.chatThreads[0]);
    expect(md).toContain('# ');
    expect(md).toContain('Wellness guidance only');
  });

  it('covers 24-hour Dosha Clock, Ritucharya seasons, Agni, Shad Rasa, Pranayama, and E01–E16 lessons', () => {
    expect(getActiveClockWindow(7).dosha).toBe('kapha');
    expect(getActiveClockWindow(12).dosha).toBe('pitta');
    expect(getActiveClockWindow(15).dosha).toBe('vata');
    expect(getActiveClockWindow(19).dosha).toBe('kapha');
    expect(getActiveClockWindow(23).dosha).toBe('pitta');
    expect(getActiveClockWindow(1).dosha).toBe('pitta');
    expect(getActiveClockWindow(4).dosha).toBe('vata');

    expect(detectCurrentRitu(11).id).toBe('hemanta');
    expect(detectCurrentRitu(7).id).toBe('varsha');
    expect(Object.keys(AGNI_PROFILES)).toEqual(['sama', 'vishama', 'tikshna', 'manda']);
    expect(SHAD_RASA_MATRIX).toHaveLength(6);
    expect(PRANAYAMA_TECHNIQUES).toHaveLength(4);
    expect(LESSONS).toHaveLength(16);

    const state = createInitialState();
    const bundle = buildScenarioBundle('normal_week');
    const agniAdj = computeDynamicDoshaAdjustments({ ...state, agniState: 'tikshna' }, bundle.days[0]);
    expect(agniAdj.pittaDelta).toBeGreaterThanOrEqual(6);
    expect(agniAdj.notes).toContain('+Pitta (Tikshna Agni)');

    const agniAsk = generateAskResponse('Explain my Agni and tongue check', { ...state, agniState: 'vishama' }, bundle.days[0]);
    expect(agniAsk.text).toContain('Vishama Agni');
    expect(agniAsk.lessonId).toBe('E13');
  });

  it('estimates calories burnt and builds exact-sum sleep cycle patterns honestly', () => {
    const cal = estimateCaloriesFromSteps(6840, 20);
    expect(cal.activeKcal).toBeGreaterThan(250);
    expect(cal.totalKcal).toBe(cal.bmrKcal + (cal.activeKcal ?? 0));
    expect(estimateCaloriesFromSteps(null)).toEqual({ activeKcal: null, totalKcal: null, bmrKcal: 1560 });

    const cycles = buildEstimatedSleepCycles(7.3, '23:12');
    const sumSegs = cycles.segments.reduce((s, seg) => s + seg.durationMin, 0);
    expect(sumSegs).toBe(cycles.totalMin);
    expect(cycles.totals.deepMin + cycles.totals.lightMin + cycles.totals.remMin + cycles.totals.awakeMin).toBe(cycles.totalMin);
    expect(cycles.efficiencyPct).toBeGreaterThanOrEqual(75);
    expect(cycles.efficiencyPct).toBeLessThanOrEqual(99);
    expect(cycles.approxCycles).toBeCloseTo(4.9, 1);
    expect(cycles.bedLabel).toBe('23:12');
  });

  it('includes sports and workout modes with intensity-scaled calorie estimates and swimming caution', () => {
    expect(ACTIVITY_MODES.length).toBeGreaterThanOrEqual(16);
    const ids = ACTIVITY_MODES.map((m) => m.id);
    expect(ids).toContain('weightlifting');
    expect(ids).toContain('swimming');
    expect(ids).toContain('badminton');
    expect(ids).toContain('cricket');
    expect(ids).toContain('football');
    expect(ids).toContain('running');
    expect(ids).toContain('hiit');
    expect(getActivityMode('swimming').waterNote).toBe(true);
    expect(estimateActivityCalories('badminton', 30, 'moderate')).toBe(222);
    expect(estimateActivityCalories('weightlifting', 40, 'vigorous')).toBeGreaterThan(
      estimateActivityCalories('weightlifting', 40, 'easy')
    );
    expect(getActivityCardioPct('weightlifting')).toBeLessThan(getActivityCardioPct('running'));
  });

  it('builds dynamic hemisphere-aware seasonal notes from live location & weather', () => {
    // December: Northern Hemisphere = Hemanta (early winter), Southern Hemisphere = Grishma (summer)
    expect(detectCurrentRitu(11, 28.61).id).toBe('hemanta');
    expect(detectCurrentRitu(11, -33.86).id).toBe('grishma');
    expect(detectCurrentRitu(7, -33.86).id).toBe('shishira');

    expect(describeWmoCode(0, true).icon).toBe('sun');
    expect(describeWmoCode(65, true).isWet).toBe(true);
    expect(describeWmoCode(95, false).icon).toBe('storm');

    const baseWeather: LiveWeatherSnapshot = {
      city: 'Delhi',
      region: 'Delhi',
      country: 'India',
      latitude: 28.61,
      longitude: 77.2,
      tempC: 9.2,
      feelsLikeC: 7.5,
      humidity: 32,
      windKmh: 24,
      highC: 22.0,
      lowC: 8.5,
      precipChancePct: 5,
      weatherCode: 0,
      conditionLabel: 'Clear sky',
      conditionIcon: 'sun',
      isDay: true,
      fetchedAt: new Date().toISOString(),
      source: 'open-meteo-city',
    };

    const coldDry = buildDynamicSeasonalNote({
      city: 'Delhi',
      weather: baseWeather,
      bandAmbientC: 23.0,
      bandHumidity: 48,
      unitSystem: 'metric',
      now: new Date('2026-12-23T08:00:00Z'),
    });
    expect(coldDry.isLive).toBe(true);
    expect(coldDry.doshaFocus).toBe('vata');
    expect(coldDry.title).toContain('Cold');
    expect(coldDry.title).toContain('Delhi');
    expect(coldDry.suggestions.some((s) => s.includes('Low humidity'))).toBe(true);
    expect(coldDry.suggestions.some((s) => s.includes('Wide temperature swing'))).toBe(true);
    expect(coldDry.bandComparison).toContain('warmer than outdoor');

    const heatwave = buildDynamicSeasonalNote({
      city: 'Sydney',
      weather: { ...baseWeather, city: 'Sydney', region: 'NSW', latitude: -33.86, tempC: 36.2, feelsLikeC: 39.0, humidity: 58, windKmh: 10 },
      bandAmbientC: 25.0,
      bandHumidity: 50,
      unitSystem: 'imperial',
      now: new Date('2026-12-23T08:00:00Z'),
    });
    expect(heatwave.ritu.id).toBe('grishma');
    expect(heatwave.doshaFocus).toBe('pitta');
    expect(heatwave.hemisphereLabel).toBe('Southern Hemisphere');
    expect(heatwave.title).toContain('°F');
    expect(heatwave.bandComparison).toContain('cooler than outdoor');

    const rainNote = buildDynamicSeasonalNote({
      city: 'Mumbai',
      weather: { ...baseWeather, city: 'Mumbai', tempC: 27.4, humidity: 86, weatherCode: 65, precipChancePct: 90, conditionLabel: 'Heavy rain', conditionIcon: 'rain' },
      bandAmbientC: 26.8,
      bandHumidity: 70,
      now: new Date('2026-07-15T08:00:00Z'),
    });
    expect(rainNote.doshaFocus).toBe('kapha');
    expect(rainNote.suggestions.some((s) => s.includes('Damp air'))).toBe(true);

    const offline = buildDynamicSeasonalNote({
      city: 'Pune',
      weather: null,
      bandAmbientC: 26.8,
      bandHumidity: 55,
      now: new Date('2026-05-10T08:00:00Z'),
    });
    expect(offline.isLive).toBe(false);
    expect(offline.season).toContain('May');
    expect(offline.title).toContain('Pune');
  });

  it('computes accurate 24-hour Dosha Clock window progress, remaining time, and 12h formatting', () => {
    expect(formatClockTime12h(0)).toBe('12:00 AM');
    expect(formatClockTime12h(720)).toBe('12:00 PM');
    expect(formatClockTime12h(14 * 60 + 46)).toBe('2:46 PM');
    expect(formatRemainingDuration(194)).toBe('3h 14m');
    expect(formatRemainingDuration(45)).toBe('45m');

    const aft = getClockWindowProgress(14 * 60 + 46);
    expect(aft.window.id).toBe('vata-pm');
    expect(aft.nextWindow.id).toBe('kapha-pm');
    expect(aft.elapsedMin).toBe(46);
    expect(aft.remainingMin).toBe(194);
    expect(aft.nextStartLabel).toBe('6 PM');

    const nightWrap = getClockWindowProgress(1 * 60 + 30);
    expect(nightWrap.window.id).toBe('pitta-pm');
    expect(nightWrap.elapsedMin).toBe(210);
    expect(nightWrap.remainingMin).toBe(30);
    expect(nightWrap.nextWindow.id).toBe('vata-am');
  });

  it('builds flashcards, parses NotebookLM CSV/TSV exports, builds source packs & Quiz Blitz rounds', () => {
    const cards = buildBuiltInFlashcards();
    expect(cards.length).toBeGreaterThanOrEqual(45);
    expect(cards.some((c) => c.deck === 'ayurveda')).toBe(true);
    expect(cards.some((c) => c.deck === 'sensors')).toBe(true);
    expect(cards.some((c) => c.deck === 'seasons')).toBe(true);
    expect(cards.some((c) => c.deck === 'glossary')).toBe(true);

    // RFC-4180 CSV with header, quoted commas, escaped quotes, duplicate row & blank line
    const csv = [
      'Front,Back',
      '"What is ΔT?","TMP119 wrist minus SHT45 ""vented"" room air, not fever"',
      '"What is ΔT?","TMP119 wrist minus SHT45 ""vented"" room air, not fever"',
      '"Prakriti","Baseline constitution"',
      '',
      'IncompleteRowOnly',
    ].join('\n');
    const parsed = parseNotebookLmCsv(csv);
    expect(parsed.cards).toHaveLength(2);
    expect(parsed.cards[0].back).toBe('TMP119 wrist minus SHT45 "vented" room air, not fever');
    expect(parsed.skipped).toBe(2);

    // TSV support
    const tsv = 'Question\tAnswer\nAgni\tDigestive fire and steadiness\n';
    expect(parseNotebookLmCsv(tsv).cards).toHaveLength(1);

    // Source pack scopes
    const fullPack = buildNotebookLmSourcePack('all');
    const sensorPack = buildNotebookLmSourcePack('sensors');
    expect(fullPack.markdown).toContain('## Lessons');
    expect(fullPack.markdown).toContain('## Classical Ayurveda Reference');
    expect(fullPack.itemCount).toBeGreaterThan(sensorPack.itemCount);

    // Quiz Blitz round
    const round = buildQuizBlitzRound(5, 42);
    expect(round).toHaveLength(5);
    expect(round.every((q) => q.correctIndex >= 0 && q.correctIndex < q.options.length)).toBe(true);

    // XP + consecutive-day streak
    const s1 = bumpStudyStreakAndXp(
      { cardBox: {}, xp: 0, streakDays: 0, lastStudyDate: null, quizzesCompleted: 0, importedDecks: [] },
      12,
      '2026-12-22'
    );
    expect(s1.xp).toBe(12);
    expect(s1.streakDays).toBe(1);
    const s2 = bumpStudyStreakAndXp(s1, 15, '2026-12-23');
    expect(s2.xp).toBe(27);
    expect(s2.streakDays).toBe(2);
  });
});
