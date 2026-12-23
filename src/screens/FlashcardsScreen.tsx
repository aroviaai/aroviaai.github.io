import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Flame,
  Layers,
  NotebookPen,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Zap,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { generateFlashcardsViaBackend } from '../lib/apiClient';
import {
  buildBuiltInFlashcards,
  buildNotebookLmSourcePack,
  buildQuizBlitzRound,
  bumpStudyStreakAndXp,
  downloadTextFile,
  loadStudyStore,
  NOTEBOOKLM_PROMPTS,
  parseNotebookLmCsv,
  saveStudyStore,
  type BuiltInDeckId,
  type ImportedDeck,
  type QuizBlitzItem,
  type SourcePackScope,
  type StudyCard,
  type StudyStoreState,
} from '../lib/studyStudio';
import { ScreenHeader } from '../components/ui/Primitives';

type StudioTab = 'study' | 'quiz' | 'notebooklm';

const BUILT_IN_DECKS: Array<{ id: BuiltInDeckId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'due', label: 'Due' },
  { id: 'ayurveda', label: 'Ayurveda' },
  { id: 'sensors', label: 'Sensors' },
  { id: 'seasons', label: 'Seasons & Clock' },
  { id: 'glossary', label: 'Glossary' },
];

export const FlashcardsScreen: React.FC<{ initialTab?: StudioTab }> = ({ initialTab = 'study' }) => {
  const { state, backendHealth, goBack, navigate, showToast } = useArovia();
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [store, setStore] = useState<StudyStoreState>(() => loadStudyStore());

  // Built-in cards
  const builtInCards = useMemo(() => buildBuiltInFlashcards(), []);

  // Study deck state
  const [deckId, setDeckId] = useState<string>('all');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionRated, setSessionRated] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);

  // Quiz Blitz state
  const [quizSeed, setQuizSeed] = useState(() => Date.now());
  const quizItems: QuizBlitzItem[] = useMemo(() => buildQuizBlitzRound(5, quizSeed), [quizSeed]);
  const [qIdx, setQIdx] = useState(0);
  const [qSelected, setQSelected] = useState<number | null>(null);
  const [qScore, setQScore] = useState(0);
  const [qCombo, setQCombo] = useState(0);
  const [qBestCombo, setQBestCombo] = useState(0);
  const [qDone, setQDone] = useState(false);

  // NotebookLM bridge state
  const [packScope, setPackScope] = useState<SourcePackScope>('all');
  const [pasteCsv, setPasteCsv] = useState('');
  const [deckName, setDeckName] = useState('');
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [aiTopic, setAiTopic] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveStudyStore(store);
  }, [store]);

  const deckCards: StudyCard[] = useMemo(() => {
    let base: StudyCard[] = [];
    const imported = store.importedDecks.find((d) => d.id === deckId);
    if (imported) {
      base = imported.cards;
    } else if (deckId === 'all') {
      base = [...builtInCards, ...store.importedDecks.flatMap((d) => d.cards)];
    } else if (deckId === 'due') {
      const everyone = [...builtInCards, ...store.importedDecks.flatMap((d) => d.cards)];
      base = everyone.filter((c) => store.cardBox[c.id] !== 2);
    } else {
      base = builtInCards.filter((c) => c.deck === deckId);
    }
    if (shuffleSeed === 0) return base;
    const copy = [...base];
    let s = shuffleSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [builtInCards, deckId, shuffleSeed, store.cardBox, store.importedDecks]);

  const currentCard = deckCards[Math.min(cardIndex, Math.max(0, deckCards.length - 1))];
  const masteredCount = Object.values(store.cardBox).filter((b) => b === 2).length;
  const totalCardCount = builtInCards.length + store.importedDecks.reduce((n, d) => n + d.cards.length, 0);

  // Space bar flips the card for desktop convenience
  useEffect(() => {
    if (tab !== 'study' || !currentCard || sessionDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setFlipped((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, currentCard, sessionDone]);

  const selectDeck = (id: string) => {
    setDeckId(id);
    setCardIndex(0);
    setFlipped(false);
    setSessionDone(false);
    setSessionRated(0);
    setSessionXp(0);
  };

  const handleRate = (box: 0 | 1 | 2) => {
    if (!currentCard) return;
    const xpGain = box === 2 ? 12 : box === 1 ? 6 : 3;
    setStore((prev) => {
      const next = bumpStudyStreakAndXp(prev, xpGain);
      return {
        ...next,
        cardBox: { ...next.cardBox, [currentCard.id]: box },
      };
    });
    setSessionRated((n) => n + 1);
    setSessionXp((n) => n + xpGain);
    setFlipped(false);
    if (cardIndex + 1 >= deckCards.length) {
      setSessionDone(true);
    } else {
      setCardIndex((i) => i + 1);
    }
  };

  const resetStudySession = () => {
    setCardIndex(0);
    setFlipped(false);
    setSessionDone(false);
    setSessionRated(0);
    setSessionXp(0);
  };

  const handleQuizChoice = (optIdx: number) => {
    if (qSelected !== null) return;
    setQSelected(optIdx);
    const correct = optIdx === quizItems[qIdx].correctIndex;
    if (correct) {
      setQScore((s) => s + 1);
      setQCombo((c) => {
        const next = c + 1;
        setQBestCombo((b) => Math.max(b, next));
        return next;
      });
    } else {
      setQCombo(0);
    }
  };

  const handleQuizNext = () => {
    if (qIdx + 1 >= quizItems.length) {
      const bonus = qScore * 15 + qBestCombo * 5;
      setStore((prev) => ({
        ...bumpStudyStreakAndXp(prev, bonus),
        quizzesCompleted: prev.quizzesCompleted + 1,
      }));
      setQDone(true);
    } else {
      setQIdx((i) => i + 1);
      setQSelected(null);
    }
  };

  const restartQuiz = () => {
    setQuizSeed(Date.now());
    setQIdx(0);
    setQSelected(null);
    setQScore(0);
    setQCombo(0);
    setQBestCombo(0);
    setQDone(false);
  };

  const parsedPreview = useMemo(() => parseNotebookLmCsv(pasteCsv), [pasteCsv]);

  const commitImportedDeck = (nameRaw: string, cards: StudyCard[], source: ImportedDeck['source']) => {
    if (cards.length === 0) {
      showToast('No valid Front,Back cards found');
      return;
    }
    const cleanName = nameRaw.trim() || `NotebookLM (${cards.length})`;
    const newDeck: ImportedDeck = {
      id: `deck-${Date.now()}`,
      name: cleanName,
      source,
      createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      cards: cards.map((c, i) => ({ ...c, id: `${Date.now()}-${i}`, deck: 'notebooklm', tag: cleanName.slice(0, 22) })),
    };
    setStore((prev) => ({
      ...bumpStudyStreakAndXp(prev, 20),
      importedDecks: [newDeck, ...prev.importedDecks],
    }));
    setPasteCsv('');
    setDeckName('');
    setDeckId(newDeck.id);
    setCardIndex(0);
    setFlipped(false);
    setSessionDone(false);
    setTab('study');
    showToast(`Imported ${cards.length} cards → ${cleanName}`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const parsed = parseNotebookLmCsv(content);
      const inferredName = deckName.trim() || file.name.replace(/\.(csv|tsv|txt)$/i, '');
      if (parsed.cards.length > 0) {
        commitImportedDeck(inferredName, parsed.cards, 'notebooklm-csv');
      } else {
        setPasteCsv(content);
        showToast('Could not parse file — check CSV format below');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopySource = async () => {
    const pack = buildNotebookLmSourcePack(packScope);
    try {
      await navigator.clipboard.writeText(pack.markdown);
      showToast(`Copied ${pack.itemCount} items for NotebookLM`);
    } catch {
      downloadTextFile(pack.filename, pack.markdown);
      showToast('Downloaded source pack (.md)');
    }
  };

  const handleDownloadSource = () => {
    const pack = buildNotebookLmSourcePack(packScope);
    downloadTextFile(pack.filename, pack.markdown);
    showToast(`Downloaded ${pack.filename}`);
  };

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPromptId(id);
      window.setTimeout(() => setCopiedPromptId(null), 1800);
      showToast('Prompt copied — paste in NotebookLM Studio');
    } catch {
      showToast('Copy unavailable in this browser');
    }
  };

  const handleGenerateViaBackend = async () => {
    const topic = aiTopic.trim() || 'Pitta balance & skin temperature';
    setAiBusy(true);
    try {
      const res = await generateFlashcardsViaBackend(topic);
      if (!res?.ok || !res.cards?.length) {
        showToast('Local backend unavailable — try NotebookLM CSV import');
        return;
      }
      const cards: StudyCard[] = res.cards.map((c, idx) => ({
        id: `ai-${Date.now()}-${idx}`,
        deck: 'notebooklm',
        front: c.front,
        back: c.back,
        tag: res.source === 'gemini' ? 'Gemini AI' : 'Starter AI',
      }));
      commitImportedDeck(topic.slice(0, 22), cards, 'backend-ai');
      setAiTopic('');
    } finally {
      setAiBusy(false);
    }
  };

  const deleteImportedDeck = (id: string) => {
    setStore((prev) => ({
      ...prev,
      importedDecks: prev.importedDecks.filter((d) => d.id !== id),
    }));
    if (deckId === id) selectDeck('all');
    showToast('Deck removed');
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-28 animate-fade-in">
      <ScreenHeader
        title="Study Studio"
        onBack={goBack}
        rightAction={
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <Zap size={12} />
            {store.xp} XP
          </span>
        }
      />

      {/* Segmented Tabs */}
      <div className="card-inset p-1 rounded-full grid grid-cols-3 gap-1">
        {(
          [
            { id: 'study', label: 'Flashcards', Icon: Layers },
            { id: 'quiz', label: 'Quiz Blitz', Icon: Trophy },
            { id: 'notebooklm', label: 'NotebookLM', Icon: NotebookPen },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="relative py-2 px-1.5 rounded-full text-[12px] font-semibold flex items-center justify-center gap-1 border-0 bg-transparent cursor-pointer"
              style={{ color: active ? '#FAF7F2' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="studyStudioTab"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <Icon size={13} className="relative z-10" />
              <span className="relative z-10 whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: 3D Flip Flashcards ── */}
      {tab === 'study' && (
        <div className="flex flex-col gap-3">
          {/* Deck Filter Chips (including imported NotebookLM decks) */}
          <div className="flex gap-1.5 overflow-x-auto scroll-clean pb-0.5">
            {BUILT_IN_DECKS.map((d) => {
              const active = deckId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => selectDeck(d.id)}
                  className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'pill-selected' : ''
                  }`}
                  style={{
                    background: active ? undefined : 'var(--surface)',
                    borderColor: active ? 'transparent' : 'var(--border)',
                    color: active ? undefined : 'var(--text-muted)',
                  }}
                >
                  {d.label}
                </button>
              );
            })}
            {store.importedDecks.map((d) => {
              const active = deckId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => selectDeck(d.id)}
                  className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'pill-selected' : ''
                  }`}
                  style={{
                    background: active ? undefined : 'var(--brand-amber-bg)',
                    borderColor: active ? 'transparent' : 'var(--border-accent)',
                    color: active ? undefined : 'var(--brand-sand)',
                  }}
                >
                  ★ {d.name} ({d.cards.length})
                </button>
              );
            })}
          </div>

          {/* Mini mastery bar + controls */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {deckCards.length === 0
                ? '0 cards'
                : sessionDone
                ? 'Deck complete!'
                : `Card ${cardIndex + 1} of ${deckCards.length}`}{' '}
              · {masteredCount}/{totalCardCount} mastered
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Shuffle deck"
                onClick={() => {
                  setShuffleSeed(Date.now());
                  resetStudySession();
                  showToast('Deck shuffled');
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer"
                style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <Shuffle size={13} />
              </button>
              <button
                type="button"
                aria-label="Restart deck"
                onClick={resetStudySession}
                className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer"
                style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <RotateCcw size={13} />
              </button>
            </div>
          </div>

          {/* Progress strip */}
          {deckCards.length > 0 && (
            <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${sessionDone ? 100 : (cardIndex / Math.max(1, deckCards.length)) * 100}%`,
                  background: 'var(--brand-sage)',
                }}
              />
            </div>
          )}

          {/* Empty deck state (e.g., all mastered in Due) */}
          {deckCards.length === 0 ? (
            <div className="card-accent p-6 flex flex-col items-center text-center gap-2.5">
              <span
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
              >
                <Check size={24} strokeWidth={2.5} />
              </span>
              <div className="text-[17px] font-bold">All caught up!</div>
              <p className="text-muted-arovia m-0">Every card in this view is mastered. Shuffle another deck or import one from NotebookLM.</p>
              <button type="button" className="btn-primary-sage mt-1" onClick={() => selectDeck('all')}>
                Browse all {totalCardCount} cards
              </button>
            </div>
          ) : sessionDone ? (
            <div className="card-accent p-6 flex flex-col items-center text-center gap-3">
              <span
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                <Trophy size={26} />
              </span>
              <div className="text-[20px] font-bold">Round complete!</div>
              <div className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
                You reviewed <strong>{sessionRated}</strong> cards and earned <strong>+{sessionXp} XP</strong>.
              </div>
              <div className="flex gap-2 w-full pt-1">
                <button type="button" className="btn-outline-sage flex-1" onClick={resetStudySession}>
                  Review again
                </button>
                <button type="button" className="btn-primary-sage flex-1" onClick={() => setTab('quiz')}>
                  Try Quiz Blitz
                </button>
              </div>
            </div>
          ) : currentCard ? (
            <>
              {/* 3D Flip Card */}
              <div className="flashcard-scene w-full">
                <button
                  type="button"
                  onClick={() => setFlipped((v) => !v)}
                  aria-label={flipped ? 'Show question' : 'Reveal answer'}
                  className={`flashcard-inner border-0 bg-transparent p-0 text-left cursor-pointer w-full block ${
                    flipped ? 'is-flipped' : ''
                  }`}
                >
                  {/* FRONT */}
                  <div
                    className="flashcard-face card-surface p-5 flex flex-col justify-between"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                        style={{
                          background: currentCard.deck === 'notebooklm' ? 'var(--brand-amber-bg)' : 'var(--brand-green-bg)',
                          color: currentCard.deck === 'notebooklm' ? 'var(--brand-sand)' : 'var(--brand-sage)',
                        }}
                      >
                        {currentCard.tag}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Tap to flip
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center gap-2 py-4">
                      {currentCard.sanskrit && state.hintDevanagari && (
                        <span className="devanagari text-[16px]" style={{ color: 'var(--brand-sand)' }}>
                          {currentCard.sanskrit}
                        </span>
                      )}
                      <div className="text-[19px] font-bold leading-snug tracking-[-0.015em]" style={{ color: 'var(--text-primary)' }}>
                        {currentCard.front}
                      </div>
                      {currentCard.hint && (
                        <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                          {currentCard.hint}
                        </div>
                      )}
                    </div>

                    <div className="text-[11px] text-center" style={{ color: 'var(--text-disabled)' }}>
                      Space or tap to reveal answer
                    </div>
                  </div>

                  {/* BACK */}
                  <div
                    className="flashcard-face flashcard-back card-accent p-5 flex flex-col justify-between"
                    style={{ borderColor: 'var(--border-accent)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="label-caps" style={{ color: 'var(--brand-sage)', fontSize: 10 }}>
                        Answer
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Tap to flip back
                      </span>
                    </div>

                    <div className="text-[15px] leading-relaxed font-medium py-3" style={{ color: 'var(--text-primary)' }}>
                      {currentCard.back}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        How well did you recall it?
                      </span>
                      {currentCard.lessonId && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate({ name: 'lesson', lessonId: currentCard.lessonId! });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.stopPropagation();
                              navigate({ name: 'lesson', lessonId: currentCard.lessonId! });
                            }
                          }}
                          className="text-[11.5px] font-semibold underline underline-offset-2"
                          style={{ color: 'var(--brand-sage)' }}
                        >
                          Lesson {currentCard.lessonId}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </div>

              {/* Spaced-repetition action buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRate(0)}
                  className="card-surface py-3 px-2 rounded-[14px] text-center cursor-pointer flex flex-col items-center gap-0.5 border"
                  style={{ borderColor: 'var(--border)', color: 'var(--brand-terracotta)' }}
                >
                  <span className="text-[13px] font-bold">Again</span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>+3 XP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(1)}
                  className="card-surface py-3 px-2 rounded-[14px] text-center cursor-pointer flex flex-col items-center gap-0.5 border"
                  style={{ borderColor: 'var(--border)', color: 'var(--brand-sand)' }}
                >
                  <span className="text-[13px] font-bold">Good</span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>+6 XP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(2)}
                  className="card-surface py-3 px-2 rounded-[14px] text-center cursor-pointer flex flex-col items-center gap-0.5 border"
                  style={{ borderColor: 'var(--border-accent)', background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
                >
                  <span className="text-[13px] font-bold">Got it!</span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-secondary)' }}>+12 XP</span>
                </button>
              </div>
            </>
          ) : null}

          {/* Quick NotebookLM CTA */}
          <button
            type="button"
            onClick={() => setTab('notebooklm')}
            className="card-surface px-4 py-3 flex items-center justify-between gap-2.5 border-0 cursor-pointer text-left w-full"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                <NotebookPen size={15} />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-semibold truncate">Want custom cards?</div>
                <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  Export to Google NotebookLM &amp; import its CSV deck
                </div>
              </div>
            </div>
            <ArrowRight size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
          </button>
        </div>
      )}

      {/* ── TAB 2: Quiz Blitz (5-question rapid trivia game) ── */}
      {tab === 'quiz' && (
        <div className="flex flex-col gap-3">
          {qDone ? (
            <div className="card-accent p-6 flex flex-col items-center text-center gap-3">
              <span
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                <Trophy size={28} />
              </span>
              <div className="text-[22px] font-bold tabular-nums">
                {qScore} / {quizItems.length} correct!
              </div>
              <div className="flex items-center gap-3 text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Flame size={13} color="#C87D44" fill="#C87D44" /> Best streak: {qBestCombo}×
                </span>
                <span>·</span>
                <span className="font-semibold" style={{ color: 'var(--brand-sage)' }}>
                  +{qScore * 15 + qBestCombo * 5} XP
                </span>
              </div>
              <div className="flex gap-2 w-full pt-2">
                <button type="button" className="btn-outline-sage flex-1" onClick={() => setTab('study')}>
                  Flip cards
                </button>
                <button type="button" className="btn-primary-sage flex-1" onClick={restartQuiz}>
                  Play again
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const item = quizItems[qIdx];
              const isAnswered = qSelected !== null;
              const isRight = qSelected === item.correctIndex;
              return (
                <>
                  <div className="flex items-center justify-between px-0.5">
                    <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                      Question {qIdx + 1} / {quizItems.length}
                    </span>
                    <div className="flex items-center gap-2 text-[12px] font-bold tabular-nums">
                      {qCombo > 1 && (
                        <span
                          className="px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                          style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
                        >
                          <Flame size={11} fill="#C87D44" color="#C87D44" /> {qCombo}×
                        </span>
                      )}
                      <span style={{ color: 'var(--text-primary)' }}>Score: {qScore}</span>
                    </div>
                  </div>

                  <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${((qIdx + (isAnswered ? 1 : 0)) / quizItems.length) * 100}%`, background: 'var(--brand-sage)' }}
                    />
                  </div>

                  <div className="card-surface p-4 flex flex-col gap-3">
                    <span
                      className="self-start px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                      style={{ background: 'var(--surface-inset)', color: 'var(--text-muted)' }}
                    >
                      {item.tag}
                    </span>
                    <div className="text-[16px] font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                      {item.prompt}
                    </div>
                    <div className="flex flex-col gap-2">
                      {item.options.map((opt, idx) => {
                        const chosen = qSelected === idx;
                        const correctMark = isAnswered && idx === item.correctIndex;
                        const wrongMark = isAnswered && chosen && !isRight;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => handleQuizChoice(idx)}
                            className="p-3.5 rounded-[14px] text-left text-[13.5px] leading-snug border cursor-pointer transition disabled:cursor-default"
                            style={{
                              background: correctMark
                                ? 'var(--brand-green-bg)'
                                : wrongMark
                                ? 'var(--brand-pitta-bg)'
                                : 'var(--surface-inset)',
                              borderColor: correctMark
                                ? 'var(--brand-sage)'
                                : wrongMark
                                ? 'var(--brand-terracotta)'
                                : 'var(--border)',
                              borderWidth: correctMark || wrongMark ? 1.5 : 1,
                              fontWeight: correctMark || wrongMark ? 600 : 400,
                              color: 'var(--text-primary)',
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div className="card-inset p-3 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: isRight ? 'var(--brand-sage)' : 'var(--brand-sand)' }}>
                          {isRight ? 'Correct! ' : 'Not quite — '}
                        </strong>
                        {item.explanation}
                      </div>
                    )}

                    {isAnswered && (
                      <button type="button" onClick={handleQuizNext} className="btn-primary-sage w-full">
                        {qIdx + 1 >= quizItems.length ? 'See results' : 'Next question'}
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}

      {/* ── TAB 3: Google NotebookLM Bridge ── */}
      {tab === 'notebooklm' && (
        <div className="flex flex-col gap-3">
          {/* Honest bridge overview */}
          <div
            className="rounded-[18px] p-4 flex flex-col gap-2"
            style={{
              background: 'linear-gradient(108deg, #8F734B 0%, #416E5E 55%, #1F4B43 100%)',
              color: '#FAF7F2',
              boxShadow: '0 6px 18px rgba(31, 75, 67, 0.16)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.09em] opacity-90 flex items-center gap-1.5">
                <NotebookPen size={13} /> Google NotebookLM Bridge
              </span>
              <a
                href="https://notebooklm.google.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold no-underline"
                style={{ background: 'rgba(255,255,255,0.18)', color: '#FAF7F2' }}
              >
                Open <ExternalLink size={11} />
              </a>
            </div>
            <div className="text-[16px] font-bold leading-snug">
              Generate flashcards, podcasts &amp; quizzes in NotebookLM — then study right here.
            </div>
            <div className="text-[12px] opacity-90 leading-snug">
              Works without API keys or cloud login: export Arovia’s study pack into NotebookLM, generate a flashcard set in Studio, download its CSV, and import below.
            </div>
          </div>

          {/* Step 1: Export Study Pack */}
          <div className="card-surface p-4 flex flex-col gap-3">
            <div className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              1 · Export source pack to NotebookLM
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'all', label: 'Full Pack' },
                  { id: 'ayurveda', label: 'Ayurveda' },
                  { id: 'sensors', label: 'Band Data' },
                ] as const
              ).map((s) => {
                const active = packScope === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setPackScope(s.id)}
                    className={`py-2 px-2 rounded-xl text-[12px] font-semibold border cursor-pointer ${
                      active ? 'pill-selected' : ''
                    }`}
                    style={{
                      background: active ? undefined : 'var(--surface-inset)',
                      borderColor: active ? 'transparent' : 'var(--border)',
                      color: active ? undefined : 'var(--text-secondary)',
                    }}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleDownloadSource} className="btn-primary-sage text-[12.5px] min-h-[42px] px-3">
                <Download size={15} />
                Download .md
              </button>
              <button type="button" onClick={handleCopySource} className="btn-outline-sage text-[12.5px] min-h-[42px] px-3">
                <Copy size={15} />
                Copy text
              </button>
            </div>
          </div>

          {/* Studio Prompts */}
          <div className="card-surface p-4 flex flex-col gap-2.5">
            <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
              Ready-to-paste NotebookLM prompts
            </div>
            <div className="flex flex-col gap-2">
              {NOTEBOOKLM_PROMPTS.map((p) => (
                <div key={p.id} className="card-inset p-3 flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {p.title}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full" style={{ background: 'var(--surface-solid)', color: 'var(--brand-sage)' }}>
                        {p.label}
                      </span>
                    </div>
                    <div className="text-[11.5px] mt-1 leading-snug line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                      {p.prompt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(p.id, p.prompt)}
                    className="btn-outline-sage min-h-[32px] px-2.5 py-1 text-[11px] shrink-0"
                  >
                    {copiedPromptId === p.id ? <Check size={12} /> : <Copy size={12} />}
                    {copiedPromptId === p.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Import CSV/TSV Flashcards from NotebookLM */}
          <div className="card-surface p-4 flex flex-col gap-3">
            <div className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              2 · Import NotebookLM flashcard CSV
            </div>
            <div className="text-[12px] leading-snug" style={{ color: 'var(--text-muted)' }}>
              In NotebookLM: open <strong>Studio → Flashcard set → ⋮ → Download set</strong>. Upload that CSV or paste <code>Front, Back</code> lines below.
            </div>

            <input
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
              placeholder="Deck name (optional, e.g. Agni Review)"
              className="card-inset px-3 py-2.5 text-[13px] border outline-none rounded-xl"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-outline-sage w-full min-h-[44px]"
            >
              <Upload size={15} />
              Upload NotebookLM .csv / .tsv file
            </button>

            <textarea
              rows={3}
              value={pasteCsv}
              onChange={(e) => setPasteCsv(e.target.value)}
              placeholder={'Or paste CSV lines:\n"What is Prakriti?","Your baseline dosha constitution"\n"TMP119 measures?","Wrist skin temperature, never fever"'}
              className="card-inset px-3 py-2.5 text-[12px] border outline-none rounded-xl resize-none font-mono"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />

            <button
              type="button"
              disabled={parsedPreview.cards.length === 0}
              onClick={() => commitImportedDeck(deckName || 'NotebookLM Deck', parsedPreview.cards, 'notebooklm-paste')}
              className="btn-primary-sage w-full min-h-[44px]"
            >
              <BookOpen size={15} />
              {parsedPreview.cards.length > 0
                ? `Import & study ${parsedPreview.cards.length} card${parsedPreview.cards.length === 1 ? '' : 's'}`
                : 'Paste or upload CSV to import'}
            </button>
          </div>

          {/* Optional Local Backend AI Generator */}
          {backendHealth.online && (
            <div className="card-accent p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
                  <Sparkles size={13} /> Quick Generate (Local Backend)
                </span>
                <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {backendHealth.llmProxyEnabled ? 'Gemini ready' : 'Starter deck'}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Topic (e.g. Summer Pitta care)"
                  className="card-inset flex-1 px-3 py-2 text-[13px] border outline-none rounded-xl"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={handleGenerateViaBackend}
                  className="btn-primary-sage min-h-[40px] px-3.5 text-[12.5px] shrink-0"
                >
                  {aiBusy ? '…' : 'Create'}
                </button>
              </div>
            </div>
          )}

          {/* Imported Decks List */}
          {store.importedDecks.length > 0 && (
            <div className="card-surface p-4 flex flex-col gap-2">
              <span className="label-caps" style={{ color: 'var(--text-primary)' }}>
                Your imported decks ({store.importedDecks.length})
              </span>
              {store.importedDecks.map((d) => (
                <div key={d.id} className="card-inset p-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      selectDeck(d.id);
                      setTab('study');
                    }}
                    className="flex-1 text-left bg-transparent border-0 cursor-pointer min-w-0 p-0"
                  >
                    <div className="text-[13.5px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {d.name}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {d.cards.length} cards · Added {d.createdAt}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete deck ${d.name}`}
                    onClick={() => deleteImportedDeck(d.id)}
                    className="w-8 h-8 rounded-full flex items-center justify-center border-0 cursor-pointer shrink-0"
                    style={{ background: 'var(--surface-solid)', color: 'var(--text-muted)' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
