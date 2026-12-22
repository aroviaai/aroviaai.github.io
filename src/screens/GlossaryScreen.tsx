import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { GLOSSARY_TERMS } from '../data/education';
import { ScreenHeader, ToggleSwitch } from '../components/ui/Primitives';

export const GlossaryScreen: React.FC<{ highlightTerm?: string }> = ({ highlightTerm }) => {
  const { state, toggleDevanagari, goBack, navigate } = useArovia();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...GLOSSARY_TERMS]
      .sort((a, b) => a.term.localeCompare(b.term))
      .filter(
        (g) =>
          !q ||
          g.term.toLowerCase().includes(q) ||
          g.shortDef.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
      );
  }, [query]);

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Glossary A–Z" onBack={goBack} />

      <div className="card-inset flex items-center gap-2 px-3.5 h-11 rounded-full">
        <Search size={16} style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Ayurvedic or band terms..."
          className="flex-1 bg-transparent border-0 outline-none text-[14px]"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      <div className="card-surface px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold">Show Sanskrit script (हिन्दी)</div>
          <div className="text-muted-arovia">Readiness preview for Hindi companion copy</div>
        </div>
        <ToggleSwitch
          checked={state.hintDevanagari}
          onChange={toggleDevanagari}
          ariaLabel="Show Sanskrit Devanagari script"
        />
      </div>

      <div className="flex flex-col gap-2.5">
        {filtered.map((g) => (
          <div
            key={g.id}
            className="card-surface p-4 flex flex-col gap-1.5 border"
            style={{ borderColor: highlightTerm === g.id ? 'var(--brand-sage)' : 'transparent' }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-[17px] font-bold flex items-baseline gap-2">
                {g.term}
                {g.devanagari && state.hintDevanagari && (
                  <span className="devanagari text-[15px] font-medium" style={{ color: 'var(--brand-sand)' }}>
                    {g.devanagari}
                  </span>
                )}
              </div>
              <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                {g.category}
              </span>
            </div>
            <div className="text-muted-arovia">Pronounced: {g.pronunciation}</div>
            <p className="text-[13.5px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {g.fullDef}
            </p>
            {g.relatedLessonId && (
              <button
                type="button"
                onClick={() => navigate({ name: 'lesson', lessonId: g.relatedLessonId! })}
                className="text-[12px] font-semibold bg-transparent border-0 p-0 pt-1 cursor-pointer underline underline-offset-4 self-start"
                style={{ color: 'var(--brand-sage)' }}
              >
                Open lesson {g.relatedLessonId}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
