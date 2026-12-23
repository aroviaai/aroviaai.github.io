import {
  AGNI_PROFILES,
  DOSHA_CLOCK_WINDOWS,
  RITU_SEASONS,
  SHAD_RASA_MATRIX,
} from '../data/ayurveda';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';

export type BuiltInDeckId = 'all' | 'due' | 'ayurveda' | 'sensors' | 'seasons' | 'glossary';

export interface StudyCard {
  id: string;
  deck: 'ayurveda' | 'sensors' | 'seasons' | 'glossary' | 'notebooklm';
  front: string;
  back: string;
  tag: string;
  hint?: string;
  sanskrit?: string;
  lessonId?: string;
}

export interface ImportedDeck {
  id: string;
  name: string;
  source: 'notebooklm-csv' | 'notebooklm-paste' | 'backend-ai';
  createdAt: string;
  cards: StudyCard[];
}

export interface StudyStoreState {
  /** cardId -> Leitner box (0=learning/again, 1=hard, 2=good/mastered) */
  cardBox: Record<string, 0 | 1 | 2>;
  xp: number;
  streakDays: number;
  lastStudyDate: string | null;
  quizzesCompleted: number;
  importedDecks: ImportedDeck[];
}

export interface QuizBlitzItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  tag: string;
  lessonId?: string;
}

const STUDY_STORE_KEY = 'arovia_study_studio_v1';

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
    importedDecks: [],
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
      importedDecks: Array.isArray(parsed.importedDecks) ? parsed.importedDecks : [],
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

export function buildBuiltInFlashcards(): StudyCard[] {
  const cards: StudyCard[] = [];

  // 1. Glossary terms
  for (const g of GLOSSARY_TERMS) {
    cards.push({
      id: `gl-${g.id}`,
      deck: g.category === 'Band & Signals' ? 'sensors' : 'glossary',
      front: g.term,
      back: g.shortDef,
      tag: g.category,
      hint: `Pronounced: ${g.pronunciation}`,
      sanskrit: g.devanagari,
      lessonId: g.relatedLessonId,
    });
  }

  // 2. Lessons core quiz + takeaway cards
  for (const l of LESSONS) {
    const deck: StudyCard['deck'] =
      l.category === 'Your Data'
        ? 'sensors'
        : l.category === 'Seasons' || l.category === 'Daily Rhythm'
        ? 'seasons'
        : 'ayurveda';
    cards.push({
      id: `ls-${l.id}`,
      deck,
      front: l.quiz.question,
      back: `${l.quiz.options[l.quiz.correctIndex]} — ${l.quiz.explanation}`,
      tag: `${l.code} · ${l.category}`,
      hint: l.title,
      lessonId: l.id,
    });
  }

  // 3. Agni profiles
  for (const p of Object.values(AGNI_PROFILES)) {
    cards.push({
      id: `ag-${p.key}`,
      deck: 'ayurveda',
      front: `What characterizes ${p.title}?`,
      back: `${p.summary} Signs: ${p.signs.slice(0, 2).join(', ')}.`,
      tag: 'Agni',
      sanskrit: p.sanskrit,
      lessonId: 'E13',
    });
  }

  // 4. 6 Indian Seasons (Ritucharya)
  for (const r of RITU_SEASONS) {
    cards.push({
      id: `rt-${r.id}`,
      deck: 'seasons',
      front: `${r.name} (${r.months}): which dosha & tastes?`,
      back: `Focus: ${r.focusDosha.toUpperCase()} · Favor ${r.favorTastes}. ${r.dominantShift}.`,
      tag: 'Ritucharya',
      sanskrit: r.sanskrit,
      lessonId: 'E15',
    });
  }

  // 5. 24-Hour Dosha Clock
  for (const w of DOSHA_CLOCK_WINDOWS) {
    cards.push({
      id: `clk-${w.id}`,
      deck: 'seasons',
      front: `Which dosha dominates ${w.label}?`,
      back: `${w.headline}. Best for: ${w.bestFor.slice(0, 2).join(', ')}.`,
      tag: 'Dosha Clock',
      lessonId: 'E14',
    });
  }

  // 6. Shad Rasa (6 Tastes)
  for (const t of SHAD_RASA_MATRIX) {
    cards.push({
      id: `sr-${t.taste.toLowerCase()}`,
      deck: 'ayurveda',
      front: `${t.taste} (${t.sanskrit}) taste — effect on V / P / K?`,
      back: `Vata ${t.vata} · Pitta ${t.pitta} · Kapha ${t.kapha}. Elements: ${t.elements}. Examples: ${t.examples}.`,
      tag: 'Shad Rasa',
      hint: '↓ pacifies · ↑ increases',
    });
  }

  return cards;
}

/**
 * RFC-4180 aware parser for two-column CSV or TSV exports downloaded from
 * Google NotebookLM (Studio -> Flashcard set -> More menu -> Download set).
 */
export function parseNotebookLmCsv(rawText: string): {
  cards: StudyCard[];
  skipped: number;
} {
  const text = rawText.replace(/^\uFEFF/, '').trim();
  if (!text) return { cards: [], skipped: 0 };

  // Detect tab-delimited vs comma-delimited from first non-empty line
  const firstLine = text.split(/\r?\n/)[0] ?? '';
  const delimiter = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);

  const HEADER_LEFT = /^(front|question|term|prompt|q)$/i;
  const HEADER_RIGHT = /^(back|answer|definition|response|a)$/i;
  const seen = new Set<string>();
  const cards: StudyCard[] = [];
  let skipped = 0;

  rows.forEach((cols, idx) => {
    const front = (cols[0] ?? '').trim();
    const back = cols.slice(1).join(delimiter === '\t' ? ' ' : ', ').trim();
    if (idx === 0 && HEADER_LEFT.test(front) && HEADER_RIGHT.test(back)) {
      return;
    }
    if (!front && !back) {
      return;
    }
    if (!front || !back) {
      skipped++;
      return;
    }
    const key = `${front.toLowerCase()}||${back.toLowerCase()}`;
    if (seen.has(key)) {
      skipped++;
      return;
    }
    seen.add(key);
    cards.push({
      id: `nlm-${Date.now()}-${idx}`,
      deck: 'notebooklm',
      front,
      back,
      tag: 'NotebookLM',
    });
  });

  return { cards, skipped };
}

export type SourcePackScope = 'all' | 'ayurveda' | 'sensors';

export function buildNotebookLmSourcePack(scope: SourcePackScope = 'all'): {
  filename: string;
  markdown: string;
  itemCount: number;
} {
  const lines: string[] = [
    '# AROVIA.AI Study Source Pack (for Google NotebookLM)',
    '',
    '> Wellness education only (Draft · Pending practitioner review). Never diagnoses medical conditions or fever.',
    '',
  ];
  let itemCount = 0;

  const selectedLessons = LESSONS.filter((l) => {
    if (scope === 'ayurveda') return l.category !== 'Your Data';
    if (scope === 'sensors') return l.category === 'Your Data' || l.id === 'E04' || l.id === 'E05';
    return true;
  });

  lines.push('## Lessons', '');
  for (const l of selectedLessons) {
    itemCount++;
    lines.push(`### ${l.code}: ${l.title} (${l.category})`);
    lines.push(l.summary, '');
    for (const p of l.bodyParagraphs) lines.push(p, '');
    lines.push('Key takeaways:');
    for (const k of l.keyTakeaways) lines.push(`- ${k}`);
    lines.push('', `Quick check: ${l.quiz.question}`, `Answer: ${l.quiz.options[l.quiz.correctIndex]} — ${l.quiz.explanation}`, '');
  }

  if (scope !== 'sensors') {
    lines.push('## Classical Ayurveda Reference', '', '### 4 States of Agni');
    for (const p of Object.values(AGNI_PROFILES)) {
      itemCount++;
      lines.push(`- **${p.title}**: ${p.summary} Signs: ${p.signs.join(', ')}.`);
    }
    lines.push('', '### 24-Hour Dosha Clock');
    for (const w of DOSHA_CLOCK_WINDOWS) {
      itemCount++;
      lines.push(`- **${w.label} — ${w.headline}**: ${w.description}`);
    }
    lines.push('', '### 6 Indian Seasons (Ritucharya)');
    for (const r of RITU_SEASONS) {
      itemCount++;
      lines.push(`- **${r.name} (${r.months})**: ${r.dominantShift}. Favor ${r.favorTastes}. ${r.summary}`);
    }
    lines.push('', '### 6 Tastes (Shad Rasa)');
    for (const t of SHAD_RASA_MATRIX) {
      itemCount++;
      lines.push(`- **${t.taste} (${t.sanskrit})**: Vata ${t.vata}, Pitta ${t.pitta}, Kapha ${t.kapha}. Examples: ${t.examples}.`);
    }
    lines.push('');
  }

  const selectedTerms = GLOSSARY_TERMS.filter((g) => {
    if (scope === 'ayurveda') return g.category !== 'Band & Signals';
    if (scope === 'sensors') return g.category === 'Band & Signals';
    return true;
  });

  lines.push('## Glossary', '');
  for (const g of selectedTerms) {
    itemCount++;
    lines.push(`- **${g.term}** (${g.pronunciation}): ${g.fullDef}`);
  }

  const suffix = scope === 'all' ? 'full' : scope;
  return {
    filename: `arovia-notebooklm-pack-${suffix}.md`,
    markdown: lines.join('\n'),
    itemCount,
  };
}

export const NOTEBOOKLM_PROMPTS = [
  {
    id: 'flashcards',
    title: 'Generate Flashcard Deck',
    label: 'CSV ready',
    prompt:
      'Create 15 clear, concise flashcards from this AROVIA.AI source pack covering Doshas, Agni, Ritucharya, and wrist sensor honesty (TMP119 vs SHT45, no fever claims). Keep each front under 12 words and each back under 28 words.',
  },
  {
    id: 'podcast',
    title: 'Audio Overview (Podcast)',
    label: 'Listen',
    prompt:
      'Make a calm, friendly 5-minute two-host audio explainer connecting Ayurveda’s Dosha Clock, Agni, and 6 seasons with how a wellness band separates skin temperature from ambient air.',
  },
  {
    id: 'quiz',
    title: 'Practice Quiz',
    label: 'Test yourself',
    prompt:
      'Generate a 10-question multiple-choice quiz with answer explanations testing key Ayurvedic terms (Prakriti, Vikriti, Agni, Ritucharya) and what a smart band can vs cannot measure.',
  },
  {
    id: 'mindmap',
    title: 'Concept Map Summary',
    label: 'Visual',
    prompt:
      'Build a structured study guide linking Vata, Pitta, and Kapha to daily rhythms, the 6 tastes (Shad Rasa), seasonal shifts, and Arovia’s sensor readings.',
  },
];

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = Math.abs(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildQuizBlitzRound(count = 5, seed = Date.now()): QuizBlitzItem[] {
  const pool: QuizBlitzItem[] = LESSONS.map((l) => ({
    id: `qb-ls-${l.id}`,
    prompt: l.quiz.question,
    options: l.quiz.options,
    correctIndex: l.quiz.correctIndex,
    explanation: l.quiz.explanation,
    tag: `${l.code} · ${l.category}`,
    lessonId: l.id,
  }));

  // Add a few glossary definition matching questions for extra variety
  const glossaryChoices = GLOSSARY_TERMS.slice(0, 12);
  glossaryChoices.forEach((g, idx) => {
    const distractors = deterministicShuffle(
      glossaryChoices.filter((o) => o.id !== g.id),
      seed + idx * 17
    ).slice(0, 3);
    const optionsRaw = deterministicShuffle([g, ...distractors], seed + idx * 31);
    pool.push({
      id: `qb-gl-${g.id}`,
      prompt: `Which term best matches: “${g.shortDef}”?`,
      options: optionsRaw.map((o) => o.term),
      correctIndex: optionsRaw.findIndex((o) => o.id === g.id),
      explanation: `${g.term} (${g.pronunciation}): ${g.fullDef}`,
      tag: g.category,
      lessonId: g.relatedLessonId,
    });
  });

  return deterministicShuffle(pool, seed).slice(0, count);
}
