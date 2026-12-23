import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Flame,
  Leaf,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  AGNI_PROFILES,
  AYURVEDIC_KITCHEN_GUIDE,
  DOSHA_CLOCK_WINDOWS,
  getActiveClockWindow,
  GUNA_PAIRS,
  PRANAYAMA_TECHNIQUES,
  RITU_SEASONS,
  SHAD_RASA_MATRIX,
  TONGUE_CHECK_OPTIONS,
  type AgniStateKey,
  type PranayamaTechnique,
} from '../data/ayurveda';
import { formatTemp } from '../lib/domain';
import { ScreenHeader } from '../components/ui/Primitives';
import { WeatherIcon } from '../components/ui/WeatherIcon';

type HubTab = 'clock' | 'agni' | 'seasons' | 'kitchen' | 'breath';

function polarToXY(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcSlice(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const s = polarToXY(cx, cy, r, startDeg);
  const e = polarToXY(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
}

const ImpactPill: React.FC<{ label: string; sym: '↓' | '↑' | '=' }> = ({ label, sym }) => {
  const bg = sym === '↓' ? 'var(--brand-green-bg)' : sym === '↑' ? 'var(--brand-pitta-bg)' : 'var(--surface-inset)';
  const fg = sym === '↓' ? 'var(--brand-sage)' : sym === '↑' ? 'var(--brand-terracotta)' : 'var(--text-muted)';
  return (
    <span className="px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums" style={{ background: bg, color: fg }}>
      {label}{sym}
    </span>
  );
};

export const AyurvedaHubScreen: React.FC<{ initialTab?: HubTab }> = ({ initialTab = 'clock' }) => {
  const {
    state,
    currentDay,
    goBack,
    navigate,
    addFoodLog,
    addActivity,
    saveAgniState,
    saveTongueObservation,
    showToast,
    seasonalNote,
    weatherLoading,
    refreshSeasonalWeather,
  } = useArovia();
  const [tab, setTab] = useState<HubTab>(initialTab);

  // Clock state
  const [hour, setHour] = useState(() => new Date().getHours());
  const activeWindow = getActiveClockWindow(hour);

  // Season state (hemisphere + live-location aware)
  const currentRitu = seasonalNote.ritu;
  const [seasonId, setSeasonId] = useState(currentRitu.id);
  const selectedRitu = RITU_SEASONS.find((r) => r.id === seasonId) ?? currentRitu;

  // Kitchen filter & Guna finder
  const [kitchenQuery, setKitchenQuery] = useState('');
  const [kitchenCat, setKitchenCat] = useState<'All' | 'Spice' | 'Grain & Dal' | 'Produce' | 'Drink & Fat'>('All');
  const [gunaIdx, setGunaIdx] = useState(0);
  const [gunaVal, setGunaVal] = useState(25); // 0 = left extreme, 100 = right extreme

  // Pranayama studio state
  const [techId, setTechId] = useState<PranayamaTechnique['id']>('nadi_shodhana');
  const [breathRunning, setBreathRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [breathElapsed, setBreathElapsed] = useState(0);
  const [cyclesDone, setCyclesDone] = useState(0);
  const lastPhaseRef = useRef<string>('');

  const tech = PRANAYAMA_TECHNIQUES.find((t) => t.id === techId) ?? PRANAYAMA_TECHNIQUES[0];
  const cycleLen = tech.inhaleSec + tech.holdSec + tech.exhaleSec;
  const secInCycle = breathElapsed % cycleLen;
  const phase =
    secInCycle < tech.inhaleSec
      ? { name: 'Inhale', remain: tech.inhaleSec - secInCycle, scale: 1.24 }
      : secInCycle < tech.inhaleSec + tech.holdSec
      ? { name: 'Hold', remain: tech.inhaleSec + tech.holdSec - secInCycle, scale: 1.24 }
      : { name: 'Exhale', remain: cycleLen - secInCycle, scale: 0.78 };

  useEffect(() => {
    if (!breathRunning || tab !== 'breath') return;
    const t = window.setInterval(() => {
      setBreathElapsed((e) => {
        const next = e + 1;
        if (next > 0 && next % cycleLen === 0) setCyclesDone((c) => c + 1);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [breathRunning, tab, cycleLen]);

  useEffect(() => {
    if (!breathRunning || !soundOn || phase.name === lastPhaseRef.current) return;
    lastPhaseRef.current = phase.name;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = phase.name === 'Inhale' ? 396 : phase.name === 'Hold' ? 432 : 330;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.58);
    } catch {
      // Ignore audio block gracefully
    }
  }, [breathRunning, soundOn, phase.name]);

  const filteredKitchen = useMemo(() => {
    const q = kitchenQuery.trim().toLowerCase();
    return AYURVEDIC_KITCHEN_GUIDE.filter((item) => {
      const catOk = kitchenCat === 'All' || item.category === kitchenCat;
      const qOk = !q || item.name.toLowerCase().includes(q) || item.note.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [kitchenQuery, kitchenCat]);

  const activeGuna = GUNA_PAIRS[gunaIdx];
  const gunaAdvice = gunaVal <= 35 ? activeGuna.tipLeft : gunaVal >= 65 ? activeGuna.tipRight : 'Balanced middle zone — keep steady seasonal habits.';

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Ayurveda Hub"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => navigate({ name: 'glossary' })}
            className="text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer px-1.5"
            style={{ color: 'var(--brand-sage)' }}
          >
            A–Z
          </button>
        }
      />

      {/* 5-Tab Navigation Pill */}
      <div className="card-inset flex p-1 rounded-full gap-0.5 overflow-x-auto scroll-clean">
        {(
          [
            { id: 'clock', label: 'Clock' },
            { id: 'agni', label: 'Agni' },
            { id: 'seasons', label: 'Seasons' },
            { id: 'kitchen', label: 'Kitchen' },
            { id: 'breath', label: 'Breath' },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="relative flex-1 py-1.5 px-2 rounded-full text-[11.5px] font-bold border-0 cursor-pointer bg-transparent whitespace-nowrap"
              style={{ color: active ? '#F3EDE3' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="ayurHubPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 24-Hour Dosha Clock */}
      {tab === 'clock' && (
        <div className="flex flex-col gap-3">
          <div className="card-surface p-4 flex flex-col items-center gap-3">
            <div className="flex items-center justify-between w-full">
              <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
                <Clock size={13} />
                24-Hour Dinacharya Clock
              </span>
              <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--brand-sand)' }}>
                {String(hour).padStart(2, '0')}:00
              </span>
            </div>

            <svg width="210" height="210" viewBox="0 0 210 210" aria-label="24-hour Ayurvedic Dosha Clock">
              {/* Six 60-degree wedges representing 4-hour blocks (0h at top) */}
              {[
                { start: 0, end: 60, color: 'var(--dosha-pitta)', id: 'pitta-pm', lbl: 'P' },
                { start: 60, end: 120, color: 'var(--dosha-vata)', id: 'vata-am', lbl: 'V' },
                { start: 120, end: 180, color: 'var(--dosha-kapha)', id: 'kapha-am', lbl: 'K' },
                { start: 180, end: 240, color: 'var(--dosha-pitta)', id: 'pitta-am', lbl: 'P' },
                { start: 240, end: 300, color: 'var(--dosha-vata)', id: 'vata-pm', lbl: 'V' },
                { start: 300, end: 360, color: 'var(--dosha-kapha)', id: 'kapha-pm', lbl: 'K' },
              ].map((seg) => {
                // Shift 22:00 to start at -30 deg for natural clock placement: simple linear 15 deg/hour
                const isAct = seg.id === activeWindow.id;
                const mid = (seg.start + seg.end) / 2;
                const lp = polarToXY(105, 105, 58, mid);
                return (
                  <g key={seg.id}>
                    <path
                      d={arcSlice(105, 105, 82, seg.start + 2, seg.end - 2)}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isAct ? 22 : 13}
                      opacity={isAct ? 0.98 : 0.34}
                      strokeLinecap="round"
                    />
                    <text
                      x={lp.x}
                      y={lp.y + 4}
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="11"
                      fontWeight={isAct ? '800' : '600'}
                      opacity={isAct ? 1 : 0.55}
                    >
                      {seg.lbl}
                    </text>
                  </g>
                );
              })}
              {/* Hour marker hand */}
              {(() => {
                // Map hour 22..2 -> 0..60 deg, 2..6 -> 60..120, etc.
                const deg = (((hour - 22 + 24) % 24) / 24) * 360;
                const tip = polarToXY(105, 105, 76, deg);
                return (
                  <>
                    <line x1="105" y1="105" x2={tip.x} y2={tip.y} stroke="var(--text-primary)" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="105" cy="105" r="5" fill="var(--brand-sand)" />
                  </>
                );
              })()}
              <rect x="75" y="121" width="60" height="19" rx="9.5" fill="var(--surface-solid)" stroke="var(--border)" strokeWidth="1" />
              <text x="105" y="134.5" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--text-primary)">
                {activeWindow.dosha.toUpperCase()}
              </text>
            </svg>

            <input
              type="range"
              min={0}
              max={23}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
              aria-label="Explore hour of day"
              className="w-full accent-[#6FA287]"
            />
            <div className="flex justify-between w-full text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
            </div>
          </div>

          <div className="card-accent p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-bold">{activeWindow.headline}</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: 'var(--surface-inset)', color: 'var(--brand-sand)' }}>
                {activeWindow.label}
              </span>
            </div>
            <p className="text-[13px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {activeWindow.description}
            </p>
            <div className="grid grid-cols-1 gap-1.5 pt-1 text-[12px]">
              <div>
                <strong style={{ color: 'var(--brand-sage)' }}>Best for:</strong> {activeWindow.bestFor.join(' · ')}
              </div>
              <div>
                <strong style={{ color: 'var(--brand-terracotta)' }}>Avoid:</strong> {activeWindow.avoid.join(' · ')}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {DOSHA_CLOCK_WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setHour(w.startHour)}
                className="card-surface px-3.5 py-2.5 flex items-center justify-between text-left border cursor-pointer"
                style={{ borderColor: w.id === activeWindow.id ? 'var(--brand-sage)' : 'var(--border)' }}
              >
                <div>
                  <div className="text-[13px] font-semibold">{w.headline.split(' · ')[0]}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{w.headline.split(' · ')[1]}</div>
                </div>
                <span className="text-[11.5px] font-bold tabular-nums" style={{ color: w.colorVar }}>{w.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Agni & Morning Tongue Observation */}
      {tab === 'agni' && (
        <div className="flex flex-col gap-3">
          <div className="card-accent p-3.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Draft · Pending practitioner review.</strong> Self-reported Agni and tongue observations guide gentle lifestyle context—never medical GI diagnosis.
          </div>

          <div className="label-caps px-1 flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
            <Flame size={13} />
            Select Your Digestive Pattern (Jatharagni)
          </div>
          <div className="flex flex-col gap-2">
            {(Object.keys(AGNI_PROFILES) as AgniStateKey[]).map((key) => {
              const prof = AGNI_PROFILES[key];
              const active = (state.agniState ?? 'sama') === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => saveAgniState(key)}
                  className="card-surface p-3.5 text-left border cursor-pointer flex flex-col gap-1.5"
                  style={{ borderColor: active ? prof.colorVar : 'var(--border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-bold">
                      {prof.title}
                      {state.hintDevanagari && (
                        <span className="devanagari ml-2 text-[12.5px] font-normal" style={{ color: 'var(--brand-sand)' }}>
                          {prof.sanskrit}
                        </span>
                      )}
                    </span>
                    <span
                      className="text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0"
                      style={{ background: active ? 'var(--brand-green-bg)' : 'var(--surface-inset)', color: active ? 'var(--brand-sage)' : 'var(--text-muted)' }}
                    >
                      {active ? 'Active' : prof.doshaLink}
                    </span>
                  </div>
                  <div className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>{prof.summary}</div>
                  {active && (
                    <div className="card-inset p-2.5 text-[11.5px] flex flex-col gap-1 mt-0.5">
                      <div><strong>Signs:</strong> {prof.signs.join(' · ')}</div>
                      <div><strong style={{ color: 'var(--brand-sage)' }}>Kitchen notes:</strong> {prof.culinaryTips.join(' · ')}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="label-caps px-1 pt-1 flex items-center gap-1.5">
            <Sparkles size={13} style={{ color: 'var(--brand-sand)' }} />
            Morning Tongue Check (Jihva Pariksha)
          </div>
          <div className="card-surface p-3 flex flex-col gap-2">
            {TONGUE_CHECK_OPTIONS.map((opt) => {
              const active = state.tongueObservation?.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => saveTongueObservation(opt.id, opt.label)}
                  className="card-inset p-3 text-left border cursor-pointer flex items-center justify-between gap-2"
                  style={{ borderColor: active ? 'var(--brand-sage)' : 'transparent' }}
                >
                  <div>
                    <div className="text-[13px] font-semibold">{opt.label}</div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{opt.hint}</div>
                  </div>
                  {active && (
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}>
                      Logged
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Six Indian Seasons (Ritucharya) */}
      {tab === 'seasons' && (
        <div className="flex flex-col gap-3">
          <div className="card-accent p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
                <WeatherIcon kind={seasonalNote.conditionIcon} size={13} />
                Current Ritu · {currentRitu.name.split(' ')[0]} · {seasonalNote.locationLabel.split(',')[0]}
              </span>
              <div className="text-[12px] mt-0.5 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {seasonalNote.isLive && seasonalNote.tempC !== null
                  ? `Outdoor: ${formatTemp(seasonalNote.tempC, state.unitSystem)} · ${seasonalNote.humidity ?? '—'}% RH (${seasonalNote.conditionLabel})`
                  : `Outdoor: offline · Set city or GPS in Seasonal Note`}
              </div>
              <div className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Band air: {formatTemp(currentDay.ambientTemp, state.unitSystem)} · {currentDay.humidity ?? '—'}% RH
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Refresh outdoor weather"
                onClick={() => refreshSeasonalWeather()}
                disabled={weatherLoading}
                className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <RefreshCw size={13} className={weatherLoading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={() => setSeasonId(currentRitu.id)}
                className="btn-outline-sage min-h-[32px] px-3 py-1 text-[11px]"
              >
                Today
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {RITU_SEASONS.map((r) => {
              const active = r.id === selectedRitu.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSeasonId(r.id)}
                  className="p-2.5 rounded-xl text-left border cursor-pointer"
                  style={{
                    background: active ? 'var(--brand-deep)' : 'var(--surface-solid)',
                    borderColor: active ? 'var(--brand-deep)' : 'var(--border)',
                    color: active ? '#F3EDE3' : 'var(--text-primary)',
                  }}
                >
                  <div className="text-[12px] font-bold truncate">{r.name.split(' ')[0]}</div>
                  <div className="text-[10px] opacity-75 truncate">{r.months.split('–')[0].trim()}</div>
                </button>
              );
            })}
          </div>

          <div className="card-surface p-4 flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-bold m-0">{selectedRitu.name}</h2>
                <div className="text-[11.5px]" style={{ color: 'var(--brand-sand)' }}>
                  {selectedRitu.months} · {selectedRitu.dominantShift}
                </div>
              </div>
              {state.hintDevanagari && <span className="devanagari text-[14px]" style={{ color: 'var(--text-muted)' }}>{selectedRitu.sanskrit}</span>}
            </div>
            <p className="text-[13.5px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {selectedRitu.summary}
            </p>
            <div className="card-inset p-3 text-[12px]">
              <strong>Favor tastes:</strong> {selectedRitu.favorTastes}
            </div>
            <div className="flex flex-col gap-1 text-[12.5px]">
              <strong style={{ color: 'var(--brand-sage)' }}>Ahara (Seasonal Foods)</strong>
              <ul className="m-0 pl-4" style={{ color: 'var(--text-secondary)' }}>
                {selectedRitu.ahara.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </div>
            <div className="flex flex-col gap-1 text-[12.5px]">
              <strong style={{ color: 'var(--brand-sand)' }}>Vihara (Daily Habits)</strong>
              <ul className="m-0 pl-4" style={{ color: 'var(--text-secondary)' }}>
                {selectedRitu.vihara.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Sensor tie-in: {selectedRitu.ambientHint}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Shad Rasa Matrix, Gunas & Kitchen Guide */}
      {tab === 'kitchen' && (
        <div className="flex flex-col gap-3">
          {/* Shad Rasa Matrix */}
          <div className="card-surface p-3.5 flex flex-col gap-2">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              Six Tastes (Shad Rasa) × Dosha
            </span>
            <div className="flex flex-col gap-1.5">
              {SHAD_RASA_MATRIX.map((r) => (
                <div key={r.taste} className="card-inset px-2.5 py-2 flex items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <div className="font-bold">{r.taste} <span className="font-normal text-[10.5px]" style={{ color: 'var(--text-muted)' }}>({r.sanskrit})</span></div>
                    <div className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>{r.examples}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <ImpactPill label="V" sym={r.vata} />
                    <ImpactPill label="P" sym={r.pitta} />
                    <ImpactPill label="K" sym={r.kapha} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive 10 Gunas Balance Finder */}
          <div className="card-accent p-3.5 flex flex-col gap-2.5">
            <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
              Guna Balance Finder (Opposites Balance)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GUNA_PAIRS.map((g, i) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => { setGunaIdx(i); setGunaVal(25); }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
                  style={{
                    background: gunaIdx === i ? 'var(--brand-deep)' : 'var(--surface-solid)',
                    borderColor: 'transparent',
                    color: gunaIdx === i ? '#F3EDE3' : 'var(--text-muted)',
                  }}
                >
                  {g.left.split(' ')[0]} ↔ {g.right.split(' ')[0]}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[11.5px] font-semibold">
              <span>{activeGuna.left}</span>
              <span>{activeGuna.right}</span>
            </div>
            <input type="range" min={0} max={100} value={gunaVal} onChange={(e) => setGunaVal(Number(e.target.value))} className="w-full accent-[#6FA287]" />
            <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              <strong>{gunaVal <= 35 ? activeGuna.doshaHighLeft : gunaVal >= 65 ? activeGuna.doshaHighRight : 'Steady'}:</strong> {gunaAdvice}
            </div>
          </div>

          {/* Searchable Kitchen & Spice Explorer */}
          <div className="card-inset flex items-center gap-2 px-3 h-10 rounded-full">
            <Search size={15} style={{ color: 'var(--text-muted)' }} />
            <input
              value={kitchenQuery}
              onChange={(e) => setKitchenQuery(e.target.value)}
              placeholder="Search ghee, ginger, fennel, moong..."
              className="flex-1 bg-transparent border-0 outline-none text-[13px]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto scroll-clean">
            {(['All', 'Spice', 'Grain & Dal', 'Produce', 'Drink & Fat'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setKitchenCat(c)}
                className="px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer shrink-0"
                style={{
                  background: kitchenCat === c ? 'var(--brand-deep)' : 'var(--surface-inset)',
                  borderColor: 'transparent',
                  color: kitchenCat === c ? '#F3EDE3' : 'var(--text-muted)',
                }}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {filteredKitchen.map((item) => (
              <div key={item.id} className="card-surface p-3 flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13.5px] font-bold">{item.name}</span>
                    <div className="flex gap-1">
                      <ImpactPill label="V" sym={item.vata} />
                      <ImpactPill label="P" sym={item.pitta} />
                      <ImpactPill label="K" sym={item.kapha} />
                    </div>
                  </div>
                  <div className="text-[11.5px] mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}>{item.note}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Add ${item.name} to Food Diary`}
                  onClick={() => {
                    addFoodLog({
                      mealType: 'snack',
                      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                      description: item.name,
                      heaviness: 'light',
                      tastes: ['sweet'],
                      spicy: item.id === 'k-chili' ? 5 : 1,
                      oily: item.id === 'k-ghee' ? 3 : 1,
                      dairy: item.id === 'k-ghee' || item.id === 'k-chaas',
                      caffeine: false,
                      highSugar: false,
                      alcohol: false,
                    });
                    showToast(`Added ${item.name} to Food Diary`);
                  }}
                  className="w-8 h-8 rounded-full border-0 flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
                >
                  <Plus size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: 4-Technique Pranayama Studio */}
      {tab === 'breath' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            {PRANAYAMA_TECHNIQUES.map((t) => {
              const active = t.id === tech.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setBreathRunning(false);
                    setBreathElapsed(0);
                    setCyclesDone(0);
                    setTechId(t.id);
                  }}
                  className="card-surface p-3 text-left border cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--brand-sage)' : 'var(--border)',
                    background: active ? 'var(--brand-green-bg)' : undefined,
                  }}
                >
                  <div className="text-[12.5px] font-bold truncate">{t.name}</div>
                  <div className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {t.inhaleSec}-{t.holdSec}-{t.exhaleSec}s · {t.doshaTarget}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="card-surface p-5 flex flex-col items-center gap-4 text-center">
            <div className="flex items-center justify-between w-full">
              <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
                <Wind size={13} />
                {tech.bestFor}
              </span>
              <button
                type="button"
                onClick={() => setSoundOn((s) => !s)}
                aria-label="Toggle breathing chime"
                className="w-8 h-8 rounded-full border-0 flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--surface-inset)', color: soundOn ? 'var(--brand-sage)' : 'var(--text-muted)' }}
              >
                {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
            </div>

            <div className="h-[156px] flex items-center justify-center">
              <motion.div
                animate={{ scale: breathRunning ? phase.scale : 1 }}
                transition={{ duration: 0.9, ease: 'easeInOut' }}
                className="w-28 h-28 rounded-full flex flex-col items-center justify-center border-2"
                style={{
                  background: 'radial-gradient(circle, rgba(117,173,144,0.28), rgba(31,75,67,0.08))',
                  borderColor: 'var(--brand-sage)',
                }}
              >
                <span className="text-[14px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {breathRunning ? phase.name : 'Ready'}
                </span>
                <span className="text-[22px] font-bold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
                  {breathRunning ? `${phase.remain}s` : `${tech.inhaleSec}/${tech.exhaleSec}`}
                </span>
              </motion.div>
            </div>

            <p className="text-[12.5px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {tech.instruction}
            </p>
            {tech.caution && (
              <div className="text-[11px] px-3 py-2 rounded-xl" style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}>
                {tech.caution}
              </div>
            )}

            <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {cyclesDone} cycle{cyclesDone === 1 ? '' : 's'} completed · {Math.floor(breathElapsed / 60)}m {breathElapsed % 60}s
            </div>

            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={() => setBreathRunning((r) => !r)}
                className="btn-primary-sage flex-1"
              >
                {breathRunning ? <Pause size={16} /> : <Play size={16} />}
                {breathRunning ? 'Pause' : 'Start Practice'}
              </button>
              {breathElapsed >= 10 && (
                <button
                  type="button"
                  onClick={() => {
                    setBreathRunning(false);
                    addActivity({
                      title: tech.name,
                      category: 'pranayama',
                      valueChip: `${Math.max(1, Math.round(breathElapsed / 60))}m`,
                      chipTone: 'sage',
                      timeRange: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                      durationMin: Math.max(1, Math.round(breathElapsed / 60)),
                      dateOffset: 0,
                    });
                    setBreathElapsed(0);
                    setCyclesDone(0);
                  }}
                  className="btn-outline-sage px-4"
                >
                  <Leaf size={14} /> Log
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
