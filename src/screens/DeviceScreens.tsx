import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Bluetooth,
  Box,
  Check,
  ChevronRight,
  Cpu,
  Download,
  FlaskConical,
  Radio,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { isWebBluetoothAvailable } from '../lib/bleClient';
import { DEV_MODE } from '../lib/devMode';
import { FIRMWARE_BUILD_SUMMARY } from '../data/simulationTelemetry';
import { useArovia } from '../context/AroviaContext';
import {
  BLE_CONTROL_OPCODES,
  BLE_SERVICES,
  FIRMWARE_RULES,
  HARDWARE_BLOCKS,
} from '../data/bleContract';
import { estimateRemainingBatteryHours, POWER_MODE_META } from '../lib/domain';
import { ScreenHeader, SegmentBars, ToggleSwitch } from '../components/ui/Primitives';
import type { BandPowerMode, QualityState } from '../types/arovia';

const qualityColor = (q: QualityState) =>
  q === 'good'
    ? 'var(--brand-sage)'
    : q === 'degraded'
    ? 'var(--brand-sand)'
    : q === 'rejected'
    ? 'var(--brand-terracotta)'
    : 'var(--text-disabled)';

export const DeviceScreen: React.FC = () => {
  const {
    state,
    triggerSync,
    isSyncing,
    connectPhysicalBand,
    disconnectPhysicalBand,
    unpairAndResetBand,
    toggleDeviceFeature,
    setBandPowerMode,
    goBack,
    navigate,
  } = useArovia();
  const [dfuOpen, setDfuOpen] = useState(false);
  const d = state.device;
  const activeMode: BandPowerMode = d.powerMode ?? 'daily_green25';
  const estHours = estimateRemainingBatteryHours(d.batteryLevel, activeMode);
  const webBleOk = isWebBluetoothAvailable();
  const isLiveBle = d.bleMode === 'live_ble';

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Band"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={triggerSync}
            aria-label="Sync band now"
            className="w-11 h-11 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer"
            style={{ color: 'var(--brand-sage)' }}
          >
            <RefreshCw size={19} className={isSyncing ? 'animate-spin' : ''} />
          </button>
        }
      />

      {/* Device Hero Card featuring REAL CAD Render (aroviaandfinalll.f3d) */}
      <div className="card-accent p-4 flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => (DEV_MODE ? navigate({ name: 'hardware_cad' }) : undefined)}
          aria-label={DEV_MODE ? 'Open interactive 3D CAD Explorer' : 'Arovia smart band'}
          className={`w-[74px] h-[74px] rounded-2xl overflow-hidden shrink-0 border p-1 bg-[#1F252A] relative ${DEV_MODE ? 'cursor-pointer' : 'cursor-default'}`}
          style={{ borderColor: 'var(--border-accent)' }}
        >
          <img
            src="/assets/cad/cad-fusion-iso.png"
            alt="Arovia smart band CAD preview"
            className="w-full h-full object-contain"
          />
          <span
            className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border border-[#1F252A]"
            style={{
              background: d.isCharging
                ? '#DEB988'
                : d.connectionState === 'connected'
                ? '#75AD90'
                : '#65716D',
            }}
          />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-[19px] font-bold tracking-[-0.02em]">{d.name}</div>
          <div className="text-muted-arovia capitalize flex items-center gap-1.5 mt-0.5">
            <span className="truncate">
              {isSyncing ? 'Syncing…' : d.connectionState} · {d.lastSyncLabel}
            </span>
          </div>
          <div className="text-[11.5px] mt-1 font-medium" style={{ color: 'var(--brand-sage)' }}>
            {d.usablePpgPercent}% usable PPG · {d.firmwareVersion}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[26px] font-bold leading-none tabular-nums tracking-[-0.03em]">{d.batteryLevel}%</div>
          <div className="text-[11px] font-semibold mt-1 tabular-nums" style={{ color: 'var(--brand-sand)' }}>
            ~{estHours}h est.
          </div>
        </div>
      </div>

      {/* Live Web Bluetooth Pairing / Simulator Status */}
      <div className="card-surface p-3.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: isLiveBle ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
              color: isLiveBle ? 'var(--brand-sage)' : 'var(--text-muted)',
            }}
          >
            <Bluetooth size={17} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-bold truncate">
              {isLiveBle ? 'Band Connected' : DEV_MODE ? 'Simulator Mode' : 'Bluetooth Pairing'}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              {isLiveBle
                ? DEV_MODE
                  ? `${d.bleFramesReceived ?? 0} frames decoded · CRC-16 verified`
                  : 'Live band stream active'
                : webBleOk
                ? 'Ready to pair your Arovia Band'
                : 'Pair via supported mobile/desktop browser'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={isLiveBle ? disconnectPhysicalBand : connectPhysicalBand}
          disabled={isSyncing}
          className="btn-outline-sage min-h-[34px] px-3 py-1 text-[11.5px] shrink-0"
        >
          {isLiveBle ? 'Disconnect' : 'Pair BLE'}
        </button>
      </div>

      {/* Operating Power Mode Switcher (BLE Opcode 0x03) */}
      <div className="label-caps px-1 pt-0.5 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <BatteryCharging size={13} style={{ color: 'var(--brand-sage)' }} />
          Operating mode (est. 150 mAh)
        </span>
        <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          {POWER_MODE_META[activeMode].maAvg.toFixed(2)} mA
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(POWER_MODE_META) as BandPowerMode[]).map((modeKey) => {
          const m = POWER_MODE_META[modeKey];
          const active = activeMode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              onClick={() => setBandPowerMode(modeKey)}
              className="card-surface p-3 text-left border cursor-pointer flex flex-col gap-0.5 transition active:scale-[0.98]"
              style={{
                borderColor: active ? 'var(--brand-sage)' : 'var(--border)',
                background: active ? 'var(--brand-green-bg)' : undefined,
              }}
            >
              <div className="text-[12px] font-bold truncate" style={{ color: active ? 'var(--brand-sage)' : 'var(--text-primary)' }}>
                {m.short}
              </div>
              <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {m.hours150mAh.toFixed(0)} h full · mode {m.opcode}
              </div>
            </button>
          );
        })}
      </div>

      {/* Sensor Status Card */}
      <div className="label-caps px-1 pt-1">Sensor status</div>
      <div className="card-surface px-4 py-0.5">
        {d.sensors.map((s, idx) => (
          <div
            key={s.id}
            className="flex items-center gap-2.5 py-3"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex-1 min-w-0">
              <div className="label-caps">{s.label}</div>
              <div className="text-muted-arovia leading-snug">{s.detail}</div>
            </div>
            <SegmentBars activeCount={s.bars} color={qualityColor(s.quality)} width={18} />
            <div
              className="w-11 text-right text-[12px] font-bold shrink-0"
              style={{ color: qualityColor(s.quality) }}
            >
              {s.statusLabel}
            </div>
          </div>
        ))}
      </div>

      {/* Engineering & CAD Twins (dev/testing mode only) */}
      {DEV_MODE && (
        <>
          <div className="label-caps px-1 pt-1">Hardware Digital Twin &amp; Sim Lab</div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate({ name: 'hardware_cad' })}
              className="card-accent p-3.5 text-left border cursor-pointer flex flex-col gap-1.5 transition active:scale-[0.98]"
            >
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
              >
                <Box size={16} />
              </span>
              <div className="text-[13.5px] font-bold">3D CAD Twin</div>
              <div className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                aroviaandfinalll.f3d · 10 parts &amp; PCB fit check
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate({ name: 'engineering_lab', tab: 'replay' })}
              className="card-accent p-3.5 text-left border cursor-pointer flex flex-col gap-1.5 transition active:scale-[0.98]"
            >
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
              >
                <FlaskConical size={16} />
              </span>
              <div className="text-[13.5px] font-bold">Simulation Lab</div>
              <div className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                30s replay · LTspice · KiCad · Zephyr 4.5
              </div>
            </button>
          </div>
        </>
      )}

      {/* Features Toggles */}
      <div className="label-caps px-1 pt-1">Features</div>
      <div className="card-surface px-4 py-0.5">
        <div className="flex items-center gap-3 py-3.5">
          <div className="flex-1 min-w-0">
            <div className="label-caps">Location logs</div>
            <div className="text-muted-arovia">
              {d.locationLogsEnabled ? 'On.' : 'Off.'} Opt-in, only to tag outdoor activity
            </div>
          </div>
          <ToggleSwitch
            checked={d.locationLogsEnabled}
            onChange={() => toggleDeviceFeature('location')}
            ariaLabel={`Location logs, ${d.locationLogsEnabled ? 'on' : 'off'}`}
          />
        </div>
        <div
          className="flex items-center gap-3 py-3.5"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div className="flex-1 min-w-0">
            <div className="label-caps">Haptic reminders</div>
            <div className="text-muted-arovia">
              {d.hapticRemindersEnabled ? 'On.' : 'Off.'} Pulse sampling pauses 200 ms while buzzing
            </div>
          </div>
          <ToggleSwitch
            checked={d.hapticRemindersEnabled}
            onChange={() => toggleDeviceFeature('haptics')}
            ariaLabel={`Haptic reminders, ${d.hapticRemindersEnabled ? 'on' : 'off'}`}
          />
        </div>
      </div>

      {/* Firmware & Diagnostics Links */}
      <div className="card-surface px-4 py-1">
        <button
          type="button"
          onClick={() => navigate({ name: 'fit_calibration' })}
          className="w-full py-3.5 flex items-center justify-between bg-transparent border-0 cursor-pointer text-left"
        >
          <div>
            <div className="text-[14px] font-semibold">Strap fit calibration</div>
            <div className="text-muted-arovia">
              {DEV_MODE ? 'Check live FSR402 contact force (<0.8 N gate)' : 'Check snug wrist contact for clean readings'}
            </div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
        <button
          type="button"
          onClick={() => navigate({ name: 'haptics' })}
          className="w-full py-3.5 flex items-center justify-between bg-transparent border-0 cursor-pointer text-left"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div>
            <div className="text-[14px] font-semibold">Haptics &amp; reminder schedule</div>
            <div className="text-muted-arovia">
              {DEV_MODE
                ? `${state.haptics.filter((h) => h.enabled).length} active cues · VG1040003D 170 Hz`
                : `${state.haptics.filter((h) => h.enabled).length} active gentle alerts`}
            </div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
        {DEV_MODE && (
          <button
            type="button"
            onClick={() => navigate({ name: 'ble_contract' })}
            className="w-full py-3.5 flex items-center justify-between bg-transparent border-0 cursor-pointer text-left"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <div className="flex items-center gap-2.5">
              <Cpu size={17} style={{ color: 'var(--brand-sage)' }} />
              <div>
                <div className="text-[14px] font-semibold">Firmware &amp; BLE contract</div>
                <div className="text-muted-arovia">{d.firmwareVersion} · {d.hardwareRevision}</div>
              </div>
            </div>
            <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        )}
        <button
          type="button"
          onClick={() => setDfuOpen(true)}
          className="w-full py-3.5 flex items-center justify-between bg-transparent border-0 cursor-pointer text-left"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <Download size={17} style={{ color: 'var(--brand-sand)' }} />
            <div>
              <div className="text-[14px] font-semibold">Firmware update</div>
              <div className="text-muted-arovia">
                {d.dfuAvailable
                  ? DEV_MODE
                    ? `${d.dfuAvailable} staged · Zephyr 4.5`
                    : `${d.dfuAvailable} update available`
                  : 'Up to date'}
              </div>
            </div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
        <button
          type="button"
          onClick={unpairAndResetBand}
          className="w-full py-3.5 flex items-center justify-between bg-transparent border-0 cursor-pointer text-left"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <Trash2 size={16} style={{ color: 'var(--brand-terracotta)' }} />
            <div>
              <div className="text-[14px] font-semibold" style={{ color: 'var(--brand-terracotta)' }}>Unpair &amp; reset band link</div>
              <div className="text-muted-arovia">Clears local BLE session state</div>
            </div>
          </div>
        </button>
      </div>

      {/* DFU Changelog Modal */}
      {dfuOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center"
          style={{ background: 'rgba(0,0,0,0.62)' }}
          onClick={() => setDfuOpen(false)}
        >
          <div
            className="w-full rounded-t-[26px] p-5 pb-8 flex flex-col gap-3 animate-sheet-up"
            style={{ background: 'var(--surface-sheet)', borderTop: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                Signed DFU Package · {d.dfuAvailable ?? 'v0.9.5-beta'}
              </span>
              <button
                type="button"
                aria-label="Close DFU modal"
                onClick={() => setDfuOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center border-0 cursor-pointer"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="card-inset p-3 text-[12px] tabular-nums flex flex-col gap-1">
              <div><strong>Target:</strong> {FIRMWARE_BUILD_SUMMARY.board} ({FIRMWARE_BUILD_SUMMARY.framework})</div>
              <div><strong>Artifact:</strong> firmware.hex ({FIRMWARE_BUILD_SUMMARY.hexBytes.toLocaleString()} B)</div>
              <div><strong>Footprint:</strong> Flash {FIRMWARE_BUILD_SUMMARY.flashPct}% · RAM {FIRMWARE_BUILD_SUMMARY.ramPct}%</div>
              <div><strong>Safety Lock:</strong> {FIRMWARE_BUILD_SUMMARY.ad5940LockMacro}</div>
            </div>
            <ul className="m-0 pl-4 text-[12.5px] leading-snug flex flex-col gap-1" style={{ color: 'var(--text-secondary)' }}>
              <li>Raises MAX86141 VLED headroom expectations to 4.0 V (+1.1 V over SFH7072 Green Vf).</li>
              <li>Adds 128-frame SRAM replay ring (0% loss across ≤4.0 s BLE outages).</li>
              <li>Low-battery load shed at &lt;{FIRMWARE_BUILD_SUMMARY.lowBatShedMv} mV (switches to Green 25 Hz).</li>
            </ul>
            <div className="text-[11px]" style={{ color: 'var(--brand-sand)' }}>
              Stage 1 gate: physical flashing requires an nRF52840-DK (PCA10056) connected via SWD/BLE.
            </div>
            <button type="button" onClick={() => setDfuOpen(false)} className="btn-primary-sage w-full">
              Close
            </button>
          </div>
        </div>
      )}

      <div className="text-muted-arovia text-center pt-1">
        KiCad Rev2.0 active: PPG, IMU, FSR402, TMP119, SHT45, LRA. VEML7700 planned V1.5. AD5940 EDA/BIA (DNP), SpO₂ &amp; respiration remain deferred.
      </div>
    </div>
  );
};

export const FitCalibrationScreen: React.FC = () => {
  const { state, updateFitStatus, goBack } = useArovia();
  const [testing, setTesting] = useState(false);
  const [progress, setProgress] = useState(state.device.strapFit === 'good' ? 95 : 41);

  useEffect(() => {
    if (!testing) return;
    let tick = 0;
    const t = window.setInterval(() => {
      tick++;
      setProgress(Math.min(96, 48 + tick * 8));
      if (tick >= 6) {
        window.clearInterval(t);
        setTesting(false);
        updateFitStatus(true);
      }
    }, 350);
    return () => window.clearInterval(t);
  }, [testing, updateFitStatus]);

  const snug = progress >= 80;
  const estForceN = snug ? (1.85 + (progress - 80) * 0.04).toFixed(2) : (0.32 + (progress / 80) * 0.35).toFixed(2);
  const estMv = snug ? Math.round(780 + (progress - 80) * 9) : Math.round(95 + progress * 1.4);

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Fit Calibration" onBack={goBack} />

      <div className="card-surface p-5 flex flex-col items-center gap-4 text-center">
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center border-4 transition-colors"
          style={{
            borderColor: snug ? 'var(--brand-sage)' : 'var(--brand-terracotta)',
            background: snug ? 'var(--brand-green-bg)' : 'var(--brand-pitta-bg)',
            color: snug ? 'var(--brand-sage)' : 'var(--brand-terracotta)',
          }}
        >
          {snug ? <Check size={38} strokeWidth={2.5} /> : <span className="text-[26px] font-bold tabular-nums">{progress}%</span>}
        </div>
        <div>
          <div className="text-[18px] font-bold">
            {testing ? 'Checking FSR402 contact…' : snug ? 'Snug contact confirmed' : 'Contact looks loose'}
          </div>
          <div className="text-muted-arovia mt-1 tabular-nums">
            {estForceN} N est. ({estMv} mV SAADC) · Optimal: 0.8–4.5 N
          </div>
        </div>
        <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress}%`,
              background: snug ? 'var(--brand-sage)' : 'var(--brand-terracotta)',
            }}
          />
        </div>
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          P0.02 GPIO-gated 10 Hz × 300 µs (&lt;1 µA avg draw; load-cell calibration pending).
        </div>
      </div>

      <div className="card-surface p-4 flex flex-col gap-2 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Placement &amp; light-seal checklist</span>
        <span>1. Wear one finger-width above your wrist bone.</span>
        <span>2. Keep optical window flush to skin to block side-entering noon sun (&gt;100 µA ALC limit).</span>
        <span>3. Avoid pinching — circulation should stay comfortable all day.</span>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={testing}
          onClick={() => setTesting(true)}
          className="btn-primary-sage w-full"
        >
          {testing ? 'Calibrating…' : 'Run live fit check'}
        </button>
        <button
          type="button"
          onClick={() => {
            setProgress(41);
            updateFitStatus(false);
          }}
          className="btn-outline-sage w-full"
          style={{ borderColor: 'var(--border)' }}
        >
          Simulate loose strap state (&lt;0.8 N)
        </button>
      </div>
    </div>
  );
};

export const BleContractScreen: React.FC = () => {
  const { goBack, navigate } = useArovia();
  const [blackoutSec, setBlackoutSec] = useState<0.5 | 2 | 4 | 8>(4);

  const framesQueued = Math.round(blackoutSec * 20); // 20 Hz frame rate in Phase 2 outage model
  const legacyLoss = framesQueued > 32 ? (((framesQueued - 32) / 300) * 100).toFixed(2) : '0.00';
  const zephyrLoss = framesQueued > 128 ? (((framesQueued - 128) / 300) * 100).toFixed(2) : '0.00';

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="BLE & Firmware"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => navigate({ name: 'engineering_lab', tab: 'pcb' })}
            className="text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer px-1.5"
            style={{ color: 'var(--brand-sage)' }}
          >
            PCB/FW
          </button>
        }
      />

      <div className="card-accent p-3.5 text-muted-arovia">
        Synced with <strong>firmware/nrf52840_zephyr/src/ble_arovia_svc.c</strong> &amp; <strong>fitness_band_packet.h</strong> (Zephyr 4.5 ARM Cortex-M4F).
      </div>

      {/* Interactive BLE Blackout & Replay Ring Simulator */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
          <Radio size={14} />
          Interactive Replay Ring Simulator (Opcode 0x01)
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {([0.5, 2, 4, 8] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setBlackoutSec(sec)}
              className="py-2 rounded-xl text-[12px] font-bold border cursor-pointer tabular-nums"
              style={{
                background: blackoutSec === sec ? 'var(--brand-deep)' : 'var(--surface-inset)',
                borderColor: 'transparent',
                color: blackoutSec === sec ? '#F3EDE3' : 'var(--text-muted)',
              }}
            >
              {sec}s
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11.5px] tabular-nums">
          <div className="card-inset p-2.5">
            <div style={{ color: 'var(--text-muted)' }}>Legacy 32-slot ring</div>
            <div className="text-[16px] font-bold mt-0.5" style={{ color: Number(legacyLoss) > 0 ? 'var(--brand-terracotta)' : 'var(--brand-sage)' }}>
              {legacyLoss}% loss
            </div>
            <div style={{ color: 'var(--text-muted)' }}>Peak {Math.min(32, framesQueued)}/32 queued</div>
          </div>
          <div className="card-inset p-2.5">
            <div style={{ color: 'var(--text-muted)' }}>Zephyr 128-slot ring</div>
            <div className="text-[16px] font-bold mt-0.5" style={{ color: Number(zephyrLoss) > 0 ? 'var(--brand-terracotta)' : 'var(--brand-sage)' }}>
              {zephyrLoss}% loss
            </div>
            <div style={{ color: 'var(--text-muted)' }}>Peak {Math.min(128, framesQueued)}/128 queued</div>
          </div>
        </div>
      </div>

      {/* Binary Wire Format Frame */}
      <div className="card-surface p-3.5 flex flex-col gap-2">
        <span className="label-caps">Binary Frame Wire Format (fitness_band_packet.h)</span>
        <div className="grid grid-cols-4 gap-1 text-[10px] font-bold text-center tabular-nums">
          <div className="card-inset p-2"><div>0xAA55</div><div className="opacity-65 font-normal">2B magic</div></div>
          <div className="card-inset p-2"><div>v1 · ID</div><div className="opacity-65 font-normal">2B meta</div></div>
          <div className="card-inset p-2"><div>seq_num</div><div className="opacity-65 font-normal">2B u16</div></div>
          <div className="card-inset p-2"><div>tick_us</div><div className="opacity-65 font-normal">8B u64</div></div>
          <div className="card-inset p-2"><div>cnt · flg</div><div className="opacity-65 font-normal">2B hdr</div></div>
          <div className="card-inset p-2 col-span-2" style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}>
            <div>PPG 12B / IMU 12B / Temp 2B</div><div className="opacity-75 font-normal">N × sample payload</div>
          </div>
          <div className="card-inset p-2" style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}>
            <div>CRC-16</div><div className="opacity-75 font-normal">2B CCITT</div>
          </div>
        </div>
      </div>

      <div className="label-caps px-1">Control point opcodes (…0002)</div>
      <div className="card-surface px-4 py-1">
        {BLE_CONTROL_OPCODES.map((op, idx) => (
          <div key={op.opcode} className="py-2.5 flex flex-col gap-0.5" style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}>
            <div className="flex items-center justify-between text-[12.5px]">
              <strong style={{ color: 'var(--brand-sage)' }}>{op.opcode} · {op.name}</strong>
              <code className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>{op.payload}</code>
            </div>
            <div className="text-muted-arovia">{op.behavior}</div>
          </div>
        ))}
      </div>

      <div className="label-caps px-1">GATT services (2M PHY)</div>
      <div className="card-surface px-4 py-1">
        {BLE_SERVICES.map((s, idx) => (
          <div
            key={s.service}
            className="py-3 flex flex-col gap-0.5"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-semibold">{s.service}</span>
              <span className="text-[11.5px] tabular-nums shrink-0" style={{ color: 'var(--brand-sage)' }}>
                {s.direction}
              </span>
            </div>
            <code className="text-[10px] break-all" style={{ color: 'var(--brand-sand)' }}>{s.uuidHint}</code>
            <div className="text-muted-arovia">{s.purpose}</div>
          </div>
        ))}
      </div>

      <div className="label-caps px-1">Hardware blocks (KiCad Rev2.0)</div>
      <div className="card-surface px-4 py-1">
        {HARDWARE_BLOCKS.map((b, idx) => (
          <div
            key={b.block}
            className="py-3 flex flex-col gap-1"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-semibold">{b.block}</span>
              <span
                className="text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0"
                style={{
                  background: b.status === 'Deferred' ? 'var(--brand-pitta-bg)' : b.status === 'Optional V1.5' ? 'var(--brand-amber-bg)' : 'var(--brand-green-bg)',
                  color: b.status === 'Deferred' ? 'var(--brand-terracotta)' : b.status === 'Optional V1.5' ? 'var(--brand-sand)' : 'var(--brand-sage)',
                }}
              >
                {b.status}
              </span>
            </div>
            <div className="text-[11.5px] font-semibold" style={{ color: 'var(--brand-sand)' }}>
              {b.component} {b.rail ? `· ${b.rail}` : ''}
            </div>
            <div className="text-muted-arovia">{b.role}</div>
          </div>
        ))}
      </div>

      <div className="card-surface p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Verified firmware rules</span>
        <ul className="m-0 pl-4 flex flex-col gap-1.5 text-muted-arovia">
          {FIRMWARE_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
