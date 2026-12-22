import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useArovia } from '../../context/AroviaContext';
import type { MetricSeries, TimeRange } from '../../types/arovia';

interface TrendChartProps {
  series: MetricSeries;
  range: TimeRange;
  height?: number;
}

export const TrendChart: React.FC<TrendChartProps> = ({ series, range, height = 182 }) => {
  const { state } = useArovia();
  const samples = series[range];
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const isTemp = series.unit === '°C';
  const isDelta = series.metric === 'delta_t';
  const displayUnit = isTemp && state.unitSystem === 'imperial' ? '°F' : series.unit;
  const fmtVal = (v: number) =>
    isTemp && state.unitSystem === 'imperial'
      ? Number((isDelta ? v * 1.8 : (v * 9) / 5 + 32).toFixed(1))
      : v;

  const width = 344;
  const padL = 16;
  const padR = 16;
  const padT = 30;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const baseLineBottom = padT + innerH;

  const { bandTop, bandBot, avgY, segments, points, gapZones, yMidTicks } = useMemo(() => {
    const valid = samples.filter((s) => s.value !== null).map((s) => s.value as number);
    const lowRef = Math.min(series.baseline.low, ...(valid.length ? valid : [series.baseline.low]));
    const highRef = Math.max(series.baseline.high, ...(valid.length ? valid : [series.baseline.high]));
    const spread = Math.max(1, highRef - lowRef);
    const minV = lowRef - spread * 0.25;
    const maxV = highRef + spread * 0.25;

    const toX = (i: number) =>
      samples.length <= 1 ? padL + innerW / 2 : padL + (i / (samples.length - 1)) * innerW;
    const toY = (v: number) => padT + innerH - ((v - minV) / (maxV - minV)) * innerH;

    const pts = samples.map((s, i) => ({
      idx: i,
      x: toX(i),
      y: s.value !== null ? toY(s.value) : null,
      sample: s,
    }));

    // Strictly non-interpolated line segments broken at EVERY null/rejected sample
    const segs: { x: number; y: number }[][] = [];
    let current: { x: number; y: number }[] = [];
    for (const p of pts) {
      if (p.y !== null) {
        current.push({ x: p.x, y: p.y });
      } else if (current.length > 0) {
        segs.push(current);
        current = [];
      }
    }
    if (current.length > 0) segs.push(current);

    return {
      bandTop: toY(series.baseline.high),
      bandBot: toY(series.baseline.low),
      avgY: toY(series.baseline.mid),
      segments: segs,
      points: pts,
      gapZones: pts.filter((p) => p.y === null),
      yMidTicks: [padT, padT + innerH * 0.5, baseLineBottom],
    };
  }, [samples, series.baseline, innerW, innerH, baseLineBottom]);

  const activePoint =
    selectedIdx !== null && points[selectedIdx]
      ? points[selectedIdx]
      : [...points].reverse().find((p) => p.y !== null) ?? points[points.length - 1];

  const isBuilding = series.baseline.status === 'building';
  const strokeColor = series.colorVar;
  const barWidth = range === 'W' ? 22 : range === 'M' ? 6 : 8;
  const areaGradId = `area-${series.metric}-${range}`;

  return (
    <div className="card-surface p-3.5 pb-2.5 relative">
      {/* Frosted HUD Readout Bar */}
      <div className="card-inset px-3 py-2 flex items-center justify-between gap-2 mb-2 rounded-xl">
        <span className="text-[12px] font-medium tabular-nums truncate" style={{ color: 'var(--text-muted)' }}>
          {activePoint?.sample.label ?? ''}
          {activePoint?.sample.quality !== 'good' && activePoint?.sample.qualityReason
            ? ` · ${activePoint.sample.qualityReason}`
            : ''}
        </span>
        {activePoint?.sample.value !== null && activePoint?.sample.value !== undefined ? (
          <span className="text-[13.5px] font-bold tabular-nums shrink-0" style={{ color: strokeColor }}>
            {isDelta ? `+${fmtVal(activePoint.sample.value).toFixed(1)}` : fmtVal(activePoint.sample.value)}
            {series.unit === 'steps' ? ' steps' : displayUnit === '%' ? '%' : ` ${displayUnit}`}
          </span>
        ) : (
          <span className="text-[12px] font-semibold shrink-0" style={{ color: 'var(--brand-sand)' }}>
            No data
          </span>
        )}
      </div>

      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible select-none"
        role="img"
        aria-label={`${series.title} trend chart for ${range}`}
      >
        <defs>
          <pattern id={`hatch-${series.metric}-${range}`} width="7" height="7" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--hatch-stroke)" strokeWidth="1.4" />
          </pattern>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.26" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
          <filter id={`dotGlow-${series.metric}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle horizontal gridlines */}
        {yMidTicks.map((yPos, idx) => (
          <line
            key={`grid-${idx}`}
            x1={padL - 8}
            y1={yPos}
            x2={width - padR + 8}
            y2={yPos}
            stroke="var(--grid-stroke)"
            strokeWidth="1"
          />
        ))}

        {/* Typical range shaded baseline band */}
        {!isBuilding && (
          <>
            <rect
              x={padL - 8}
              y={bandTop}
              width={innerW + 16}
              height={Math.max(10, bandBot - bandTop)}
              rx={6}
              fill="var(--band-fill)"
            />
            <text
              x={padL - 2}
              y={Math.max(12, bandTop - 7)}
              fill="var(--text-muted)"
              fontSize="11"
              fontWeight="600"
              fontFamily="Inter, sans-serif"
            >
              Typical range
            </text>
            <line
              x1={padL - 8}
              y1={avgY}
              x2={width - padR + 8}
              y2={avgY}
              stroke="var(--brand-sand)"
              strokeDasharray="4 4"
              strokeWidth="1.2"
              opacity={0.78}
            />
          </>
        )}

        {/* Hatched gaps for missing / rejected samples */}
        {range === 'W' &&
          gapZones.map((g) => (
            <g key={`gap-${g.idx}`}>
              <rect
                x={g.x - 17}
                y={padT}
                width={34}
                height={innerH}
                rx={6}
                fill={`url(#hatch-${series.metric}-${range})`}
                stroke="var(--border-subtle)"
                strokeWidth="1"
              />
              <rect
                x={g.x - 25}
                y={padT + innerH / 2 - 10}
                width={50}
                height={20}
                rx={6}
                fill="var(--surface-solid)"
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={g.x}
                y={padT + innerH / 2 + 4}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="10.5"
                fontFamily="Inter, sans-serif"
                fontWeight="600"
              >
                {g.sample.quality === 'rejected' ? 'Fit gap' : 'No data'}
              </text>
            </g>
          ))}

        {/* Bar chart */}
        {series.chartType === 'bar' &&
          points.map((p) => {
            if (p.y === null) return null;
            const bHeight = Math.max(4, baseLineBottom - p.y);
            const isSelected = activePoint?.idx === p.idx;
            return (
              <rect
                key={`bar-${p.idx}`}
                x={p.x - barWidth / 2}
                y={p.y}
                width={barWidth}
                height={bHeight}
                rx={range === 'W' ? 7 : 2.5}
                fill={strokeColor}
                opacity={isSelected ? 1 : 0.62}
              />
            );
          })}

        {/* Area fills + broken line segments (zero interpolation across gaps!) */}
        {series.chartType === 'line' &&
          segments.map((seg, idx) => {
            if (seg.length === 1) {
              return <circle key={`iso-${idx}`} cx={seg[0].x} cy={seg[0].y} r={4} fill={strokeColor} />;
            }
            const linePath = seg.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
            const areaPath = `${linePath} L ${seg[seg.length - 1].x} ${baseLineBottom} L ${seg[0].x} ${baseLineBottom} Z`;
            return (
              <g key={`seg-${idx}`}>
                <path d={areaPath} fill={`url(#${areaGradId})`} />
                <motion.path
                  d={linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={2.75}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </g>
            );
          })}

        {/* Active vertical crosshair + glowing point */}
        {activePoint && activePoint.y !== null && series.chartType === 'line' && (
          <>
            <line
              x1={activePoint.x}
              y1={padT}
              x2={activePoint.x}
              y2={baseLineBottom}
              stroke="var(--text-muted)"
              strokeDasharray="2 3"
              opacity={0.38}
            />
            <circle cx={activePoint.x} cy={activePoint.y} r={9} fill={strokeColor} opacity={0.2} />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={4.8}
              fill={strokeColor}
              stroke="var(--surface-solid)"
              strokeWidth={1.8}
              filter={`url(#dotGlow-${series.metric})`}
            />
          </>
        )}

        {/* X axis labels */}
        <g fill="var(--text-muted)" textAnchor="middle" fontSize="11.5" fontFamily="Inter, sans-serif">
          {points.map((p) =>
            p.sample.shortLabel ? (
              <text
                key={`lbl-${p.idx}`}
                x={p.x}
                y={height - 6}
                fill={activePoint?.idx === p.idx ? 'var(--text-primary)' : 'var(--text-muted)'}
                fontWeight={activePoint?.idx === p.idx ? '700' : '500'}
              >
                {p.sample.shortLabel}
              </text>
            ) : null
          )}
        </g>

        {/* Tap targets */}
        {points.map((p) => {
          const hitW = Math.max(11, innerW / Math.max(1, samples.length));
          return (
            <rect
              key={`hit-${p.idx}`}
              x={p.x - hitW / 2}
              y={padT - 8}
              width={hitW}
              height={innerH + 34}
              fill="transparent"
              className="cursor-pointer"
              onClick={() => setSelectedIdx(p.idx)}
              onMouseEnter={() => setSelectedIdx(p.idx)}
            />
          );
        })}
      </svg>

      {/* Footer Bounds */}
      <div className="flex items-center justify-between text-[11.5px] px-1 pt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
        <span>
          {isBuilding
            ? `Baseline building: ${series.baseline.daysOfData}/${series.baseline.targetDays} days`
            : `Usual: ${fmtVal(series.baseline.low)}–${fmtVal(series.baseline.high)}${series.unit === 'steps' ? '' : ` ${displayUnit}`}`}
        </span>
        <span className="font-medium opacity-80">{series.sensorLabel}</span>
      </div>
    </div>
  );
};
