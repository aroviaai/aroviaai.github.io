import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Grid2x2,
  Layers,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  buildBuiltInFlashcards,
  buildMatchBoard,
  buildQuizBlitzRound,
  bumpStudyStreakAndXp,
  loadStudyStore,
  saveStudyStore,
  TOPIC_DECKS,
  type DeckFilterId,
  type MatchTile,
  type QuizBlitzItem,
  type StudyCard,
  type StudyStoreState,
} from '../lib/studyStudio';
import { ScreenHeader } from '../components/ui/Primitives';

type ArcadeTab = 'study' | 'match' | 'quiz';

export const FlashcardsScreen: React.FC<{ initialTab?: ArcadeTab; initialDeck?: string }> = ({
  initialTab = 'study',
  initialDeck = 'all',
}) => {
  const { state, goBack, navigate, showToast } = useArovia();
  const [tab, setTab] = useState<ArcadeTab>(initialTab);
  const [store, setStore] = useState<StudyStoreState>(() => loadStudyStore());

  const allCards = useMemo(() => buildBuiltInFlashcards(), []);
  const [deckId, setDeckId] = useState<DeckFilterId>(initialDeck as DeckFilterId);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionRated, setSessionRated] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);

  // Match Game state
  const [matchSeed, setMatchSeed] = useState(() => Date.now());
  const matchTiles: MatchTile[] = useMemo(() => buildMatchBoard(deckId, 4, matchSeed), [deckId, matchSeed]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Set<string>>(() => new Set());
  const [wrongPair, setWrongPair] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [matchDone, setMatchDone] = useState(false);

  // Quiz Blitz state
  const [quizSeed, setQuizSeed] = useState(() => Date.now());
  const quizItems: QuizBlitzItem[] = useMemo(() => buildQuizBlitzRound(5, quizSeed, deckId), [quizSeed, deckId]);
  const [qIdx, setQIdx] = useState(0);
  const [qSelected, setQSelected] = useState<number | null>(null);
  const [qScore, setQScore] = useState(0);
  const [qCombo, setQCombo] = useState(0);
  const [qBestCombo, setQBestCombo] = useState(0);
  const [qDone, setQDone] = useState(false);

  useEffect(() => {
    saveStudyStore(store);
  }, [store]);

  // Match timer
  useEffect(() => {
    if (tab !== 'match' || matchDone) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [tab, matchDone]);

  const deckCards: StudyCard[] = useMemo(() => {
    const base =
      deckId === 'all'
        ? allCards
        : deckId === 'due'
        ? allCards.filter((c) => store.cardBox[c.id] !== 2)
        : allCards.filter((c) => c.deck === deckId);
    if (shuffleSeed === 0) return base;
    const copy = [...base];
    let s = shuffleSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [allCards, deckId, shuffleSeed, store.cardBox]);

  const currentCard = deckCards[Math.min(cardIndex, Math.max(0, deckCards.length - 1))];
  const masteredCount = allCards.filter((c) => store.cardBox[c.id] === 2).length;
  const activeDeckMeta = TOPIC_DECKS.find((d) => d.id === deckId);

  const selectDeck = (id: DeckFilterId) => {
    setDeckId(id);
    setCardIndex(0);
    setFlipped(false);
    setSessionDone(false);
    setSessionRated(0);
    setSessionXp(0);
    setMatchSeed(Date.now());
    setSelectedUid(null);
    setMatchedPairs(new Set());
    setWrongPair([]);
    setMoves(0);
    setElapsedSec(0);
    setMatchDone(false);
    setQuizSeed(Date.now());
    setQIdx(0);
    setQSelected(null);
    setQScore(0);
    setQCombo(0);
    setQBestCombo(0);
    setQDone(false);
  };

  const handleRate = (box: 0 | 1 | 2) => {
    if (!currentCard) return;
    const xpGain = box === 2 ? 12 : box === 1 ? 6 : 3;
    setStore((prev) => {
      const next = bumpStudyStreakAndXp(prev, xpGain);
      return { ...next, cardBox: { ...next.cardBox, [currentCard.id]: box } };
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

  // Keyboard shortcuts for fast desktop flow: Space flips, 1/2/3 rates
  useEffect(() => {
    if (tab !== 'study' || !currentCard || sessionDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && e.key === '1') {
        handleRate(0);
      } else if (flipped && e.key === '2') {
        handleRate(1);
      } else if (flipped && e.key === '3') {
        handleRate(2);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const resetStudySession = () => {
    setCardIndex(0);
    setFlipped(false);
    setSessionDone(false);
    setSessionRated(0);
    setSessionXp(0);
  };

  const newMatchBoard = () => {
    setMatchSeed(Date.now());
    setSelectedUid(null);
    setMatchedPairs(new Set());
    setWrongPair([]);
    setMoves(0);
    setElapsedSec(0);
    setMatchDone(false);
  };

  const handleTileTap = (tile: MatchTile) => {
    if (matchedPairs.has(tile.pairId) || wrongPair.length > 0) return;
    if (selectedUid === tile.uid) {
      setSelectedUid(null);
      return;
    }
    if (!selectedUid) {
      setSelectedUid(tile.uid);
      return;
    }
    const first = matchTiles.find((t) => t.uid === selectedUid);
    if (!first || first.kind === tile.kind) {
      setSelectedUid(tile.uid);
      return;
    }
    setMoves((m) => m + 1);
    if (first.pairId === tile.pairId) {
      const nextMatched = new Set(matchedPairs);
      nextMatched.add(tile.pairId);
      setMatchedPairs(nextMatched);
      setSelectedUid(null);
      if (nextMatched.size === 4) {
        setMatchDone(true);
        const speedBonus = elapsedSec <= 18 ? 20 : elapsedSec <= 30 ? 10 : 0;
        const gained = 40 + speedBonus;
        setStore((prev) => ({
          ...bumpStudyStreakAndXp(prev, gained),
          bestMatchSec: prev.bestMatchSec === null ? elapsedSec : Math.min(prev.bestMatchSec, elapsedSec),
        }));
        showToast(`Cleared in ${elapsedSec}s! +${gained} XP`);
      }
    } else {
      setWrongPair([first.uid, tile.uid]);
      window.setTimeout(() => {
        setWrongPair([]);
        setSelectedUid(null);
      }, 420);
    }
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

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-28 animate-fade-in">
      <ScreenHeader
        title={activeDeckMeta ? activeDeckMeta.title : 'Study Arcade'}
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

      {/* Crisp Segmented Tabs: Cards | Match | Quiz */}
      <div className="card-inset p-1 rounded-full grid grid-cols-3 gap-1">
        {(
          [
            { id: 'study', label: 'Cards', Icon: Layers },
            { id: 'match', label: 'Match', Icon: Grid2x2 },
            { id: 'quiz', label: 'Quiz', Icon: Trophy },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="relative py-2 px-1.5 rounded-full text-[12.5px] font-semibold flex items-center justify-center gap-1.5 border-0 bg-transparent cursor-pointer"
              style={{ color: active ? '#FAF7F2' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="studyArcadeTab"
                  transition={{ type: 'spring', stiffness: 680, damping: 44 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <Icon size={13} className="relative z-10" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Topic Deck Chips */}
      <div className="flex gap-1.5 overflow-x-auto scroll-clean pb-0.5">
        {(
          [
            { id: 'all' as DeckFilterId, label: 'All' },
            { id: 'due' as DeckFilterId, label: 'Due' },
            ...TOPIC_DECKS.map((d) => ({ id: d.id as DeckFilterId, label: d.title })),
          ]
        ).map((d) => {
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
      </div>

      {/* ── TAB 1: Interactive 3D Flip Flashcards ── */}
      {tab === 'study' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {deckCards.length === 0
                ? '0 left'
                : sessionDone
                ? 'Deck complete!'
                : `${cardIndex + 1} / ${deckCards.length}`}{' '}
              · {masteredCount}/{allCards.length} mastered
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous card"
                disabled={cardIndex === 0}
                onClick={() => {
                  setFlipped(false);
                  setSessionDone(false);
                  setCardIndex((i) => Math.max(0, i - 1));
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer disabled:opacity-35"
                style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                aria-label="Shuffle deck"
                onClick={() => {
                  setShuffleSeed(Date.now());
                  resetStudySession();
                  showToast('Shuffled!');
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

          {deckCards.length > 0 && (
            <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${sessionDone ? 100 : (cardIndex / Math.max(1, deckCards.length)) * 100}%`,
                  background: activeDeckMeta?.color ?? 'var(--brand-sage)',
                }}
              />
            </div>
          )}

          {deckCards.length === 0 ? (
            <div className="card-accent p-6 flex flex-col items-center text-center gap-2.5">
              <span
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
              >
                <Check size={24} strokeWidth={2.5} />
              </span>
              <div className="text-[18px] font-bold">All mastered!</div>
              <p className="text-muted-arovia m-0">Zero cards left due. Jump into Match Game or Quiz Blitz!</p>
              <div className="flex gap-2 w-full pt-1">
                <button type="button" className="btn-outline-sage flex-1" onClick={() => setTab('match')}>
                  Play Match
                </button>
                <button type="button" className="btn-primary-sage flex-1" onClick={() => selectDeck('all')}>
                  All cards
                </button>
              </div>
            </div>
          ) : sessionDone ? (
            <div className="card-accent p-6 flex flex-col items-center text-center gap-3">
              <span
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                <Trophy size={28} />
              </span>
              <div className="text-[21px] font-bold">Nice work!</div>
              <div className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
                <strong>{sessionRated}</strong> flipped · <strong>+{sessionXp} XP</strong> earned
              </div>
              <div className="grid grid-cols-2 gap-2 w-full pt-1">
                <button type="button" className="btn-outline-sage" onClick={() => setTab('match')}>
                  Play Match
                </button>
                <button type="button" className="btn-primary-sage" onClick={() => setTab('quiz')}>
                  Quiz this deck
                </button>
              </div>
              <button
                type="button"
                onClick={resetStudySession}
                className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer pt-1"
                style={{ color: 'var(--text-muted)' }}
              >
                ↺ Review cards again
              </button>
            </div>
          ) : currentCard ? (
            <>
              <div className="flashcard-scene w-full">
                <button
                  type="button"
                  onClick={() => setFlipped((v) => !v)}
                  aria-label={flipped ? 'Show question' : 'Flip for answer'}
                  className={`flashcard-inner border-0 bg-transparent p-0 text-left cursor-pointer w-full block ${
                    flipped ? 'is-flipped' : ''
                  }`}
                >
                  {/* FRONT — bold, minimal, punchy */}
                  <div
                    className="flashcard-face card-surface p-5 flex flex-col justify-between overflow-hidden"
                    style={{
                      borderColor: 'var(--border)',
                      borderTop: `3.5px solid ${TOPIC_DECKS.find((d) => d.id === currentCard.deck)?.color ?? 'var(--brand-sage)'}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                        style={{
                          background: TOPIC_DECKS.find((d) => d.id === currentCard.deck)?.tintBg ?? 'var(--brand-green-bg)',
                          color: TOPIC_DECKS.find((d) => d.id === currentCard.deck)?.color ?? 'var(--brand-sage)',
                        }}
                      >
                        {currentCard.tag}
                      </span>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Tap to flip
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center gap-2.5 py-5">
                      {currentCard.sanskrit && state.hintDevanagari && (
                        <span className="devanagari text-[18px]" style={{ color: 'var(--brand-sand)' }}>
                          {currentCard.sanskrit}
                        </span>
                      )}
                      <div className="text-[21px] font-bold leading-snug tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
                        {currentCard.front}
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'var(--text-disabled)' }}>
                      <Sparkles size={12} />
                      <span>Tap card or press Space</span>
                    </div>
                  </div>

                  {/* BACK — crisp 1-line answer + quick example pill */}
                  <div
                    className="flashcard-face flashcard-back card-accent p-5 flex flex-col justify-between overflow-hidden"
                    style={{
                      borderColor: 'var(--border-accent)',
                      borderTop: `3.5px solid var(--brand-sage)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="label-caps" style={{ color: 'var(--brand-sage)', fontSize: 10.5 }}>
                        Got it?
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {currentCard.matchTerm}
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center gap-3 py-3">
                      <div className="text-[17px] leading-snug font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {currentCard.back}
                      </div>
                      {currentCard.example && (
                        <span
                          className="text-[12px] font-medium px-3 py-1 rounded-full"
                          style={{ background: 'var(--surface-inset)', color: 'var(--text-secondary)' }}
                        >
                          {currentCard.example}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span>Rate below to advance</span>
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
                          className="font-semibold underline underline-offset-2"
                          style={{ color: 'var(--brand-sage)' }}
                        >
                          {currentCard.lessonId} cards →
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </div>

              {/* Rate buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRate(0)}
                  className="card-surface py-3 px-2 rounded-[14px] text-center cursor-pointer flex flex-col items-center gap-0.5 border transition active:scale-95"
                  style={{ borderColor: 'var(--border)', color: 'var(--brand-terracotta)' }}
                >
                  <span className="text-[13.5px] font-bold">Again</span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>+3 XP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(1)}
                  className="card-surface py-3 px-2 rounded-[14px] text-center cursor-pointer flex flex-col items-center gap-0.5 border transition active:scale-95"
                  style={{ borderColor: 'var(--border)', color: 'var(--brand-sand)' }}
                >
                  <span className="text-[13.5px] font-bold">Good</span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>+6 XP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(2)}
                  className="card-surface py-3 px-2 rounded-[14px] text-center cursor-pointer flex flex-col items-center gap-0.5 border transition active:scale-95"
                  style={{ borderColor: 'var(--border-accent)', background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
                >
                  <span className="text-[13.5px] font-bold">Got it!</span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-secondary)' }}>+12 XP</span>
                </button>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ── TAB 2: Match Game (pair term ↔ meaning!) ── */}
      {tab === 'match' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2 text-[12px] font-bold tabular-nums">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                <Timer size={12} /> {elapsedSec}s
              </span>
              <span style={{ color: 'var(--text-muted)' }}>{matchedPairs.size}/4 pairs</span>
            </div>
            <div className="flex items-center gap-2 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
              {store.bestMatchSec !== null && <span className="tabular-nums">Best: {store.bestMatchSec}s</span>}
              <button
                type="button"
                aria-label="New match board"
                onClick={newMatchBoard}
                className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer"
                style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <RotateCcw size={13} />
              </button>
            </div>
          </div>

          {matchDone ? (
            <div className="card-accent p-6 flex flex-col items-center text-center gap-3">
              <span
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
              >
                <Trophy size={28} />
              </span>
              <div className="text-[22px] font-bold tabular-nums">Cleared in {elapsedSec}s!</div>
              <div className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                {moves} moves · {elapsedSec <= 18 ? 'Lightning fast! +60 XP' : elapsedSec <= 30 ? 'Great speed! +50 XP' : '+40 XP'}
              </div>
              <div className="grid grid-cols-2 gap-2 w-full pt-1">
                <button type="button" className="btn-outline-sage" onClick={() => setTab('quiz')}>
                  Quiz Blitz
                </button>
                <button type="button" className="btn-primary-sage" onClick={newMatchBoard}>
                  New board
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-[12px] text-center" style={{ color: 'var(--text-muted)' }}>
                Tap a <strong>term</strong>, then its matching <strong>meaning</strong>.
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {matchTiles.map((tile) => {
                  const isMatched = matchedPairs.has(tile.pairId);
                  const isSelected = selectedUid === tile.uid;
                  const isWrong = wrongPair.includes(tile.uid);
                  return (
                    <button
                      key={tile.uid}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleTileTap(tile)}
                      className="min-h-[78px] p-3 rounded-[16px] border text-center flex flex-col items-center justify-center gap-1 cursor-pointer transition active:scale-95 disabled:cursor-default"
                      style={{
                        background: isMatched
                          ? 'var(--brand-green-bg)'
                          : isWrong
                          ? 'var(--brand-pitta-bg)'
                          : isSelected
                          ? 'var(--brand-deep)'
                          : 'var(--surface-solid)',
                        borderColor: isMatched
                          ? 'var(--brand-sage)'
                          : isWrong
                          ? 'var(--brand-terracotta)'
                          : isSelected
                          ? 'var(--brand-deep)'
                          : 'var(--border)',
                        color: isSelected
                          ? '#FAF7F2'
                          : isMatched
                          ? 'var(--brand-sage)'
                          : 'var(--text-primary)',
                        opacity: isMatched ? 0.55 : 1,
                        borderWidth: isSelected || isWrong || isMatched ? 1.5 : 1,
                      }}
                    >
                      <span
                        className="text-[9.5px] font-bold uppercase tracking-[0.08em]"
                        style={{ opacity: isSelected ? 0.8 : 0.55 }}
                      >
                        {tile.kind === 'term' ? 'Term' : 'Meaning'}
                      </span>
                      <span className={`leading-snug ${tile.kind === 'term' ? 'text-[14px] font-bold' : 'text-[12.5px] font-medium'}`}>
                        {tile.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── TAB 3: Quiz Blitz ── */}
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
                  <Flame size={13} color="#C87D44" fill="#C87D44" /> Streak: {qBestCombo}×
                </span>
                <span>·</span>
                <span className="font-semibold" style={{ color: 'var(--brand-sage)' }}>
                  +{qScore * 15 + qBestCombo * 5} XP
                </span>
              </div>
              <div className="flex gap-2 w-full pt-2">
                <button type="button" className="btn-outline-sage flex-1" onClick={() => setTab('match')}>
                  Play Match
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
                      Q{qIdx + 1} of {quizItems.length}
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
                    <div className="text-[16.5px] font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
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
                          {isRight ? 'Nice! ' : 'Remember: '}
                        </strong>
                        {item.explanation}
                      </div>
                    )}

                    {isAnswered && (
                      <button type="button" onClick={handleQuizNext} className="btn-primary-sage w-full">
                        {qIdx + 1 >= quizItems.length ? 'See score' : 'Next'}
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
    </div>
  );
};
