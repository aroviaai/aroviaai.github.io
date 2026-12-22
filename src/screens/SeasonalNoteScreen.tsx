import React from 'react';
import { Sun } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { ScreenHeader, TooltipTerm } from '../components/ui/Primitives';

export const SeasonalNoteScreen: React.FC = () => {
  const { bundle, goBack, navigate } = useArovia();
  const s = bundle.seasonalNote;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Seasonal note" onBack={goBack} />

      <div className="card-accent p-5 flex flex-col gap-2.5">
        <span
          className="w-11 h-11 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
        >
          <Sun size={22} />
        </span>
        <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
          {s.season}
        </span>
        <h2 className="text-[22px] font-bold m-0">{s.title}</h2>
        <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {s.body}
        </p>
        <div className="text-muted-arovia pt-1">
          {s.ambientSummary} · <TooltipTerm termId="ritucharya">Ritucharya</TooltipTerm>
        </div>
      </div>

      <div className="card-surface p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          General reflections
        </span>
        <ul className="m-0 pl-4 flex flex-col gap-2 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {s.suggestions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          className="btn-outline-sage flex-1"
          onClick={() => navigate({ name: 'trends', metric: 'ambient_temp' })}
        >
          Ambient air trend
        </button>
        <button
          type="button"
          className="btn-outline-sage flex-1"
          onClick={() => navigate({ name: 'lesson', lessonId: 'E11' })}
        >
          Lesson E11
        </button>
      </div>
    </div>
  );
};
