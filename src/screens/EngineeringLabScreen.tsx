import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  X,
  Zap,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  BLE_RELIABILITY_EXPERIMENTS,
  DECISION_WINDOWS_PHASE2,
  FIRMWARE_BUILD_SUMMARY,
  FULL_BAND_REPLAY_SAMPLES,
  KICAD_REV2_SUMMARY,
  LTSPICE_CIRCUITS,
  POWER_BREAKDOWN_3LED,
  POWER_SCENARIOS,
  PPG_EXPERIMENTS,
  SENSOR_SIM_CARDS,
  SIMULATION_PROVENANCE,
} from '../data/simulationTelemetry';
import { ScreenHeader } from '../components/ui/Primitives';

type LabTab = 'replay' | 'power' | 'experiments' | 'spice' | 'pcb';

export const EngineeringLabScreen: React.FC<{ initialTab?: LabTab }> = ({ initialTab = 'replay' }) => {
  const { goBack, navigate, state } = useArovia();
  const [tab, setTab] = useState<LabTab>(initialTab);
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  // Replay state
  const [idx, setIdx] = useState(72); // starts right near optimal rest / walking transition
  const [playing, setPlaying] = useState(false);

  // Power calculator state
  const [workoutHrs, setWorkoutHrs] = useState(1.0);
  const [sleepHrs, setSleepHrs] = useState(7.5);
  const [usablePct, setUsablePct] = useState(85);
  const [perfMode, setPerfMode] = useState(false);

  // Optical experiment filter
  const [ppgFilter, setPpgFilter] = useState<'all' | 'optimal' | 'faults' | 'lp'>('all');

  useEffect(() => {
    if (!playing || tab !== 'replay') return;
    const t = window.setInterval(() => {
      setIdx((p) => (p + 1 >= FULL_BAND_REPLAY_SAMPLES.length ? 0 : p + 1));
    }, 180);
    return () => window.clearInterval(t);
  }, [playing, tab]);

  const sample = FULL_BAND_REPLAY_SAMPLES[idx] ?? FULL_BAND_REPLAY_SAMPLES[0];

  const ppgSpark = useMemo(() => {
    const vals = FULL_BAND_REPLAY_SAMPLES.map((s) => s.ppgAdc);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(1, max - min);
    return FULL_BAND_REPLAY_SAMPLES.map((s, i) => {
      const x = (i / (FULL_BAND_REPLAY_SAMPLES.length - 1)) * 300;
      const y = 58 - ((s.ppgAdc - min) / span) * 48;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }, []);

  const accelSpark = useMemo(() => {
    const vals = FULL_BAND_REPLAY_SAMPLES.map((s) => s.dynAccel);
    const max = Math.max(0.1, ...vals);
    return FULL_BAND_REPLAY_SAMPLES.map((s, i) => {
      const x = (i / (FULL_BAND_REPLAY_SAMPLES.length - 1)) * 300;
      const y = 34 - (s.dynAccel / max) * 28;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }, []);

  const calcResult = useMemo(() => {
    const wearHrs = Math.max(0, 24 - workoutHrs - sleepHrs);
    const sleepMa = 0.1945;
    const workoutMa = 0.941;
    const dailyMa = perfMode ? 1.7255 : 0.5953;
    const avgMa = (sleepHrs * sleepMa + workoutHrs * workoutMa + wearHrs * dailyMa) / 24;
    const usableMah = 150 * (usablePct / 100);
    const hours = usableMah / avgMa;
    return {
      avgMa: Number(avgMa.toFixed(3)),
      hours: Number(hours.toFixed(1)),
      days: Number((hours / 24).toFixed(2)),
    };
  }, [workoutHrs, sleepHrs, usablePct, perfMode]);

  const filteredPpg = useMemo(() => {
    if (ppgFilter === 'optimal') return PPG_EXPERIMENTS.filter((e) => e.validPct >= 99);
    if (ppgFilter === 'faults') return PPG_EXPERIMENTS.filter((e) => e.validPct < 99);
    if (ppgFilter === 'lp') return PPG_EXPERIMENTS.filter((e) => e.activeSlots === 1);
    return PPG_EXPERIMENTS;
  }, [ppgFilter]);

  const cursorX = (idx / Math.max(1, FULL_BAND_REPLAY_SAMPLES.length - 1)) * 300;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Simulation Lab"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => navigate({ name: 'hardware_cad' })}
            className="text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer px-1.5 whitespace-nowrap"
            style={{ color: 'var(--brand-sage)' }}
          >
            CAD 3D
          </button>
        }
      />

      {/* Provenance Banner */}
      <div className="card-accent p-3.5 flex items-start gap-2.5">
        <FlaskConical size={16} style={{ color: 'var(--brand-sage)' }} className="shrink-0 mt-0.5" />
        <div className="text-[11.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{SIMULATION_PROVENANCE.label}</strong> ({SIMULATION_PROVENANCE.reconciledDate}) · {SIMULATION_PROVENANCE.notice}
        </div>
      </div>

      {/* 5-Tab Bar */}
      <div className="card-inset flex p-1 rounded-full gap-0.5 overflow-x-auto scroll-clean">
        {(
          [
            { id: 'replay', label: 'Replay' },
            { id: 'power', label: 'Power' },
            { id: 'experiments', label: 'Optical' },
            { id: 'spice', label: 'SPICE' },
            { id: 'pcb', label: 'PCB/FW' },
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
                  layoutId="labTabPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 30 s 9-Component System Replay */}
      {tab === 'replay' && (
        <div className="flex flex-col gap-3">
          <div className="card-surface p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                  9-Sensor Replay · 30 s @ 100 Hz
                </span>
                <div className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  full_band_system_results.csv (150 × 200 ms windows)
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => { setPlaying(false); setIdx(0); }}
                  aria-label="Reset replay"
                  className="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer bg-transparent"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  <RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause replay' : 'Play replay'}
                  className="w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer"
                  style={{ background: 'var(--brand-deep)', color: '#F3EDE3' }}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
                </button>
              </div>
            </div>

            {/* Waveform Plot */}
            <div className="card-inset p-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                <span>MAX86141 Green ADC (19-bit)</span>
                <span className="tabular-nums font-semibold" style={{ color: sample.ppgValidPct > 50 ? 'var(--brand-sage)' : 'var(--brand-terracotta)' }}>
                  t = {sample.t.toFixed(1)} s · {sample.ppgValidPct}% valid
                </span>
              </div>
              <svg viewBox="0 0 300 64" className="w-full h-[64px] overflow-visible">
                {/* Shade LOOSE strap & haptic/sat bands */}
                {FULL_BAND_REPLAY_SAMPLES.map((s, i) => {
                  if (s.fit === 'LOOSE') {
                    return <rect key={i} x={i * (300 / 149) - 1} y={0} width={2.2} height={64} fill="rgba(212,129,99,0.16)" />;
                  }
                  if (s.sat || s.ovf) {
                    return <rect key={i} x={i * (300 / 149) - 1} y={0} width={2.2} height={64} fill="rgba(217,179,130,0.22)" />;
                  }
                  if (s.haptic) {
                    return <rect key={i} x={i * (300 / 149) - 1} y={0} width={2.5} height={64} fill="rgba(166,75,58,0.35)" />;
                  }
                  return null;
                })}
                <polyline fill="none" stroke="var(--brand-sage)" strokeWidth="1.8" points={ppgSpark} />
                <line x1={cursorX} y1={0} x2={cursorX} y2={64} stroke="var(--text-primary)" strokeWidth="1.4" strokeDasharray="2 2" />
              </svg>

              <div className="flex items-center justify-between text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                <span>BMI270 Dynamic Accel (g)</span>
                <span className="tabular-nums capitalize font-semibold">{sample.activity} · {sample.dynAccel.toFixed(3)} g</span>
              </div>
              <svg viewBox="0 0 300 38" className="w-full h-[38px] overflow-visible">
                <polyline fill="none" stroke="var(--dosha-vata)" strokeWidth="1.6" points={accelSpark} />
                <line x1={cursorX} y1={0} x2={cursorX} y2={38} stroke="var(--text-primary)" strokeWidth="1.4" strokeDasharray="2 2" />
              </svg>
            </div>

            <input
              type="range"
              min={0}
              max={FULL_BAND_REPLAY_SAMPLES.length - 1}
              value={idx}
              onChange={(e) => { setPlaying(false); setIdx(Number(e.target.value)); }}
              aria-label="Replay timeline scrubber"
              className="w-full accent-[#6FA287] cursor-pointer"
            />

            {/* Instant Telemetry Readouts */}
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="card-inset p-2.5">
                <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--text-muted)' }}>FSR402 Fit</div>
                <div className="text-[13.5px] font-bold mt-0.5" style={{ color: sample.fit === 'LOOSE' ? 'var(--brand-terracotta)' : 'var(--brand-sage)' }}>
                  {sample.fit}
                </div>
              </div>
              <div className="card-inset p-2.5">
                <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--text-muted)' }}>TMP119 / Air</div>
                <div className="text-[13.5px] font-bold mt-0.5">
                  {state.unitSystem === 'imperial'
                    ? `${((sample.skinC * 9) / 5 + 32).toFixed(1)}°F`
                    : `${sample.skinC.toFixed(1)}°C`}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  SHT45 {state.unitSystem === 'imperial' ? `${((sample.ambC * 9) / 5 + 32).toFixed(1)}°F` : `${sample.ambC.toFixed(1)}°C`} · {sample.rhPct}%
                </div>
              </div>
              <div className="card-inset p-2.5">
                <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--text-muted)' }}>Flags</div>
                <div className="text-[12px] font-bold mt-0.5 truncate" style={{ color: sample.haptic || sample.sat || sample.ovf ? 'var(--brand-terracotta)' : 'var(--brand-sage)' }}>
                  {sample.haptic ? 'HAPTIC BLK' : sample.sat ? 'ALC/SAT' : sample.ovf ? 'FIFO OVF' : 'CLEAN'}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{sample.gyroDps.toFixed(0)} dps</div>
              </div>
            </div>

            <div className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
              Stress trace valid PPG: <strong>{SIMULATION_PROVENANCE.stressTestValidPpgPct}%</strong> ({SIMULATION_PROVENANCE.looseRejectedSamples} loose-strap, {SIMULATION_PROVENANCE.hapticBlankedSamples} haptic-blanked, 200 sun-railed, 83 FIFO overflow samples).
            </div>
          </div>

          {/* Decision Engine 10 s windows */}
          <div className="card-surface p-3.5 flex flex-col gap-2">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              Phase 2 Decision Windows (Fixed Ambiguity)
            </span>
            {DECISION_WINDOWS_PHASE2.map((w) => (
              <div key={w.window} className="card-inset p-2.5 flex items-center justify-between gap-2 text-[11.5px]">
                <div className="min-w-0">
                  <div className="font-bold tabular-nums">{w.window} · {w.activity}</div>
                  <div style={{ color: 'var(--text-muted)' }}>{w.state}</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: 'var(--surface-solid)', color: 'var(--brand-sand)' }}>
                  {w.confidence}
                </span>
              </div>
            ))}
          </div>

          {/* Original Matplotlib Plot Preview */}
          <button
            type="button"
            onClick={() => setZoomImg('/assets/cad/system-dashboard.png')}
            className="card-surface overflow-hidden p-0 border text-left cursor-pointer"
            style={{ borderColor: 'var(--border)' }}
          >
            <img src="/assets/cad/system-dashboard.png" alt="Full band 9-sensor Matplotlib dashboard" className="w-full h-[140px] object-cover bg-[#141A1D]" />
            <div className="p-3 text-[12px] flex items-center justify-between">
              <span className="font-semibold">Full 9-Sensor Python Dashboard</span>
              <span style={{ color: 'var(--brand-sage)' }}>Tap to zoom</span>
            </div>
          </button>
        </div>
      )}

      {/* TAB 2: Power & Battery Budget */}
      {tab === 'power' && (
        <div className="flex flex-col gap-3">
          {/* Interactive Daily Battery Calculator */}
          <div className="card-accent p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
                <BatteryCharging size={14} />
                Interactive Battery Estimator
              </span>
              <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                150 mAh LiPo
              </span>
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[36px] font-bold leading-none">{calcResult.hours}</span>
              <span className="text-[14px] font-semibold" style={{ color: 'var(--brand-sage)' }}>hours ({calcResult.days} days)</span>
              <span className="ml-auto text-[12px] font-semibold" style={{ color: 'var(--text-muted)' }}>{calcResult.avgMa} mA avg</span>
            </div>
            <div className="flex flex-col gap-2 text-[11.5px]">
              <label className="flex flex-col gap-1">
                <div className="flex justify-between"><span>Workout (Green 50 Hz)</span><strong className="tabular-nums">{workoutHrs.toFixed(1)} h/day</strong></div>
                <input type="range" min={0} max={4} step={0.5} value={workoutHrs} onChange={(e) => setWorkoutHrs(Number(e.target.value))} className="accent-[#6FA287]" />
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex justify-between"><span>Sleep mode (14 µA IMU + 10% Green)</span><strong className="tabular-nums">{sleepHrs.toFixed(1)} h/night</strong></div>
                <input type="range" min={4} max={10} step={0.5} value={sleepHrs} onChange={(e) => setSleepHrs(Number(e.target.value))} className="accent-[#6FA287]" />
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex justify-between"><span>Usable cell capacity (aging / cold)</span><strong className="tabular-nums">{usablePct}%</strong></div>
                <input type="range" min={65} max={90} step={5} value={usablePct} onChange={(e) => setUsablePct(Number(e.target.value))} className="accent-[#D9B382]" />
              </label>
              <button
                type="button"
                onClick={() => setPerfMode((v) => !v)}
                className="btn-outline-sage text-[11.5px] min-h-[34px] py-1"
              >
                Daytime mode: {perfMode ? 'Continuous 3-LED 100 Hz' : 'Daily 25 Hz (20% duty)'}
              </button>
            </div>
            <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
              PMIC efficiency-corrected estimate (TPS62740 88% buck, TPS61099 82% boost). Must verify on Nordic PPK2.
            </div>
          </div>

          {/* 3-LED Current Share Breakdown */}
          <div className="card-surface p-4 flex flex-col gap-2.5">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              3-LED 100 Hz Rail Breakdown (1.7255 mA @ 3.7 V)
            </span>
            {POWER_BREAKDOWN_3LED.map((row) => (
              <div key={row.subsystem} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11.5px] tabular-nums">
                  <span className="font-semibold truncate">{row.subsystem}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{row.batMa.toFixed(3)} mA ({row.sharePct}%)</span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
                  <div className="h-full rounded-full" style={{ width: `${row.sharePct}%`, background: row.color }} />
                </div>
              </div>
            ))}
          </div>

          {/* All 7 Verified Operating Profiles */}
          <div className="card-surface p-3.5 flex flex-col gap-2">
            <span className="label-caps">All 7 Phase 2 Operating Profiles</span>
            {POWER_SCENARIOS.map((p) => (
              <div key={p.profile} className="card-inset p-3 flex items-center justify-between gap-2 tabular-nums">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold truncate">{p.label}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {p.meanBatMa.toFixed(3)} mA · Peak {p.peakBatMa} mA · {p.bleKbpsPeak} kbps BLE
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[15px] font-bold" style={{ color: 'var(--brand-sage)' }}>{p.estRuntimeHours.toFixed(1)} h</div>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>{p.estRuntimeDays.toFixed(1)} d</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Optical & BLE Blackout Experiments */}
      {tab === 'experiments' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All (11)' },
                { id: 'optimal', label: 'Valid ≥99%' },
                { id: 'faults', label: 'Faults' },
                { id: 'lp', label: 'Low-Power' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPpgFilter(f.id)}
                className="px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer"
                style={{
                  background: ppgFilter === f.id ? 'var(--brand-deep)' : 'var(--surface-inset)',
                  borderColor: 'transparent',
                  color: ppgFilter === f.id ? '#F3EDE3' : 'var(--text-muted)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {filteredPpg.map((e) => {
              const good = e.validPct >= 99;
              return (
                <div key={e.scenario} className="card-surface p-3.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold">{e.label}</span>
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0"
                      style={{
                        background: good ? 'var(--brand-green-bg)' : 'var(--brand-pitta-bg)',
                        color: good ? 'var(--brand-sage)' : 'var(--brand-terracotta)',
                      }}
                    >
                      {e.validPct.toFixed(1)}% valid
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    <span>LED: {e.avgLedMa.toFixed(3)} mA</span>
                    <span>SNR: {e.opticalSnrDb.toFixed(1)} dB</span>
                    {e.alcRailedPct > 0 && <span style={{ color: 'var(--brand-terracotta)' }}>ALC rail: {e.alcRailedPct}%</span>}
                    {e.looseRejectedPct > 0 && <span style={{ color: 'var(--brand-sand)' }}>Loose: {e.looseRejectedPct}%</span>}
                  </div>
                  <div className="text-[11.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>{e.takeaway}</div>
                </div>
              );
            })}
          </div>

          {/* BLE Blackout & Replay Ring Experiments */}
          <div className="card-surface p-4 flex flex-col gap-2.5">
            <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
              <Radio size={14} />
              BLE 2M PHY Outage &amp; 128-Frame Replay Ring
            </span>
            {BLE_RELIABILITY_EXPERIMENTS.map((b) => (
              <div key={b.scenario} className="card-inset p-2.5 flex items-center justify-between gap-2 text-[11.5px] tabular-nums">
                <div className="min-w-0">
                  <div className="font-bold truncate">{b.label}</div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    Ring peak {b.maxTxRingUsedFrames}/{b.txRingCapacityFrames} · Airtime {b.bleAirtimePct}%
                  </div>
                </div>
                <span
                  className="text-[11px] font-bold shrink-0"
                  style={{ color: b.packetLossPct === 0 ? 'var(--brand-sage)' : 'var(--brand-terracotta)' }}
                >
                  {b.packetLossPct.toFixed(2)}% loss
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LTspice 24.1 & 9 Sensor Behavioral Models */}
      {tab === 'spice' && (
        <div className="flex flex-col gap-3">
          <div className="label-caps px-1 flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
            <Zap size={13} />
            {SIMULATION_PROVENANCE.ltspiceTool} (6/6 Clean Logs)
          </div>
          {LTSPICE_CIRCUITS.map((c) => (
            <div key={c.id} className="card-surface p-3.5 flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-bold">{c.title}</div>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>{c.netlist} · {c.rows.toLocaleString()} pts</div>
                </div>
                <CheckCircle2 size={15} style={{ color: 'var(--brand-sage)' }} className="shrink-0 mt-0.5" />
              </div>
              <div className="card-inset px-2.5 py-2 flex items-center justify-between text-[12px] tabular-nums">
                <span style={{ color: 'var(--text-muted)' }}>{c.keyMetricLabel}</span>
                <strong style={{ color: 'var(--brand-sand)' }}>{c.keyMetricValue}</strong>
              </div>
              <div className="text-[11.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>{c.note}</div>
            </div>
          ))}

          <div className="label-caps px-1 pt-1 flex items-center gap-1.5">
            <Activity size={13} style={{ color: 'var(--brand-sage)' }} />
            9 Component Physics Models
          </div>
          {SENSOR_SIM_CARDS.map((s) => (
            <div key={s.id} className="card-surface p-3.5 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-bold">{s.name}</span>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                  style={{
                    background: s.status === 'Active Sim' ? 'var(--brand-green-bg)' : 'var(--brand-pitta-bg)',
                    color: s.status === 'Active Sim' ? 'var(--brand-sage)' : 'var(--brand-terracotta)',
                  }}
                >
                  {s.status}
                </span>
              </div>
              <div className="text-[11.5px] font-semibold" style={{ color: 'var(--brand-sand)' }}>{s.mpn}</div>
              <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--text-primary)' }}>{s.primaryMetric}</div>
              <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>{s.secondaryMetric}</div>
              <div className="text-[10.5px] pt-0.5 italic" style={{ color: 'var(--text-muted)' }}>{s.caveat}</div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: KiCad Rev2.0 PCB & Zephyr 4.5 Firmware */}
      {tab === 'pcb' && (
        <div className="flex flex-col gap-3">
          {/* Interactive PCB SVG Preview */}
          <button
            type="button"
            onClick={() => setZoomImg('/assets/cad/fitness-band-pcb.svg?v=rev2')}
            className="card-surface overflow-hidden p-0 border text-left cursor-pointer"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="bg-[#12181B] p-2">
              <img src="/assets/cad/fitness-band-pcb.svg?v=rev2" alt="KiCad 9.0.4 Rev2.0 4-layer HDI PCB layout" className="w-full h-[170px] object-contain" />
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[13.5px] font-bold">KiCad 9.0.4 · 44 × 26 mm 4L HDI</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{KICAD_REV2_SUMMARY.hdiRules}</div>
              </div>
              <span className="text-[11px] font-semibold shrink-0" style={{ color: 'var(--brand-sage)' }}>Zoom</span>
            </div>
          </button>

          {/* ERC / DRC / Parity / Fab Tiles */}
          <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
            {[
              { label: 'ERC', val: KICAD_REV2_SUMMARY.ercViolations },
              { label: 'DRC', val: KICAD_REV2_SUMMARY.drcViolations },
              { label: 'Unconn.', val: KICAD_REV2_SUMMARY.unconnectedItems },
              { label: 'Parity', val: KICAD_REV2_SUMMARY.parityIssues },
            ].map((k) => (
              <div key={k.label} className="card-surface p-2.5">
                <div className="text-[20px] font-bold" style={{ color: 'var(--brand-sage)' }}>{k.val}</div>
                <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
              </div>
            ))}
          </div>

          <div className="card-surface p-3.5 flex flex-col gap-1.5 text-[12px]">
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>BOM Export</span><strong className="tabular-nums">{KICAD_REV2_SUMMARY.bomPopulated} populated · {KICAD_REV2_SUMMARY.bomDnp} DNP ({KICAD_REV2_SUMMARY.bomTotal} total)</strong></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Fab Package</span><strong className="tabular-nums">{KICAD_REV2_SUMMARY.gerberLayers} Gerbers · {KICAD_REV2_SUMMARY.drillFiles} Drill · CPL</strong></div>
            <div className="text-[11px] pt-1 flex items-center gap-1.5" style={{ color: 'var(--brand-sand)' }}>
              <ShieldAlert size={13} className="shrink-0" />
              <span>{KICAD_REV2_SUMMARY.purchaseHold}</span>
            </div>
          </div>

          {/* Zephyr 4.5 ARM Cortex-M4F Footprint */}
          <div className="card-surface p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Cpu size={15} style={{ color: 'var(--brand-sage)' }} />
              <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                {FIRMWARE_BUILD_SUMMARY.framework} · {FIRMWARE_BUILD_SUMMARY.board}
              </span>
            </div>
            {[
              { label: 'Flash (1 MB)', used: FIRMWARE_BUILD_SUMMARY.flashUsedBytes, pct: FIRMWARE_BUILD_SUMMARY.flashPct, color: 'var(--brand-sage)' },
              { label: 'RAM (256 KB)', used: FIRMWARE_BUILD_SUMMARY.ramUsedBytes, pct: FIRMWARE_BUILD_SUMMARY.ramPct, color: 'var(--dosha-vata)' },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col gap-1 text-[12px] tabular-nums">
                <div className="flex justify-between">
                  <span className="font-semibold">{bar.label}</span>
                  <span>{bar.used.toLocaleString()} B ({bar.pct}%)</span>
                </div>
                <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
                  <div className="h-full rounded-full" style={{ width: `${bar.pct}%`, background: bar.color }} />
                </div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
              <div className="card-inset p-2.5"><strong>SIL Verified:</strong> {SIMULATION_PROVENANCE.silFramesVerified} frames (0 err)</div>
              <div className="card-inset p-2.5"><strong>Replay Ring:</strong> {FIRMWARE_BUILD_SUMMARY.replayRingFrames} slots (~8 KB)</div>
              <div className="card-inset p-2.5"><strong>Low-Bat Shed:</strong> &lt; {FIRMWARE_BUILD_SUMMARY.lowBatShedMv} mV</div>
              <div className="card-inset p-2.5"><strong>Safety Guard:</strong> AD5940 locked off</div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {zoomImg && (
        <div
          className="absolute inset-0 z-50 bg-black/92 flex items-center justify-center p-3"
          onClick={() => setZoomImg(null)}
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => setZoomImg(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center bg-white/15 border-0 text-white cursor-pointer"
          >
            <X size={20} />
          </button>
          <img src={zoomImg} alt="Engineering diagram preview" className="max-w-full max-h-[85%] object-contain rounded-xl bg-[#12181B]" />
        </div>
      )}
    </div>
  );
};
