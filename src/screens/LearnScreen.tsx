import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronRight, Search, Sparkles } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { GLOSSARY_TERMS, LESSONS } from '../data/education';
import { ScreenHeader } from '../components/ui/Primitives';

const CATEGORIES = ['All', 'Basics', 'Constitution', 'Your Data', 'Daily Rhythm', 'Seasons'] as const;

export const LearnScreen: React.FC<{ initialCategory?: string }> = ({ initialCategory = 'All' }) => {
  const { state, navigate } = useArovia();
  const [category, setCategory] = useState<string>(initialCategory);
  const [query, setQuery] = useState('');

  const completedCount = LESSONS.filter((l) => state.lessonProgress[l.id]?.completed).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LESSONS.filter((l) => {
      const catOk = category === 'All' || l.category === category;
      const qOk =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, query]);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-28 animate-fade-in">
      <ScreenHeader title="Learn" />

      {/* Progress Banner */}
      <div className="card-accent p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Education inventory · E01–E16
          </span>
          <span className="text-[13px] font-bold tabular-nums">
            {completedCount} / {LESSONS.length}
          </span>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${(completedCount / LESSONS.length) * 100}%`, background: 'var(--brand-sage)' }}
          />
        </div>
        <div className="text-muted-arovia">
          Draft Ayurvedic explainers marked pending practitioner review before public release.
        </div>
      </div>

      {/* Ayurveda Hub Shortcut */}
      <button
        type="button"
        onClick={() => navigate({ name: 'ayurveda_hub', tab: 'clock' })}
        className="card-surface p-4 flex items-center gap-3 border cursor-pointer text-left w-full"
        style={{ borderColor: 'var(--border-accent)' }}
      >
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
        >
          <Sparkles size={19} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Ayurveda Hub
          </div>
          <div className="text-[13px] mt-0.5" style={{ color: 'var(--text-primary)' }}>
            Dosha Clock · Agni &amp; Tongue · 6 Seasons · Kitchen · Breath
          </div>
        </div>
        <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
      </button>

      {/* Glossary Shortcut */}
      <button
        type="button"
        onClick={() => navigate({ name: 'glossary' })}
        className="card-surface p-4 flex items-center gap-3 border-0 cursor-pointer text-left w-full"
      >
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
        >
          <BookOpen size={19} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="label-caps" style={{ color: 'var(--brand-sand)' }}>
            A–Z Glossary
          </div>
          <div className="text-[13px] mt-0.5" style={{ color: 'var(--text-primary)' }}>
            {GLOSSARY_TERMS.length} Sanskrit &amp; sensor terms with pronunciation
          </div>
        </div>
        <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
      </button>

      {/* Search */}
      <div className="card-inset flex items-center gap-2 px-3.5 h-11 rounded-full">
        <Search size={16} style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search lessons (e.g. ΔT, Prakriti, strap)..."
          className="flex-1 bg-transparent border-0 outline-none text-[14px]"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto scroll-clean pb-0.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-full text-[12px] font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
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

      {/* Lessons List */}
      <div className="flex flex-col gap-2.5">
        {filtered.map((lesson) => {
          const done = state.lessonProgress[lesson.id]?.completed;
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => navigate({ name: 'lesson', lessonId: lesson.id })}
              className="card-surface p-4 text-left border-0 cursor-pointer flex items-start gap-3 w-full"
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-[12px] font-bold"
                style={{
                  background: done ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                  color: done ? 'var(--brand-sage)' : 'var(--text-muted)',
                }}
              >
                {done ? <CheckCircle2 size={18} /> : lesson.code}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
                    {lesson.format} · {lesson.durationLabel}
                  </span>
                </div>
                <div className="text-[15px] font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {lesson.title}
                </div>
                <div className="text-muted-arovia mt-1 line-clamp-2">{lesson.summary}</div>
              </div>
              <ChevronRight size={16} className="shrink-0 mt-2" style={{ color: 'var(--text-muted)' }} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
