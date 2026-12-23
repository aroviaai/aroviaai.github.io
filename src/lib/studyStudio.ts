import {
  AGNI_PROFILES,
  DOSHA_CLOCK_WINDOWS,
  PRANAYAMA_TECHNIQUES,
  RITU_SEASONS,
  SHAD_RASA_MATRIX,
} from '../data/ayurveda';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';

export type TopicDeckId =
  | 'doshas'
  | 'prakriti'
  | 'sensors'
  | 'agni'
  | 'clock'
  | 'seasons'
  | 'tastes'
  | 'breath';

export type DeckFilterId = 'all' | 'due' | TopicDeckId;

export interface TopicDeckMeta {
  id: TopicDeckId;
  title: string;
  subtitle: string;
  color: string;
  tintBg: string;
}

export const TOPIC_DECKS: TopicDeckMeta[] = [
  { id: 'doshas', title: 'Doshas 101', subtitle: 'Vata · Pitta · Kapha', color: 'var(--brand-sand)', tintBg: 'var(--brand-amber-bg)' },
  { id: 'prakriti', title: 'Prakriti & Vikriti', subtitle: 'Birth vs today', color: 'var(--brand-sage)', tintBg: 'var(--brand-green-bg)' },
  { id: 'sensors', title: 'Band & ΔT', subtitle: 'TMP119 · SHT45 · PPG', color: 'var(--brand-terracotta)', tintBg: 'var(--brand-pitta-bg)' },
  { id: 'agni', title: 'Agni & Digestion', subtitle: '4 fire states', color: 'var(--brand-sand)', tintBg: 'var(--brand-amber-bg)' },
  { id: 'clock', title: 'Dosha Clock', subtitle: '24-hr rhythm', color: 'var(--brand-sage)', tintBg: 'var(--brand-green-bg)' },
  { id: 'seasons', title: '6 Seasons', subtitle: 'Ritucharya shifts', color: 'var(--brand-terracotta)', tintBg: 'var(--brand-pitta-bg)' },
  { id: 'tastes', title: '6 Tastes', subtitle: 'Shad Rasa & food', color: 'var(--brand-sand)', tintBg: 'var(--brand-amber-bg)' },
  { id: 'breath', title: 'Breath & Ojas', subtitle: 'Pranayama & calm', color: 'var(--brand-sage)', tintBg: 'var(--brand-green-bg)' },
];

export interface StudyCard {
  id: string;
  deck: TopicDeckId;
  front: string;
  back: string;
  /** Short term label used in the Match Game */
  matchTerm: string;
  /** Ultra-short meaning used in the Match Game */
  matchDef: string;
  tag: string;
  example?: string;
  sanskrit?: string;
  lessonId?: string;
}

export interface MatchTile {
  uid: string;
  pairId: string;
  kind: 'term' | 'def';
  label: string;
}

export interface StudyStoreState {
  /** cardId -> Leitner box (0=again, 1=good, 2=mastered) */
  cardBox: Record<string, 0 | 1 | 2>;
  xp: number;
  streakDays: number;
  lastStudyDate: string | null;
  quizzesCompleted: number;
  bestMatchSec: number | null;
}

export interface QuizBlitzItem {
  id: string;
  deck: TopicDeckId;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  tag: string;
  lessonId?: string;
}

const STUDY_STORE_KEY = 'arovia_study_studio_v2';

export function todayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadStudyStore(): StudyStoreState {
  const fallback: StudyStoreState = {
    cardBox: {},
    xp: 0,
    streakDays: 0,
    lastStudyDate: null,
    quizzesCompleted: 0,
    bestMatchSec: null,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STUDY_STORE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StudyStoreState>;
    return {
      cardBox: parsed.cardBox && typeof parsed.cardBox === 'object' ? parsed.cardBox : {},
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streakDays: typeof parsed.streakDays === 'number' && Number.isFinite(parsed.streakDays) ? parsed.streakDays : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : null,
      quizzesCompleted: typeof parsed.quizzesCompleted === 'number' ? parsed.quizzesCompleted : 0,
      bestMatchSec: typeof parsed.bestMatchSec === 'number' && Number.isFinite(parsed.bestMatchSec) ? parsed.bestMatchSec : null,
    };
  } catch {
    return fallback;
  }
}

export function saveStudyStore(store: StudyStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDY_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function bumpStudyStreakAndXp(store: StudyStoreState, xpDelta: number, dateStr = todayIsoDate()): StudyStoreState {
  let nextStreak = store.streakDays;
  if (store.lastStudyDate !== dateStr) {
    if (!store.lastStudyDate) {
      nextStreak = 1;
    } else {
      const prev = new Date(`${store.lastStudyDate}T00:00:00`);
      const curr = new Date(`${dateStr}T00:00:00`);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
      nextStreak = diffDays === 1 ? store.streakDays + 1 : 1;
    }
  }
  return {
    ...store,
    xp: store.xp + xpDelta,
    streakDays: Math.max(1, nextStreak),
    lastStudyDate: dateStr,
  };
}

function deckForLesson(lessonId: string): TopicDeckId {
  if (lessonId === 'E01' || lessonId === 'E03' || lessonId === 'E12') return 'doshas';
  if (lessonId === 'E02' || lessonId === 'E08' || lessonId === 'E09') return 'prakriti';
  if (lessonId === 'E04' || lessonId === 'E05' || lessonId === 'E06' || lessonId === 'E07') return 'sensors';
  if (lessonId === 'E10' || lessonId === 'E14') return 'clock';
  if (lessonId === 'E11' || lessonId === 'E15') return 'seasons';
  if (lessonId === 'E13') return 'agni';
  return 'breath';
}

export function buildBuiltInFlashcards(): StudyCard[] {
  const curated: StudyCard[] = [
    // ── DOSHAS 101 ──
    {
      id: 'd-vata',
      deck: 'doshas',
      front: 'Vata runs on which two elements?',
      back: 'Air + Ether — movement, creativity, breath, and quick energy.',
      matchTerm: 'Vata',
      matchDef: 'Air + Ether · movement',
      tag: 'Doshas 101',
      example: 'High Vata: cold hands, restless mind',
      sanskrit: 'वात',
      lessonId: 'E03',
    },
    {
      id: 'd-pitta',
      deck: 'doshas',
      front: 'Pitta runs on which two elements?',
      back: 'Fire + Water — digestion, sharp focus, heat, and drive.',
      matchTerm: 'Pitta',
      matchDef: 'Fire + Water · heat & focus',
      tag: 'Doshas 101',
      example: 'High Pitta: acidity, feeling overheated',
      sanskrit: 'पित्त',
      lessonId: 'E03',
    },
    {
      id: 'd-kapha',
      deck: 'doshas',
      front: 'Kapha runs on which two elements?',
      back: 'Earth + Water — calm steadiness, strength, sleep, and lubrication.',
      matchTerm: 'Kapha',
      matchDef: 'Earth + Water · stability',
      tag: 'Doshas 101',
      example: 'High Kapha: sluggishness, heavy mornings',
      sanskrit: 'कफ',
      lessonId: 'E03',
    },
    {
      id: 'd-dosha-meaning',
      deck: 'doshas',
      front: 'Are doshas a medical diagnosis?',
      back: 'Never — they are a traditional pattern lens for habits, energy, and balance.',
      matchTerm: 'Dosha',
      matchDef: 'Traditional pattern lens',
      tag: 'Doshas 101',
      example: 'Not a blood test or fever score',
      lessonId: 'E01',
    },
    {
      id: 'd-vata-calm',
      deck: 'doshas',
      front: 'Quickest way to ground busy Vata?',
      back: 'Warm cooked food, steady bedtime, gentle oil massage, and slow exhales.',
      matchTerm: 'Ground Vata',
      matchDef: 'Warmth + steady routine',
      tag: 'Doshas 101',
      example: 'Try warm moong soup or sesame oil',
      lessonId: 'E03',
    },
    {
      id: 'd-pitta-calm',
      deck: 'doshas',
      front: 'Quickest way to cool fiery Pitta?',
      back: 'Cooling drinks, less chili, midday shade, and Sheetali breathing.',
      matchTerm: 'Cool Pitta',
      matchDef: 'Hydrate + ease off heat',
      tag: 'Doshas 101',
      example: 'Try cucumber, fennel tea, early walks',
      lessonId: 'E03',
    },
    {
      id: 'd-kapha-calm',
      deck: 'doshas',
      front: 'Quickest way to wake sleepy Kapha?',
      back: 'Brisk morning movement, lighter warm meals, and skipping daytime naps.',
      matchTerm: 'Wake Kapha',
      matchDef: 'Brisk motion + light food',
      tag: 'Doshas 101',
      example: 'Morning walk + ginger tea',
      lessonId: 'E03',
    },
    {
      id: 'd-doctor',
      deck: 'doshas',
      front: 'When should you skip the band & call a doctor?',
      back: 'Chest pain, trouble breathing, fainting, high fever, or lasting symptoms.',
      matchTerm: 'Red flags',
      matchDef: 'See a doctor, not the app',
      tag: 'Safety',
      example: 'India emergency: 112 / 108',
      lessonId: 'E12',
    },

    // ── PRAKRITI & VIKRITI ──
    {
      id: 'pv-prakriti',
      deck: 'prakriti',
      front: 'What is Prakriti?',
      back: 'Your natural birth baseline — it stays mostly steady for life.',
      matchTerm: 'Prakriti',
      matchDef: 'Steady baseline from birth',
      tag: 'Constitution',
      example: 'Example: Vata-Pitta',
      sanskrit: 'प्रकृति',
      lessonId: 'E02',
    },
    {
      id: 'pv-vikriti',
      deck: 'prakriti',
      front: 'What is Vikriti?',
      back: 'Your current short-term drift caused by sleep, food, stress, or weather.',
      matchTerm: 'Vikriti',
      matchDef: 'Current temporary shift',
      tag: 'Constitution',
      example: 'Updates with weekly check-ins',
      sanskrit: 'विकृति',
      lessonId: 'E02',
    },
    {
      id: 'pv-tridoshic',
      deck: 'prakriti',
      front: 'What does Tridoshic mean?',
      back: 'All three doshas sit in roughly balanced proportion.',
      matchTerm: 'Tridoshic',
      matchDef: 'All 3 doshas balanced',
      tag: 'Constitution',
      example: 'Rare & sensitive to routine swings',
      lessonId: 'E02',
    },
    {
      id: 'pv-baseline',
      deck: 'prakriti',
      front: 'Why wait 10 days before comparing trends?',
      back: 'So Arovia learns YOUR personal normal instead of generic population averages.',
      matchTerm: '10-day baseline',
      matchDef: 'Learns your personal range',
      tag: 'Your Data',
      example: 'No fake early guesses',
      lessonId: 'E04',
    },
    {
      id: 'pv-weekly',
      deck: 'prakriti',
      front: 'Why keep a 6-question weekly check-in?',
      back: 'Sensors catch motion & heat; only you know digestion, mood, and sleep feel.',
      matchTerm: 'Weekly check-in',
      matchDef: 'Adds mind & gut context',
      tag: 'Check-in',
      example: 'Under 2 minutes once a week',
      lessonId: 'E08',
    },
    {
      id: 'pv-conflict',
      deck: 'prakriti',
      front: 'Why might a Prakriti retake shift sharply?',
      back: 'Recent stress or illness can disguise itself as your baseline — keep both notes.',
      matchTerm: 'Retake drift',
      matchDef: 'Current stress masks baseline',
      tag: 'Constitution',
      lessonId: 'E09',
    },

    // ── BAND & ΔT (SENSORS) ──
    {
      id: 'sn-tmp',
      deck: 'sensors',
      front: 'What does the TMP119 chip measure?',
      back: 'Wrist skin temperature only — NEVER core body temperature or fever.',
      matchTerm: 'TMP119',
      matchDef: 'Wrist skin temp (not fever)',
      tag: 'Sensors',
      example: 'Typical wrist: 32.8–34.0°C',
      lessonId: 'E05',
    },
    {
      id: 'sn-sht',
      deck: 'sensors',
      front: 'What does the SHT45 chip measure?',
      back: 'Vented room/surrounding air temperature & relative humidity.',
      matchTerm: 'SHT45',
      matchDef: 'Ambient air & humidity',
      tag: 'Sensors',
      example: 'Away from wrist & PCB heat',
      lessonId: 'E05',
    },
    {
      id: 'sn-dt',
      deck: 'sensors',
      front: 'How is ΔT calculated?',
      back: 'TMP119 skin temp minus SHT45 ambient air — separates body from room heat.',
      matchTerm: 'ΔT',
      matchDef: 'Skin temp minus room air',
      tag: 'Sensors',
      example: '33.4°C − 26.8°C = +6.6°C',
      lessonId: 'E05',
    },
    {
      id: 'sn-ppg',
      deck: 'sensors',
      front: 'What does MAX86141 + SFH7072 read?',
      back: 'Optical wrist pulse (HR) and steady-window beat intervals (HRV trend).',
      matchTerm: 'MAX86141',
      matchDef: 'Optical PPG heart rate',
      tag: 'Sensors',
      example: 'Needs snug fit + low motion',
      lessonId: 'E06',
    },
    {
      id: 'sn-bmi',
      deck: 'sensors',
      front: 'What does the BMI270 motion sensor do?',
      back: 'Counts steps, flags movement rhythm, and detects wrist motion artifacts.',
      matchTerm: 'BMI270',
      matchDef: 'Steps & motion gating',
      tag: 'Sensors',
      example: 'Improves PPG signal trust',
      lessonId: 'E04',
    },
    {
      id: 'sn-fsr',
      deck: 'sensors',
      front: 'Why is there an FSR402 strap-fit sensor?',
      back: 'Rejects loose-contact air gaps so bad readings never fake trends.',
      matchTerm: 'FSR402',
      matchDef: 'Checks strap snugness',
      tag: 'Sensors',
      example: 'Loose = paused heart rate',
      lessonId: 'E07',
    },
    {
      id: 'sn-eda',
      deck: 'sensors',
      front: 'Why is there no stress/EDA score in V1?',
      back: 'The AD5940 sensor is deferred pending safety & real-world validation.',
      matchTerm: 'AD5940',
      matchDef: 'Deferred · no EDA in V1',
      tag: 'Honesty',
      example: 'Zero fake stress numbers',
      lessonId: 'E04',
    },
    {
      id: 'sn-swim',
      deck: 'sensors',
      front: 'How accurate is optical HR underwater?',
      back: 'Weaker than dry wear — water & arm strokes scatter light pulses.',
      matchTerm: 'Swim PPG',
      matchDef: 'Less accurate underwater',
      tag: 'Activity',
      example: 'Use swim timing + effort',
      lessonId: 'E06',
    },

    // ── BREATH & OJAS ──
    {
      id: 'br-ojas',
      deck: 'breath',
      front: 'What is Ojas in Ayurveda?',
      back: 'Deep resilience and steady vitality built through rest, warm food & calm.',
      matchTerm: 'Ojas',
      matchDef: 'Resilience & calm vitality',
      tag: 'Vitality',
      example: 'Not a wearable sensor number',
      sanskrit: 'ओजस्',
      lessonId: 'E16',
    },
    {
      id: 'br-ama',
      deck: 'breath',
      front: 'What is Ama?',
      back: 'Traditional idea of sluggish/undigested residue — deferred from V1 scoring.',
      matchTerm: 'Ama',
      matchDef: 'Incomplete digestion idea',
      tag: 'Ayurveda',
      sanskrit: 'आम',
      lessonId: 'E01',
    },
    {
      id: 'br-abhyanga',
      deck: 'breath',
      front: 'What is Abhyanga?',
      back: 'Warm oil self-massage (often sesame) before bathing to calm Vata.',
      matchTerm: 'Abhyanga',
      matchDef: 'Warm oil self-massage',
      tag: 'Ritual',
      example: 'Great in cool dry weather',
      sanskrit: 'अभ्यङ्ग',
    },
  ];

  // Auto-add compact cards for Agni profiles
  for (const p of Object.values(AGNI_PROFILES)) {
    const shortName = p.title.split(' (')[0];
    curated.push({
      id: `ag-${p.key}`,
      deck: 'agni',
      front: `What is ${shortName}?`,
      back: p.summary,
      matchTerm: shortName,
      matchDef: p.key === 'sama' ? 'Balanced, steady hunger' : p.key === 'vishama' ? 'Irregular · gas/bloating' : p.key === 'tikshna' ? 'Sharp · fast/acidity' : 'Slow · heavy after meals',
      tag: 'Agni',
      example: p.signs[0],
      sanskrit: p.sanskrit,
      lessonId: 'E13',
    });
  }
  curated.push({
    id: 'ag-meaning',
    deck: 'agni',
    front: 'Why does Ayurveda track Agni first?',
    back: 'Steady digestion is viewed as the root of clear energy and balanced doshas.',
    matchTerm: 'Agni',
    matchDef: 'Digestive fire & steadiness',
    tag: 'Agni',
    example: 'Self-reported, not measured',
    sanskrit: 'अग्नि',
    lessonId: 'E13',
  });

  // Auto-add compact cards for the 24-hr Dosha Clock
  for (const w of DOSHA_CLOCK_WINDOWS) {
    curated.push({
      id: `clk-${w.id}`,
      deck: 'clock',
      front: `Who leads ${w.label}?`,
      back: `${w.headline.split(' · ')[0]} — ${w.headline.split(' · ')[1]}.`,
      matchTerm: w.label,
      matchDef: w.headline.split(' · ')[0],
      tag: 'Dosha Clock',
      example: `Best: ${w.bestFor[0]}`,
      lessonId: 'E14',
    });
  }

  // Auto-add compact cards for all 6 Indian Seasons (Ritucharya)
  for (const r of RITU_SEASONS) {
    const shortName = r.name.split(' (')[0];
    curated.push({
      id: `rt-${r.id}`,
      deck: 'seasons',
      front: `${shortName} (${r.months}) — main focus?`,
      back: `${r.focusDosha.toUpperCase()} balance · Favor ${r.favorTastes}.`,
      matchTerm: shortName,
      matchDef: `${r.months} · ${r.focusDosha.toUpperCase()}`,
      tag: 'Ritucharya',
      example: r.ahara[0],
      sanskrit: r.sanskrit,
      lessonId: 'E15',
    });
  }
  curated.push({
    id: 'rt-sandhi',
    deck: 'seasons',
    front: 'What is Ritu Sandhi?',
    back: 'The 2-week season changeover — shift food & habits gradually.',
    matchTerm: 'Ritu Sandhi',
    matchDef: '2-week season transition',
    tag: 'Ritucharya',
    example: 'Last week of old + 1st of new',
    lessonId: 'E15',
  });

  // Auto-add compact cards for all 6 Tastes (Shad Rasa)
  for (const t of SHAD_RASA_MATRIX) {
    curated.push({
      id: `sr-${t.taste.toLowerCase()}`,
      deck: 'tastes',
      front: `${t.taste} (${t.sanskrit}) — effect on V / P / K?`,
      back: `V ${t.vata} · P ${t.pitta} · K ${t.kapha} (${t.elements})`,
      matchTerm: `${t.taste} (${t.sanskrit})`,
      matchDef: `V${t.vata} P${t.pitta} K${t.kapha}`,
      tag: 'Shad Rasa',
      example: t.examples,
    });
  }

  // Auto-add compact cards for the 4 Pranayama techniques
  for (const tech of PRANAYAMA_TECHNIQUES) {
    const rhythm = [
      `In ${tech.inhaleSec}s`,
      tech.holdSec > 0 ? `Hold ${tech.holdSec}s` : null,
      `Out ${tech.exhaleSec}s`,
    ]
      .filter(Boolean)
      .join(' · ');
    curated.push({
      id: `pr-${tech.id}`,
      deck: 'breath',
      front: `${tech.name} — best for?`,
      back: tech.bestFor,
      matchTerm: tech.name.split(' (')[0],
      matchDef: tech.bestFor,
      tag: 'Pranayama',
      example: rhythm,
      sanskrit: tech.sanskrit,
      lessonId: 'E16',
    });
  }

  return curated;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = Math.abs(Math.floor(seed)) || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildMatchBoard(
  deckFilter: DeckFilterId = 'all',
  pairCount = 4,
  seed = Date.now()
): MatchTile[] {
  const all = buildBuiltInFlashcards();
  const scoped =
    deckFilter === 'all' || deckFilter === 'due'
      ? all
      : all.filter((c) => c.deck === deckFilter);
  const chosen = deterministicShuffle(scoped.length >= pairCount ? scoped : all, seed).slice(0, pairCount);
  const tiles: MatchTile[] = [];
  for (const c of chosen) {
    tiles.push({ uid: `t-${c.id}`, pairId: c.id, kind: 'term', label: c.matchTerm });
    tiles.push({ uid: `d-${c.id}`, pairId: c.id, kind: 'def', label: c.matchDef });
  }
  return deterministicShuffle(tiles, seed + 97);
}

export function buildQuizBlitzRound(
  count = 5,
  seed = Date.now(),
  deckFilter: DeckFilterId = 'all'
): QuizBlitzItem[] {
  const pool: QuizBlitzItem[] = LESSONS.map((l) => ({
    id: `qb-ls-${l.id}`,
    deck: deckForLesson(l.id),
    prompt: l.quiz.question,
    options: l.quiz.options,
    correctIndex: l.quiz.correctIndex,
    explanation: l.quiz.explanation,
    tag: `${l.code} · ${l.category}`,
    lessonId: l.id,
  }));

  const glossaryChoices = GLOSSARY_TERMS.slice(0, 12);
  glossaryChoices.forEach((g, idx) => {
    const distractors = deterministicShuffle(
      glossaryChoices.filter((o) => o.id !== g.id),
      seed + idx * 17
    ).slice(0, 3);
    const optionsRaw = deterministicShuffle([g, ...distractors], seed + idx * 31);
    pool.push({
      id: `qb-gl-${g.id}`,
      deck: g.category === 'Band & Signals' ? 'sensors' : 'doshas',
      prompt: `Which term means “${g.shortDef.replace(/\.$/, '')}”?`,
      options: optionsRaw.map((o) => o.term),
      correctIndex: optionsRaw.findIndex((o) => o.id === g.id),
      explanation: `${g.term} (${g.pronunciation}): ${g.shortDef}`,
      tag: g.category,
      lessonId: g.relatedLessonId,
    });
  });

  const scoped =
    deckFilter === 'all' || deckFilter === 'due'
      ? pool
      : pool.filter((q) => q.deck === deckFilter);
  const chosenPool = scoped.length >= 3 ? scoped : pool;
  return deterministicShuffle(chosenPool, seed).slice(0, Math.min(count, chosenPool.length));
}
