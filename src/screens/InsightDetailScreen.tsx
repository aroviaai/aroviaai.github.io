import React from 'react';
import { ShieldAlert, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { LESSONS } from '../data/education';
import { ConfidenceBadge, ScreenHeader } from '../components/ui/Primitives';

export const InsightDetailScreen: React.FC<{ insightId: string }> = ({ insightId }) => {
  const { bundle, state, rateInsight, goBack, navigate, openAsk } = useArovia();
  const insight = bundle.insights.find((i) => i.id === insightId) ?? bundle.insights[0];
  const lesson = LESSONS.find((l) => l.id === insight.learnLessonId);
  const rating = state.insightRatings[insight.id] ?? null;

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Why am I seeing this?" onBack={goBack} />

      <div className="card-accent p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <ConfidenceBadge level={insight.confidence} />
          <span className="text-muted-arovia">Updated {insight.updatedLabel}</span>
        </div>
        <h2 className="text-[20px] font-bold m-0 leading-snug" style={{ color: 'var(--text-primary)' }}>
          {insight.title}
        </h2>
        <p className="text-[14px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {insight.headline}
        </p>
      </div>

      {/* Full Spec §4.6 anatomy cards */}
      {[
        { label: 'What we observed', body: insight.observed },
        { label: 'What you told us', body: insight.userReported },
        { label: 'Compared with', body: insight.comparedWith },
        { label: 'Confidence reason', body: insight.confidenceReason },
        { label: 'What this may mean', body: insight.mayMean },
        { label: 'What this does not mean', body: insight.doesNotMean, warn: true },
      ].map((block) => (
        <div key={block.label} className="card-surface p-4 flex flex-col gap-1.5">
          <span
            className="label-caps"
            style={{ color: block.warn ? 'var(--brand-sand)' : 'var(--brand-sage)' }}
          >
            {block.label}
          </span>
          <p className="text-[13.5px] leading-relaxed m-0" style={{ color: 'var(--text-primary)' }}>
            {block.body}
          </p>
        </div>
      ))}

      <div className="card-surface p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          Gentle suggestions (Draft)
        </span>
        <ul className="m-0 pl-4 flex flex-col gap-1.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {insight.suggestions.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>

      <div
        className="card-surface p-4 flex items-start gap-3 border"
        style={{ borderColor: 'var(--brand-terracotta)' }}
      >
        <ShieldAlert size={19} className="shrink-0 mt-0.5" style={{ color: 'var(--brand-terracotta)' }} />
        <div>
          <div className="label-caps mb-1" style={{ color: 'var(--brand-terracotta)' }}>
            When to seek care
          </div>
          <p className="text-[13px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
            {insight.whenToSeekCare}
          </p>
        </div>
      </div>

      {/* Feedback + Actions */}
      <div className="card-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold">Was this explanation helpful?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Helpful"
              onClick={() => rateInsight(insight.id, true)}
              className="w-10 h-10 rounded-full flex items-center justify-center border cursor-pointer"
              style={{
                background: rating === true ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                borderColor: rating === true ? 'var(--brand-sage)' : 'transparent',
                color: rating === true ? 'var(--brand-sage)' : 'var(--text-muted)',
              }}
            >
              <ThumbsUp size={16} />
            </button>
            <button
              type="button"
              aria-label="Not helpful"
              onClick={() => rateInsight(insight.id, false)}
              className="w-10 h-10 rounded-full flex items-center justify-center border cursor-pointer"
              style={{
                background: rating === false ? 'var(--brand-pitta-bg)' : 'var(--surface-inset)',
                borderColor: rating === false ? 'var(--brand-terracotta)' : 'transparent',
                color: rating === false ? 'var(--brand-terracotta)' : 'var(--text-muted)',
              }}
            >
              <ThumbsDown size={16} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-outline-sage"
            onClick={() =>
              openAsk({
                label: insight.title,
                screenName: 'insight_detail',
                dosha: insight.dosha,
                insightId: insight.id,
              })
            }
          >
            Ask about this
          </button>
          {lesson && (
            <button
              type="button"
              className="btn-outline-sage"
              style={{ borderColor: 'var(--border)' }}
              onClick={() => navigate({ name: 'lesson', lessonId: lesson.id })}
            >
              Learn: {lesson.title}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
