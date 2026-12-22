import React from 'react';
import { useArovia } from '../context/AroviaContext';
import { LESSONS } from '../data/education';
import { TrendChart } from '../components/charts/TrendChart';
import { QualityBadge, ScreenHeader } from '../components/ui/Primitives';
import type { MetricId } from '../types/arovia';

export const MetricDetailScreen: React.FC<{ metric: MetricId }> = ({ metric }) => {
  const { bundle, goBack, navigate } = useArovia();
  const series = bundle.series[metric];
  const lesson = LESSONS.find((l) => l.id === series.learnLessonId);
  const gaps = series.W.filter((s) => s.quality !== 'good');

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title={series.title} onBack={goBack} />

      <div className="card-surface p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            {series.sensorLabel}
          </span>
          <QualityBadge
            quality={gaps.length > 1 ? 'degraded' : 'good'}
            label={gaps.length > 1 ? `${gaps.length} gap${gaps.length > 1 ? 's' : ''}` : 'Quality checked'}
          />
        </div>
        <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {series.description}
        </p>
      </div>

      <TrendChart series={series} range="W" height={170} />

      <div className="card-surface p-4 flex flex-col gap-2.5">
        <span className="label-caps">Personal baseline</span>
        {series.baseline.status === 'building' ? (
          <div className="text-muted-arovia">
            Building baseline: Day {series.baseline.daysOfData} of {series.baseline.targetDays}. Comparisons unlock after enough valid wear.
          </div>
        ) : (
          <div className="flex items-center justify-between text-[15px] font-bold tabular-nums">
            <span style={{ color: 'var(--text-muted)' }}>Low {series.baseline.low}</span>
            <span style={{ color: 'var(--brand-sage)' }}>Mid {series.baseline.mid} {series.unit}</span>
            <span style={{ color: 'var(--text-muted)' }}>High {series.baseline.high}</span>
          </div>
        )}
      </div>

      <div className="card-surface p-4 flex flex-col gap-2.5">
        <span className="label-caps">Signal quality log (7 days)</span>
        {gaps.length === 0 ? (
          <div className="text-muted-arovia">All worn days passed quality checks.</div>
        ) : (
          gaps.map((g) => (
            <div key={g.id} className="card-inset p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {g.label}
                </div>
                <div className="text-muted-arovia">{g.qualityReason ?? 'No valid reading'}</div>
              </div>
              <QualityBadge quality={g.quality} />
            </div>
          ))
        )}
      </div>

      <div className="card-accent p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
          What this does not mean
        </span>
        <p className="text-[13.5px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {series.disclaimer}
        </p>
        {lesson && (
          <button
            type="button"
            className="btn-outline-sage self-start mt-1"
            onClick={() => navigate({ name: 'lesson', lessonId: lesson.id })}
          >
            Read {lesson.code}: {lesson.title}
          </button>
        )}
      </div>
    </div>
  );
};
