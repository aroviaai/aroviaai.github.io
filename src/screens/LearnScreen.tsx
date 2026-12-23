import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Grid2x2,
  Layers,
  Leaf,
  Search,
  Sparkles,
  Sun,
  Trophy,
  Utensils,
  Wind,
  Zap,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';
import {
  buildBuiltInFlashcards,
  loadStudyStore,
  TOPIC_DECKS,
  type TopicDeckId,
} from '../lib/studyStudio';
import { ScreenHeader } from '../components/ui/Primitives';

const CATEGORIES = ['All', 'To do', 'Done', 'Basics', 'Constitution', 'Your Data', 'Daily Rhythm', 'Seasons'] as const;

const DECK_ICON: Record<TopicDeckId, React.FC<{ size?: number }>> = {
  doshas: Compass,
  prakriti: Leaf,
  sensors: Activity,
  agni: Flame,
  clock: Clock,
  seasons: Sun,
  tastes: Utensils,
  breath: Wind,
};

export const LearnScreen: React.FC<{ initialCategory?: string }> = ({ initialCategory = 'All' }) => {
  const { state, navigate } = useArovia();
  const [category, setCategory] = useState<string>(initialCategory);
  const [query, setQuery] = useState('');

  const studyStore = useMemo(() => loadStudyStore(), []);
  const allCards = useMemo(() => buildBuiltInFlashcards(), []);
  const masteredCards = allCards.filter((c) => studyStore.cardBox[c.id] === 2).length;
  const dueCards = Math.max(0, allCards.length - masteredCards);

  const completedCount = LESSONS.filter((l) => state.lessonProgress[l.id]?.completed).length;
  const nextLesson = LESSONS.find((l) => !state.lessonProgress[l.id]?.completed) ?? LESSONS[0];
  const progressPct = Math.round((completedCount / LESSONS.length) * 100);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LESSONS.filter((l) => {
      const done = Boolean(state.lessonProgress[l.id]?.completed);
      const catOk =
        category === 'All'
          ? true
          : category === 'To do'
          ? !done
          : category === 'Done'
          ? done
          : l.category === category;
      const qOk =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, query, state.lessonProgress]);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-28 animate-fade-in">
      <ScreenHeader
        title="Learn"
        rightAction={
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <Zap size={12} />
            {studyStore.xp} XP
          </span>
        }
      />

      {/* Hero Learning Path Card */}
      <div
        className="rounded-[20px] p-4 flex flex-col gap-3"
        style={{
          background: 'linear-gradient(108deg, #8F734B 0%, #416E5E 52%, #1F4B43 100%)',
          color: '#FAF7F2',
          boxShadow: '0 8px 22px rgba(31, 75, 67, 0.18)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] opacity-90">
              Your learning path
            </span>
            <div className="text-[20px] font-bold tracking-[-0.02em] mt-0.5 tabular-nums">
              {masteredCards}/{allCards.length} cards · {completedCount}/{LESSONS.length} topics
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0"
            style={{ background: 'rgba(255,255,255,0.18)' }}
          >
            <Flame size={12} fill="#F3D9B1" color="#F3D9B1" />
            {Math.max(1, studyStore.streakDays)}d
          </span>
        </div>

        <div className="w-full h-[6px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.22)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.max(4, Math.round(((masteredCards / Math.max(1, allCards.length)) * 60) + progressPct * 0.4))}%`, background: '#FAF7F2' }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-[12px] opacity-90 truncate">
            {dueCards > 0 ? `${dueCards} flashcards waiting` : `Next: ${nextLesson.code} · ${nextLesson.title}`}
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'flashcards', initialTab: 'study', initialDeck: dueCards > 0 ? 'due' : 'all' })}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-bold border-0 cursor-pointer shrink-0 transition active:scale-95"
            style={{ background: '#FAF7F2', color: '#1F4B43' }}
          >
            Flip cards
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* 2x2 Interactive Arcade Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => navigate({ name: 'flashcards', initialTab: 'study' })}
          className="card-surface p-3.5 rounded-[18px] text-left cursor-pointer flex flex-col gap-2 transition active:scale-[0.98]"
        >
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center"
            style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
          >
            <Layers size={18} />
          </span>
          <div>
            <div className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Flashcards
            </div>
            <div className="text-[11.5px] tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {allCards.length} flip cards · 8 decks
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'flashcards', initialTab: 'match' })}
          className="card-surface p-3.5 rounded-[18px] text-left cursor-pointer flex flex-col gap-2 transition active:scale-[0.98]"
        >
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center"
            style={{ background: 'var(--brand-pitta-bg)', color: 'var(--brand-terracotta)' }}
          >
            <Grid2x2 size={18} />
          </span>
          <div>
            <div className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Match Game
            </div>
            <div className="text-[11.5px] tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {studyStore.bestMatchSec !== null ? `Best ${studyStore.bestMatchSec}s · pair up!` : 'Pair term ↔ meaning'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'flashcards', initialTab: 'quiz' })}
          className="card-surface p-3.5 rounded-[18px] text-left cursor-pointer flex flex-col gap-2 transition active:scale-[0.98]"
        >
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <Trophy size={18} />
          </span>
          <div>
            <div className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Quiz Blitz
            </div>
            <div className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              5 quick Qs · combo XP
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'ayurveda_hub', tab: 'clock' })}
          className="card-surface p-3.5 rounded-[18px] text-left cursor-pointer flex flex-col gap-2 transition active:scale-[0.98]"
        >
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center"
            style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
          >
            <Sparkles size={18} />
          </span>
          <div>
            <div className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Ayurveda Hub
            </div>
            <div className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Clock · Agni · Breath
            </div>
          </div>
        </button>
      </div>

      {/* Interactive Topic Decks (Learn every concept via flashcards!) */}
      <div className="flex flex-col gap-2 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
            Learn by topic · Tap to flip
          </span>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            8 decks
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {TOPIC_DECKS.map((deck) => {
            const Icon = DECK_ICON[deck.id];
            const cardsInDeck = allCards.filter((c) => c.deck === deck.id);
            const doneInDeck = cardsInDeck.filter((c) => studyStore.cardBox[c.id] === 2).length;
            const pct = cardsInDeck.length ? Math.round((doneInDeck / cardsInDeck.length) * 100) : 0;
            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => navigate({ name: 'flashcards', initialTab: 'study', initialDeck: deck.id })}
                className="card-surface p-3.5 rounded-[16px] text-left cursor-pointer flex flex-col gap-2 transition active:scale-[0.98]"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                    style={{ background: deck.tintBg, color: deck.color }}
                  >
                    <Icon size={16} />
                  </span>
                  <span className="text-[10.5px] font-bold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {doneInDeck}/{cardsInDeck.length}
                  </span>
                </div>
                <div>
                  <div className="text-[13.5px] font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
                    {deck.title}
                  </div>
                  <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                    {deck.subtitle}
                  </div>
                </div>
                <div className="w-full h-[4px] rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
                  <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: deck.color }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Glossary Row */}
      <button
        type="button"
        onClick={() => navigate({ name: 'glossary' })}
        className="card-surface px-4 py-3 rounded-[16px] flex items-center gap-3 border-0 cursor-pointer text-left w-full"
      >
        <span
          className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
          style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
        >
          <BookOpen size={17} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            A–Z Quick Glossary
          </div>
          <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
            {GLOSSARY_TERMS.length} terms · audio-style pronunciation
          </div>
        </div>
        <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
      </button>

      {/* Bite-sized Interactive Card Lessons (E01–E16) */}
      <div className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
            Card lessons · E01–E16
          </span>
          <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {completedCount}/{LESSONS.length} done
          </span>
        </div>

        <div className="card-inset flex items-center gap-2 px-3.5 h-10 rounded-full">
          <Search size={15} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any topic (ΔT, Agni, sleep)..."
            className="flex-1 bg-transparent border-0 outline-none text-[13.5px]"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto scroll-clean pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'pill-selected' : ''
                }`}
                style={{
                  background: active ? undefined : 'var(--surface)',
                  borderColor: active ? 'transparent' : 'var(--border)',
                  color: active ? undefined : 'var(--text-muted)',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {filtered.map((lesson) => {
          const done = Boolean(state.lessonProgress[lesson.id]?.completed);
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => navigate({ name: 'lesson', lessonId: lesson.id })}
              className="card-surface px-3.5 py-3 rounded-[16px] text-left border-0 cursor-pointer flex items-center gap-3 w-full transition active:scale-[0.99]"
            >
              <span
                className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 text-[11px] font-bold"
                style={{
                  background: done ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                  color: done ? 'var(--brand-sage)' : 'var(--text-muted)',
                }}
              >
                {done ? <CheckCircle2 size={17} /> : lesson.code}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {lesson.title}
                </div>
                <div className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {lesson.category} · {lesson.durationLabel} · Card deck
                </div>
              </div>
              <ChevronRight size={15} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="card-surface p-5 text-center text-muted-arovia">
            No topics match “{query}”.
          </div>
        )}
      </div>
    </div>
  );
};
