import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  Layers,
  NotebookPen,
  Search,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';
import { buildBuiltInFlashcards, loadStudyStore } from '../lib/studyStudio';
import { ScreenHeader } from '../components/ui/Primitives';

const CATEGORIES = ['All', 'To do', 'Done', 'Basics', 'Constitution', 'Your Data', 'Daily Rhythm', 'Seasons'] as const;

export const LearnScreen: React.FC<{ initialCategory?: string }> = ({ initialCategory = 'All' }) => {
  const { state, navigate } = useArovia();
  const [category, setCategory] = useState<string>(initialCategory);
  const [query, setQuery] = useState('');

  const studyStore = useMemo(() => loadStudyStore(), []);
  const builtInCards = useMemo(() => buildBuiltInFlashcards(), []);
  const totalCards = builtInCards.length + studyStore.importedDecks.reduce((n, d) => n + d.cards.length, 0);
  const masteredCards = Object.values(studyStore.cardBox).filter((b) => b === 2).length;
  const dueCards = Math.max(0, totalCards - masteredCards);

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

      {/* Hero Progress & Continue CTA */}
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
              {completedCount} of {LESSONS.length} lessons · {progressPct}%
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
            style={{ width: `${Math.max(4, progressPct)}%`, background: '#FAF7F2' }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-[12px] opacity-90 truncate">
            {completedCount < LESSONS.length ? `Up next: ${nextLesson.code} · ${nextLesson.title}` : 'All lessons finished — try Quiz Blitz!'}
          </div>
          <button
            type="button"
            onClick={() =>
              completedCount < LESSONS.length
                ? navigate({ name: 'lesson', lessonId: nextLesson.id })
                : navigate({ name: 'flashcards', initialTab: 'quiz' })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-bold border-0 cursor-pointer shrink-0 transition active:scale-95"
            style={{ background: '#FAF7F2', color: '#1F4B43' }}
          >
            {completedCount < LESSONS.length ? 'Continue' : 'Play'}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* 2x2 Interactive Study Studio Grid */}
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
              {totalCards} cards · {dueCards} due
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
              5 rapid Qs · combo XP
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'flashcards', initialTab: 'notebooklm' })}
          className="card-surface p-3.5 rounded-[18px] text-left cursor-pointer flex flex-col gap-2 transition active:scale-[0.98]"
        >
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center"
            style={{ background: 'var(--brand-pitta-bg)', color: 'var(--brand-terracotta)' }}
          >
            <NotebookPen size={18} />
          </span>
          <div>
            <div className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
              NotebookLM
            </div>
            <div className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {studyStore.importedDecks.length > 0
                ? `${studyStore.importedDecks.length} deck(s) imported`
                : 'Export pack · CSV sync'}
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
            A–Z Glossary
          </div>
          <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
            {GLOSSARY_TERMS.length} Sanskrit &amp; sensor terms with pronunciation
          </div>
        </div>
        <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
      </button>

      {/* Lessons Library Header + Search + Filters */}
      <div className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="label-caps" style={{ color: 'var(--text-primary)', fontSize: 10.5 }}>
            Bite-sized lessons · E01–E16
          </span>
          <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {masteredCards}/{totalCards} cards mastered
          </span>
        </div>

        <div className="card-inset flex items-center gap-2 px-3.5 h-10 rounded-full">
          <Search size={15} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons (e.g. ΔT, Prakriti, Agni)..."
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

      {/* Lessons List */}
      <div className="flex flex-col gap-2">
        {filtered.map((lesson) => {
          const done = Boolean(state.lessonProgress[lesson.id]?.completed);
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => navigate({ name: 'lesson', lessonId: lesson.id })}
              className="card-surface p-3.5 rounded-[18px] text-left border-0 cursor-pointer flex items-start gap-3 w-full transition active:scale-[0.99]"
            >
              <span
                className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 text-[11.5px] font-bold"
                style={{
                  background: done ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                  color: done ? 'var(--brand-sage)' : 'var(--text-muted)',
                }}
              >
                {done ? <CheckCircle2 size={18} /> : lesson.code}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
                    {lesson.category} · {lesson.durationLabel}
                  </span>
                  {done && (
                    <span className="text-[10.5px] font-bold" style={{ color: 'var(--brand-sage)' }}>
                      Done
                    </span>
                  )}
                </div>
                <div className="text-[14.5px] font-semibold mt-0.5 leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {lesson.title}
                </div>
                <div className="text-muted-arovia mt-0.5 line-clamp-2">{lesson.summary}</div>
              </div>
              <ChevronRight size={16} className="shrink-0 mt-2.5" style={{ color: 'var(--text-muted)' }} />
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="card-surface p-5 text-center text-muted-arovia">
            No lessons match “{query}”. Try clearing the filter.
          </div>
        )}
      </div>
    </div>
  );
};
