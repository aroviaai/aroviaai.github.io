// AUTO-GENERATED from verified FitnessBand/ Phase 2 simulation outputs & aroviaandfinalll.f3d CAD metadata.
// All metrics are SYNTHETIC / ESTIMATED / SIMULATED — NOT physically validated on human skin or fabricated PCBs.

export interface PpgExperimentRow {
  scenario: string;
  label: string;
  samples: number;
  fsHz: number;
  activeSlots: number;
  ledGreenMa: number;
  validPct: number;
  looseRejectedPct: number;
  alcRailedPct: number;
  adcSatPct: number;
  fifoOverflowPct: number;
  hapticBlankedPct: number;
  avgLedMa: number;
  acDcModulationPct: number;
  opticalSnrDb: number;
  takeaway: string;
}

export interface PowerScenarioRow {
  profile: string;
  label: string;
  shortLabel: string;
  ppgSlots: number;
  ppgFsHz: number;
  ppgDuty: number;
  imuLpMode: boolean;
  bleDbm: number;
  mean1v8Ma: number;
  batEq1v8Ma: number;
  batEqVledMa: number;
  meanBatMa: number;
  peakBatMa: number;
  estRuntimeHours: number;
  estRuntimeDays: number;
  bleKbpsPeak: number;
}

export interface BleReliabilityRow {
  scenario: string;
  label: string;
  blackoutDurationS: number;
  txRingCapacityFrames: number;
  packetLossPct: number;
  maxTxRingUsedFrames: number;
  bleAirtimePct: number;
}

export interface ReplaySample {
  t: number;
  activity: string;
  fit: string;
  ppgAdc: number;
  sat: boolean;
  ovf: boolean;
  haptic: boolean;
  dynAccel: number;
  gyroDps: number;
  skinC: number;
  ambC: number;
  rhPct: number;
  sysMa: number;
  ppgValidPct: number;
}

export interface LtspiceCircuitSummary {
  id: string;
  title: string;
  netlist: string;
  rows: number;
  keyMetricLabel: string;
  keyMetricValue: string;
  measurements: Record<string, number>;
  note: string;
}

export interface SensorSimCard {
  id: string;
  name: string;
  mpn: string;
  role: string;
  status: 'Active Sim' | 'DNP / Deferred';
  primaryMetric: string;
  secondaryMetric: string;
  caveat: string;
}

export const SIMULATION_PROVENANCE = {
  label: 'Phase 2 Verified (Simulation Only)',
  reconciledDate: '2026-12-15',
  ltspiceTool: "LTspice 24.1.10",
  kicadTool: 'KiCad 9.0.4 (4L HDI)',
  zephyrBoard: "nrf52840dk/nrf52840",
  zephyrFramework: "Zephyr RTOS 4.5.0",
  gccVersion: "arm-none-eabi-gcc 14.2.1 (PlatformIO 1.140201.0)",
  silFramesVerified: 528,
  silBinaryBytes: 16616,
  totalSamples100Hz: 3000,
  stressTestValidPpgPct: 48.6,
  looseRejectedSamples: 1230,
  hapticBlankedSamples: 30,
  baselineRuntimeHours: 73.89,
  notice: 'All values come from Python physics models, LTspice 24.1.10, KiCad 9.0.4, and Zephyr 4.5 ARM compilation. Zero PCBs ordered; no clinical or human skin validation yet.',
};

export const KICAD_REV2_SUMMARY = {
  boardWidthMm: 44.0,
  boardHeightMm: 26.0,
  layers: 4,
  stackup: 'F.Cu (MCU/PMIC/BLE) · In1.Cu (GND plane) · In2.Cu (Power/Sig) · B.Cu (Optical/TMP119/DNP)',
  ercViolations: 0,
  drcViolations: 0,
  unconnectedItems: 0,
  parityIssues: 0,
  gerberLayers: 11,
  drillFiles: 3,
  bomTotal: 79,
  bomPopulated: 70,
  bomDnp: 9,
  hdiRules: '0.085 mm trace / ≥0.08 mm space · 0.36/0.18 thru-via · 0.26/0.10 adjacent microvia',
  purchaseHold: 'NO PCBs or components ordered — Stage 1 nRF52840-DK + EVK bench bring-up required first.',
};

export const FIRMWARE_BUILD_SUMMARY = {
  board: "nrf52840dk/nrf52840",
  framework: "Zephyr RTOS 4.5.0",
  gccVersion: "arm-none-eabi-gcc 14.2.1 (PlatformIO 1.140201.0)",
  textBytes: 147844,
  dataBytes: 2524,
  bssBytes: 71066,
  flashUsedBytes: 150368,
  flashTotalBytes: 1048576,
  flashPct: 14.3,
  ramUsedBytes: 73590,
  ramTotalBytes: 262144,
  ramPct: 28.1,
  hexBytes: 423082,
  elfBytes: 4721008,
  replayRingFrames: 128,
  ad5940LockMacro: 'AROVIA_ENABLE_AD5940=0',
  lowBatShedMv: 3450,
  critOffMv: 3100,
};

export const POWER_SCENARIOS: PowerScenarioRow[] = [
  {
    profile: "Continuous_3LED_100Hz_6AxisIMU_0dBm",
    label: "3-LED 100 Hz Performance",
    shortLabel: "3-LED 100Hz",
    ppgSlots: 3,
    ppgFsHz: 100.0,
    ppgDuty: 1.0,
    imuLpMode: false,
    bleDbm: 0,
    mean1v8Ma: 1.2963,
    batEq1v8Ma: 0.7166,
    batEqVledMa: 0.9279,
    meanBatMa: 1.7255,
    peakBatMa: 271.55,
    estRuntimeHours: 73.89,
    estRuntimeDays: 3.08,
    bleKbpsPeak: 21.74,
  },
  {
    profile: "Continuous_3LED_NoGatedFSR_Penalty",
    label: "3-LED (Un-gated FSR penalty)",
    shortLabel: "No FSR gate",
    ppgSlots: 3,
    ppgFsHz: 100.0,
    ppgDuty: 1.0,
    imuLpMode: false,
    bleDbm: 0,
    mean1v8Ma: 1.3853,
    batEq1v8Ma: 0.7658,
    batEqVledMa: 0.9279,
    meanBatMa: 1.7747,
    peakBatMa: 271.55,
    estRuntimeHours: 71.84,
    estRuntimeDays: 2.99,
    bleKbpsPeak: 21.74,
  },
  {
    profile: "Workout_GreenOnly_50Hz_6AxisIMU",
    label: "Green-Only Workout (50 Hz)",
    shortLabel: "Workout 50Hz",
    ppgSlots: 1,
    ppgFsHz: 50.0,
    ppgDuty: 1.0,
    imuLpMode: false,
    bleDbm: 0,
    mean1v8Ma: 1.2061,
    batEq1v8Ma: 0.6668,
    batEqVledMa: 0.1933,
    meanBatMa: 0.941,
    peakBatMa: 271.55,
    estRuntimeHours: 135.49,
    estRuntimeDays: 5.65,
    bleKbpsPeak: 12.78,
  },
  {
    profile: "DailyWear_Green25Hz_20PctDuty_6Axis",
    label: "Daily Wear (25 Hz \u00b7 20% duty)",
    shortLabel: "Daily 25Hz",
    ppgSlots: 1,
    ppgFsHz: 25.0,
    ppgDuty: 0.2,
    imuLpMode: false,
    bleDbm: 0,
    mean1v8Ma: 0.8955,
    batEq1v8Ma: 0.4951,
    batEqVledMa: 0.0193,
    meanBatMa: 0.5953,
    peakBatMa: 271.55,
    estRuntimeHours: 214.17,
    estRuntimeDays: 8.92,
    bleKbpsPeak: 11.16,
  },
  {
    profile: "Sleep_LowPowerIMU_Green25Hz_10PctDuty",
    label: "Sleep (LP IMU \u00b7 25 Hz 10%)",
    shortLabel: "Sleep LP",
    ppgSlots: 1,
    ppgFsHz: 25.0,
    ppgDuty: 0.1,
    imuLpMode: true,
    bleDbm: 0,
    mean1v8Ma: 0.1879,
    batEq1v8Ma: 0.1039,
    batEqVledMa: 0.0097,
    meanBatMa: 0.1945,
    peakBatMa: 271.55,
    estRuntimeHours: 655.55,
    estRuntimeDays: 27.31,
    bleKbpsPeak: 11.07,
  },
  {
    profile: "Continuous_3LED_HighPower_BLE_Plus8dBm",
    label: "3-LED + High-Power BLE (+8 dBm)",
    shortLabel: "BLE +8 dBm",
    ppgSlots: 3,
    ppgFsHz: 100.0,
    ppgDuty: 1.0,
    imuLpMode: false,
    bleDbm: 8,
    mean1v8Ma: 1.4429,
    batEq1v8Ma: 0.7976,
    batEqVledMa: 0.9279,
    meanBatMa: 1.8065,
    peakBatMa: 271.55,
    estRuntimeHours: 70.58,
    estRuntimeDays: 2.94,
    bleKbpsPeak: 21.74,
  },
  {
    profile: "ColdAgedBattery_70PctUsable_3LED_100Hz",
    label: "Cold / Aged Cell (70% usable)",
    shortLabel: "Cold/Aged",
    ppgSlots: 3,
    ppgFsHz: 100.0,
    ppgDuty: 1.0,
    imuLpMode: false,
    bleDbm: 0,
    mean1v8Ma: 1.2963,
    batEq1v8Ma: 0.7166,
    batEqVledMa: 0.9279,
    meanBatMa: 1.7255,
    peakBatMa: 271.55,
    estRuntimeHours: 60.85,
    estRuntimeDays: 2.54,
    bleKbpsPeak: 21.74,
  },
];

export const POWER_BREAKDOWN_3LED = [
  { subsystem: 'SFH7072 3-LED Pulsed', rail: '+4V0_VLED (Boost 82%)', batMa: 0.9279, sharePct: 53.8, color: 'var(--brand-sage)' },
  { subsystem: 'BMI270 6-Axis IMU (100 Hz)', rail: '+1V8 (Buck 88%)', batMa: 0.379, sharePct: 22.0, color: 'var(--dosha-vata)' },
  { subsystem: 'MAX86141 AFE', rail: '+1V8 (Buck 88%)', batMa: 0.199, sharePct: 11.5, color: 'var(--dosha-pitta)' },
  { subsystem: 'nRF52840 MCU + 2M PHY BLE', rail: '+1V8 (Buck 88%)', batMa: 0.135, sharePct: 7.8, color: 'var(--brand-deep)' },
  { subsystem: 'PMIC + Gauge + Reg Iq', rail: '+3V7_SYS (Direct)', batMa: 0.0632, sharePct: 3.7, color: 'var(--text-muted)' },
  { subsystem: 'DRV2605L + LRA (2/hr)', rail: '+3V7_SYS (Direct)', batMa: 0.0178, sharePct: 1.0, color: 'var(--brand-sand)' },
  { subsystem: 'TMP119 + SHT45 + Gated FSR', rail: '+1V8 (Buck 88%)', batMa: 0.003, sharePct: 0.2, color: 'var(--brand-sage-soft)' },
];

export const PPG_EXPERIMENTS: PpgExperimentRow[] = [
  {
    scenario: "Phase1_Stress_Fault_Injection",
    label: "Phase 1 Multi-Fault Stress",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 48.6,
    looseRejectedPct: 41.0,
    alcRailedPct: 6.67,
    adcSatPct: 6.67,
    fifoOverflowPct: 2.77,
    hapticBlankedPct: 1.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.55,
    opticalSnrDb: 15.09,
    takeaway: "Reproduces exact 48.6% stress profile (loose + sun + stall + haptic).",
  },
  {
    scenario: "Rest_Optimal_Indoor_3LED",
    label: "Rest \u00b7 Indoor Optimal (3-LED)",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.726,
    opticalSnrDb: 16.29,
    takeaway: "Clean indoor baseline when FSR402 contact > 0.8 N.",
  },
  {
    scenario: "Walking_Optimal_Indoor_3LED",
    label: "Walking \u00b7 Indoor (3-LED)",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.736,
    opticalSnrDb: -4.53,
    takeaway: "No ADC clip; pre-ANC SNR drops \u221220.8 dB \u2192 NLMS motion cancel required.",
  },
  {
    scenario: "Running_Optimal_Indoor_16uA_FS",
    label: "Running \u00b7 16 \u00b5A FS",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.813,
    opticalSnrDb: -12.63,
    takeaway: "Motion transient dominates uncancelled AC.",
  },
  {
    scenario: "Running_Optimal_Indoor_32uA_FS",
    label: "Running \u00b7 32 \u00b5A FS (FW target)",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.813,
    opticalSnrDb: -12.63,
    takeaway: "Target firmware uses 32 \u00b5A FS for high-perfusion headroom.",
  },
  {
    scenario: "Rest_Loose_Strap_Rejected",
    label: "Loose Strap (< 0.8 N)",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 0.0,
    looseRejectedPct: 100.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.389,
    opticalSnrDb: 4.06,
    takeaway: "FSR402 gating rejects 100% of air-gap PPG samples cleanly.",
  },
  {
    scenario: "Rest_Optimal_Haptic_200ms_Event",
    label: "200 ms Haptic Event",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 99.33,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.67,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.726,
    opticalSnrDb: 16.29,
    takeaway: "LRA blanking masks only 0.67% per 30 s (< 0.02% hourly).",
  },
  {
    scenario: "Outdoor_Shade_80uA_Within_ALC",
    label: "Outdoor Shade (80 \u00b5A ambient)",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.726,
    opticalSnrDb: 16.29,
    takeaway: "MAX86141 on-chip ALC cancels 80 \u00b5A ambient cleanly.",
  },
  {
    scenario: "Outdoor_DirectSun_115uA_Over_ALC",
    label: "Direct Sun (115 \u00b5A > ALC)",
    samples: 3000,
    fsHz: 100.0,
    activeSlots: 3,
    ledGreenMa: 25.0,
    validPct: 0.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 100.0,
    adcSatPct: 100.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.7016,
    acDcModulationPct: 0.726,
    opticalSnrDb: 16.29,
    takeaway: "Exceeds 100 \u00b5A ALC \u2192 opaque silicone light skirt required in CAD.",
  },
  {
    scenario: "Rest_GreenOnly_50Hz_25mA",
    label: "Green-Only \u00b7 50 Hz (25 mA)",
    samples: 1500,
    fsHz: 50.0,
    activeSlots: 1,
    ledGreenMa: 25.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.1455,
    acDcModulationPct: 0.726,
    opticalSnrDb: 16.36,
    takeaway: "Cuts LED current 4.8\u00d7 vs 3-LED for workouts.",
  },
  {
    scenario: "Rest_GreenOnly_25Hz_15mA",
    label: "Green-Only \u00b7 25 Hz (15 mA)",
    samples: 750,
    fsHz: 25.0,
    activeSlots: 1,
    ledGreenMa: 15.0,
    validPct: 100.0,
    looseRejectedPct: 0.0,
    alcRailedPct: 0.0,
    adcSatPct: 0.0,
    fifoOverflowPct: 0.0,
    hapticBlankedPct: 0.0,
    avgLedMa: 0.0442,
    acDcModulationPct: 0.726,
    opticalSnrDb: 12.17,
    takeaway: "Ultra-low power regime for sleep & daily wear.",
  },
];

export const BLE_RELIABILITY_EXPERIMENTS: BleReliabilityRow[] = [
  {
    scenario: "Connected_2M_PHY_Normal",
    label: "Connected 2M PHY (0 s)",
    blackoutDurationS: 0.0,
    txRingCapacityFrames: 32,
    packetLossPct: 0.0,
    maxTxRingUsedFrames: 0,
    bleAirtimePct: 1.61,
  },
  {
    scenario: "Fade_0p5s_Ring32",
    label: "0.5 s RF fade \u00b7 32-slot ring",
    blackoutDurationS: 0.5,
    txRingCapacityFrames: 32,
    packetLossPct: 0.0,
    maxTxRingUsedFrames: 10,
    bleAirtimePct: 1.61,
  },
  {
    scenario: "Blackout_2p0s_Ring32_Legacy",
    label: "2.0 s blackout \u00b7 32-slot legacy",
    blackoutDurationS: 2.0,
    txRingCapacityFrames: 32,
    packetLossPct: 0.667,
    maxTxRingUsedFrames: 32,
    bleAirtimePct: 1.61,
  },
  {
    scenario: "Blackout_2p0s_Ring128_Zephyr",
    label: "2.0 s blackout \u00b7 128-slot Zephyr",
    blackoutDurationS: 2.0,
    txRingCapacityFrames: 128,
    packetLossPct: 0.0,
    maxTxRingUsedFrames: 40,
    bleAirtimePct: 1.61,
  },
  {
    scenario: "Blackout_4p0s_Ring128_Zephyr",
    label: "4.0 s blackout \u00b7 128-slot Zephyr",
    blackoutDurationS: 4.0,
    txRingCapacityFrames: 128,
    packetLossPct: 0.0,
    maxTxRingUsedFrames: 80,
    bleAirtimePct: 1.61,
  },
  {
    scenario: "Blackout_8p0s_Ring128_Zephyr",
    label: "8.0 s outage \u00b7 128-slot overflow",
    blackoutDurationS: 8.0,
    txRingCapacityFrames: 128,
    packetLossPct: 2.667,
    maxTxRingUsedFrames: 128,
    bleAirtimePct: 1.61,
  },
];

export const LTSPICE_CIRCUITS: LtspiceCircuitSummary[] = [
  {
    id: "ad5940_eda_bia_afe",
    title: "AD5940 EDA/BIA Isolation (DNP)",
    netlist: "hardware/ltspice/ad5940_eda_bia_afe.cir",
    rows: 84,
    keyMetricLabel: "I @ 50 kHz / Z\u2085\u2080\u2096",
    keyMetricValue: "66.82 \u00b5A / 499.8 \u03a9",
    measurements: {"i_100hz": 4.262363910089972e-06, "i_100hz_db": -107.406989481, "i_50khz": 6.681843602161828e-05, "i_50khz_db": -83.5020738769, "ztissue_1khz": 619.9010155883926, "ztissue_1khz_db": 55.8464469572, "ztissue_50khz": 499.8190384094934, "ztissue_50khz_db": 53.9762558929},
    note: "Below 100 \u00b5A IEC limit in simulation, but hardware remains DNP pending certification.",
  },
  {
    id: "drv2605l_lra_power",
    title: "DRV2605L + VG1040003D LRA",
    netlist: "hardware/ltspice/drv2605l_lra_power.cir",
    rows: 6044,
    keyMetricLabel: "Peak coil / Vbat droop",
    keyMetricValue: "212.4 mA / 55.9 mV",
    measurements: {"icoil_peak": 0.212373471229, "vbat_min": 3.79412947637, "vbat_droop_mv": 55.8705236343, "vreg_min": 1.8},
    note: "1 \u00b5F REG cap + realistic 13.8 \u03a9 170 Hz coin LRA impedance.",
  },
  {
    id: "fsr402_divider_adc",
    title: "FSR402 Divider & SAADC Settling",
    netlist: "hardware/ltspice/fsr402_divider_adc.cir",
    rows: 2035,
    keyMetricLabel: "Vpin / settling error",
    keyMetricValue: "0.9000 V / 0.0221 mV",
    measurements: {"vpin_steady": 0.899999964113, "vhold_settled": 0.899977868637, "settling_err_mv": 0.0220954751845},
    note: "1 k\u03a9 / 100 nF RC settles SAADC well within 1 LSB; GPIO-gated at P0.02 (<1 \u00b5A avg).",
  },
  {
    id: "max86141_afe_power",
    title: "MAX86141 AFE & 4.0 V VLED",
    netlist: "hardware/ltspice/max86141_afe_power.cir",
    rows: 23423,
    keyMetricLabel: "VLED min / VREF",
    keyMetricValue: "3.978 V / 1.25 V",
    measurements: {"vtia_normal": 0.979828709752, "vtia_sunlight": 1.74989962505, "vled_min": 3.97832442432, "vled_droop_mv": 21.6755756793, "vref_min": 1.25},
    note: "1 \u00b5F VREF bypass restores 1.25 V ref; 4.0 V boost gives >1.1 V Green Vf headroom.",
  },
  {
    id: "power_rails_system",
    title: "System Power Rails (TPS62740/TPS61099)",
    netlist: "hardware/ltspice/power_rails_system.cir",
    rows: 4833,
    keyMetricLabel: "1.8 V startup / min",
    keyMetricValue: "1.23 ms / 1.798 V",
    measurements: {"t18_startup_s": 0.00123476739048, "vsys_nom_min": 3.63780393422, "v18_min": 1.79773943501, "vled40_min": 3.96927984772, "v18_lowbat": 1.79774169063, "vled40_lowbat": 3.99998643576},
    note: "Clean startup & holds 1.798 V down to 2.85 V low-battery sag.",
  },
  {
    id: "tmp119_thermal_rc",
    title: "TMP119 Slotted Thermal Island",
    netlist: "hardware/ltspice/tmp119_thermal_rc.cir",
    rows: 1855,
    keyMetricLabel: "Iso vs un-iso bias",
    keyMetricValue: "+0.112\u00b0C vs +0.400\u00b0C",
    measurements: {"tiso_step_900s": 34.887850467, "tiso_heat_1150s": 35.1121495325, "tnoiso_heat_1150s": 35.3999999998, "iso_heat_error_c": 0.112149532467, "noiso_heat_error_c": 0.399999999834},
    note: "U-slot peninsula cuts PCB self-heating bias by 3.6\u00d7 (requires physical water-bath check).",
  },
];

export const SENSOR_SIM_CARDS: SensorSimCard[] = [
  {
    id: 'max86141', name: 'Optical PPG AFE', mpn: 'MAX86141ENP+ + SFH7072',
    role: 'Dual-PD 19-bit PPG · 525/660/940 nm LEDs', status: 'Active Sim',
    primaryMetric: '100% indoor valid · 16.3 dB SNR',
    secondaryMetric: '0.702 mA avg LED · >100 µA ALC',
    caveat: 'Optical CTR & skin-tone response require wrist bench testing.',
  },
  {
    id: 'bmi270', name: '6-Axis IMU', mpn: 'BMI270 (LGA-14)',
    role: 'Steps, tilt & motion-artifact reference', status: 'Active Sim',
    primaryMetric: '0.012 g dyn norm vs 0.709 g naive Z',
    secondaryMetric: '0.42 dps thermal bias · 1200 B FIFO',
    caveat: 'Requires 8 KB Bosch config blob upload at boot.',
  },
  {
    id: 'tmp119', name: 'Skin Temperature', mpn: 'TMP119AIDRVR (WSON-6)',
    role: 'Wrist skin temp trend (±0.08°C ic spec)', status: 'Active Sim',
    primaryMetric: '+0.112°C iso bias vs +0.400°C un-iso',
    secondaryMetric: 'τ₆₃ = 7.0 s · 7.81 m°C/LSB',
    caveat: 'Skin trend only — never core body temperature or fever.',
  },
  {
    id: 'sht45', name: 'Ambient T & RH', mpn: 'SHT45-AD1B (DFN-4)',
    role: 'Vented air context for ΔT = TMP119 − SHT45', status: 'Active Sim',
    primaryMetric: '0.289°C vented MAE vs 3.583°C sealed',
    secondaryMetric: '600/600 CRC-8 pass · −9.3% sealed RH bias',
    caveat: 'CAD enclosure needs an explicit ambient vent port!',
  },
  {
    id: 'fsr402', name: 'Strap Contact', mpn: 'FSR 402 (#34-00015)',
    role: 'Gated pressure sensor (<0.8 N = LOOSE)', status: 'Active Sim',
    primaryMetric: '0.043 N uncomp RMSE (30s) · <1 µA gated',
    secondaryMetric: '12% hysteresis · 6% creep / 60 s',
    caveat: 'Calibrate N-to-ADC curve against wrist load cell.',
  },
  {
    id: 'drv2605l', name: 'Haptics (LRA)', mpn: 'DRV2605L + VG1040003D',
    role: '170 Hz silent wrist cues w/ PPG blanking', status: 'Active Sim',
    primaryMetric: '1.891 Grms @ 100 g sled · 5.75 g band',
    secondaryMetric: '99.1 mArms · 275 mA pk · 3.74 g IMU xtalk',
    caveat: 'Verify TPU strap attenuation & soft-tissue damping physically.',
  },
  {
    id: 'nrf52840', name: 'MCU & BLE 5.3', mpn: 'nRF52840-QIAA-R',
    role: 'Cortex-M4F, 2M PHY BLE, 128-frame replay', status: 'Active Sim',
    primaryMetric: '1.726 mA avg (73.89 h @ 3-LED)',
    secondaryMetric: '1.61% airtime · 21.74 kbps · 0% ≤4s loss',
    caveat: 'Verify real battery profile on Nordic PPK2.',
  },
  {
    id: 'ad5940_eda', name: 'EDA / GSR (Deferred)', mpn: 'AD5940BCBZ (DNP)',
    role: 'Skin conductance research model only', status: 'DNP / Deferred',
    primaryMetric: '1.32 µS RMSE · 12.3 µA op current',
    secondaryMetric: '200 µA worst short fault · IEC locked',
    caveat: 'DNP in KiCad BOM/CPL & locked by firmware guard.',
  },
  {
    id: 'ad5940_bia', name: 'Bioimpedance (Deferred)', mpn: 'AD5940BCBZ (DNP)',
    role: 'Cole-Cole 4-wire vs 2-wire bench model', status: 'DNP / Deferred',
    primaryMetric: '0.17% 4-wire err vs 197.3% 2-wire',
    secondaryMetric: 'Z₅₀ₖ = 499.9 Ω (32 log freqs)',
    caveat: 'Does NOT establish hydration or body composition.',
  },
];

export const PPG_WAVEFORM_SNIPPETS = {"rest": [0.0, 0.001, 0.046, 0.155, 0.142, 0.273, 0.24, 0.238, 0.302, 0.298, 0.411, 0.406, 0.386, 0.505, 0.481, 0.574, 0.585, 0.556, 0.676, 0.688, 0.784, 0.832, 0.883, 0.986, 1.0], "walking": [0.032, 0.021, 0.0, 0.086, 0.092, 0.151, 0.129, 0.119, 0.219, 0.186, 0.286, 0.268, 0.267, 0.376, 0.377, 0.531, 0.553, 0.59, 0.751, 0.804, 0.916, 0.934, 0.928, 1.0, 0.977], "haptic": [0.001, 0.0, 0.0, 0.001, 0.002, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]};

export const FULL_BAND_REPLAY_SAMPLES: ReplaySample[] = [{"t": 0.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49055, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.022, "gyroDps": 2.1, "skinC": 33.2, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 0.2, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49034, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.023, "gyroDps": 1.4, "skinC": 33.2, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 0.4, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48855, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.041, "gyroDps": 1.6, "skinC": 33.2, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 0.6, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48725, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.042, "gyroDps": 2.2, "skinC": 33.2, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 0.8, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48961, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.041, "gyroDps": 2.1, "skinC": 33.2, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 1.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49045, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.8, "skinC": 33.2, "ambC": 24.08, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 1.2, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48879, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.028, "gyroDps": 1.9, "skinC": 33.2, "ambC": 24.08, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 1.4, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48705, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.028, "gyroDps": 1.8, "skinC": 33.2, "ambC": 24.08, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 1.6, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48942, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.027, "gyroDps": 1.5, "skinC": 33.2, "ambC": 24.08, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 1.8, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49120, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.022, "gyroDps": 1.8, "skinC": 33.2, "ambC": 24.08, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 2.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48869, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 2.1, "skinC": 33.23, "ambC": 24.15, "rhPct": 45.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 2.2, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48733, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.8, "skinC": 33.23, "ambC": 24.15, "rhPct": 45.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 2.4, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48875, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.041, "gyroDps": 1.8, "skinC": 33.23, "ambC": 24.15, "rhPct": 45.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 2.6, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49141, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.027, "gyroDps": 2.2, "skinC": 33.23, "ambC": 24.15, "rhPct": 45.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 2.8, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48881, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 1.5, "skinC": 33.23, "ambC": 24.15, "rhPct": 45.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 3.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48816, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.032, "gyroDps": 1.9, "skinC": 33.24, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 3.2, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48840, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.039, "gyroDps": 1.5, "skinC": 33.24, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 3.4, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49116, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.033, "gyroDps": 1.9, "skinC": 33.24, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 3.6, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48979, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.032, "gyroDps": 2.0, "skinC": 33.24, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 3.8, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48767, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.025, "gyroDps": 1.9, "skinC": 33.24, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 4.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48766, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.5, "skinC": 33.22, "ambC": 24.04, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 4.2, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49054, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.034, "gyroDps": 1.4, "skinC": 33.22, "ambC": 24.04, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 4.4, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49026, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.027, "gyroDps": 1.7, "skinC": 33.22, "ambC": 24.04, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 4.6, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48810, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 1.5, "skinC": 33.22, "ambC": 24.04, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 4.8, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48738, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.8, "skinC": 33.22, "ambC": 24.04, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 5.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49067, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.024, "gyroDps": 1.6, "skinC": 33.23, "ambC": 24.07, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 5.2, "activity": "rest", "fit": "LOOSE", "ppgAdc": 49013, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 1.7, "skinC": 33.23, "ambC": 24.07, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 5.4, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48818, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.8, "skinC": 33.23, "ambC": 24.07, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 5.6, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48740, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.9, "skinC": 33.23, "ambC": 24.07, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 5.8, "activity": "rest", "fit": "LOOSE", "ppgAdc": 48967, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.043, "gyroDps": 1.8, "skinC": 33.23, "ambC": 24.07, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 6.0, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49050, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.189, "gyroDps": 31.1, "skinC": 33.26, "ambC": 24.12, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 6.2, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48845, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.187, "gyroDps": 28.6, "skinC": 33.26, "ambC": 24.12, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 6.4, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48760, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.201, "gyroDps": 30.4, "skinC": 33.26, "ambC": 24.12, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 6.6, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48908, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.167, "gyroDps": 30.4, "skinC": 33.26, "ambC": 24.12, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 6.8, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49063, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.183, "gyroDps": 29.6, "skinC": 33.26, "ambC": 24.12, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 7.0, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48855, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.2, "gyroDps": 27.1, "skinC": 33.26, "ambC": 24.11, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 7.2, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48725, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.187, "gyroDps": 30.7, "skinC": 33.26, "ambC": 24.11, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 7.4, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48922, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.17, "gyroDps": 30.4, "skinC": 33.26, "ambC": 24.11, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 7.6, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49143, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.203, "gyroDps": 30.7, "skinC": 33.26, "ambC": 24.11, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 7.8, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48919, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.179, "gyroDps": 30.2, "skinC": 33.26, "ambC": 24.11, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 8.0, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48757, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.177, "gyroDps": 29.8, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 8.2, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48796, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.201, "gyroDps": 30.5, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 8.4, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49169, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.181, "gyroDps": 26.9, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 8.6, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48883, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.201, "gyroDps": 30.5, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 8.8, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48738, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.182, "gyroDps": 31.0, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.1, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 9.0, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48805, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.174, "gyroDps": 30.4, "skinC": 33.26, "ambC": 24.09, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 9.2, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49129, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.193, "gyroDps": 28.9, "skinC": 33.26, "ambC": 24.09, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 9.4, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48964, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.181, "gyroDps": 30.6, "skinC": 33.26, "ambC": 24.09, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 9.6, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48802, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.168, "gyroDps": 29.5, "skinC": 33.26, "ambC": 24.09, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 9.8, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48793, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.199, "gyroDps": 29.3, "skinC": 33.26, "ambC": 24.09, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 10.0, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49042, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.179, "gyroDps": 30.6, "skinC": 33.28, "ambC": 24.16, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 10.2, "activity": "walking", "fit": "LOOSE", "ppgAdc": 49026, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.154, "gyroDps": 30.0, "skinC": 33.28, "ambC": 24.16, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 10.4, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48846, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.201, "gyroDps": 29.9, "skinC": 33.28, "ambC": 24.16, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 10.6, "activity": "walking", "fit": "LOOSE", "ppgAdc": 48758, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.179, "gyroDps": 28.6, "skinC": 33.28, "ambC": 24.16, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 10.8, "activity": "walking", "fit": "LOOSE", "ppgAdc": 50069, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.19, "gyroDps": 29.7, "skinC": 33.28, "ambC": 24.16, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 11.0, "activity": "walking", "fit": "LOOSE", "ppgAdc": 52569, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.218, "gyroDps": 31.2, "skinC": 33.28, "ambC": 24.15, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 11.2, "activity": "walking", "fit": "LOOSE", "ppgAdc": 54720, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.184, "gyroDps": 28.6, "skinC": 33.28, "ambC": 24.15, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 11.4, "activity": "walking", "fit": "LOOSE", "ppgAdc": 56952, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.198, "gyroDps": 30.5, "skinC": 33.28, "ambC": 24.15, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 11.6, "activity": "walking", "fit": "LOOSE", "ppgAdc": 59670, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.181, "gyroDps": 30.9, "skinC": 33.28, "ambC": 24.15, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 11.8, "activity": "walking", "fit": "LOOSE", "ppgAdc": 62449, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.181, "gyroDps": 29.7, "skinC": 33.28, "ambC": 24.15, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 12.0, "activity": "rest", "fit": "LOOSE", "ppgAdc": 64384, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.7, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 12.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 66608, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.039, "gyroDps": 1.9, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 50}, {"t": 12.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 69310, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.026, "gyroDps": 1.6, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 12.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 72347, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.024, "gyroDps": 1.8, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 12.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 74173, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.033, "gyroDps": 2.0, "skinC": 33.27, "ambC": 24.12, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 13.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 76226, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.032, "gyroDps": 1.6, "skinC": 33.29, "ambC": 24.16, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 13.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 78830, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.037, "gyroDps": 1.6, "skinC": 33.29, "ambC": 24.16, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 13.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 82171, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.026, "gyroDps": 2.0, "skinC": 33.29, "ambC": 24.16, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 13.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 84055, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.027, "gyroDps": 1.8, "skinC": 33.29, "ambC": 24.16, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 13.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 85933, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.032, "gyroDps": 1.7, "skinC": 33.29, "ambC": 24.16, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 14.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 88357, "sat": false, "ovf": true, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.6, "skinC": 33.29, "ambC": 24.14, "rhPct": 44.4, "sysMa": 1.73, "ppgValidPct": 90}, {"t": 14.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 91919, "sat": false, "ovf": true, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.5, "skinC": 33.29, "ambC": 24.14, "rhPct": 44.4, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 14.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 93974, "sat": false, "ovf": true, "haptic": false, "dynAccel": 0.028, "gyroDps": 2.0, "skinC": 33.29, "ambC": 24.14, "rhPct": 44.4, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 14.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 95660, "sat": false, "ovf": true, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.5, "skinC": 33.29, "ambC": 24.14, "rhPct": 44.4, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 14.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 97778, "sat": false, "ovf": true, "haptic": false, "dynAccel": 0.025, "gyroDps": 1.5, "skinC": 33.29, "ambC": 24.14, "rhPct": 44.4, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 15.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 101590, "sat": false, "ovf": true, "haptic": true, "dynAccel": 0.373, "gyroDps": 2.0, "skinC": 33.27, "ambC": 24.09, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 15.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 103850, "sat": false, "ovf": false, "haptic": true, "dynAccel": 0.376, "gyroDps": 1.7, "skinC": 33.27, "ambC": 24.09, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 50}, {"t": 15.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 105413, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.031, "gyroDps": 1.8, "skinC": 33.27, "ambC": 24.09, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 15.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 107286, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.022, "gyroDps": 1.7, "skinC": 33.27, "ambC": 24.09, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 15.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 111111, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.04, "gyroDps": 2.2, "skinC": 33.27, "ambC": 24.09, "rhPct": 44.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 16.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 113884, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.025, "gyroDps": 1.8, "skinC": 33.29, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 16.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 115239, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.9, "skinC": 33.29, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 16.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 116922, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.032, "gyroDps": 1.6, "skinC": 33.29, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 16.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 120565, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.02, "gyroDps": 1.4, "skinC": 33.29, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 16.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 123835, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.024, "gyroDps": 1.6, "skinC": 33.29, "ambC": 24.13, "rhPct": 44.9, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 17.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 124995, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.5, "skinC": 33.27, "ambC": 24.08, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 17.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 126625, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 1.3, "skinC": 33.27, "ambC": 24.08, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 17.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 129898, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.045, "gyroDps": 2.3, "skinC": 33.27, "ambC": 24.08, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 17.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133515, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.9, "skinC": 33.27, "ambC": 24.08, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 17.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132448, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 2.5, "skinC": 33.27, "ambC": 24.08, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 18.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131567, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.4, "gyroDps": 70.3, "skinC": 33.3, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 18.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131937, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.393, "gyroDps": 70.1, "skinC": 33.3, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 18.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 133817, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.361, "gyroDps": 71.4, "skinC": 33.3, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 18.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132702, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.406, "gyroDps": 69.9, "skinC": 33.3, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 18.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131681, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.361, "gyroDps": 70.9, "skinC": 33.3, "ambC": 24.16, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 19.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131582, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.399, "gyroDps": 69.9, "skinC": 33.28, "ambC": 24.12, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 19.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 133696, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.355, "gyroDps": 71.3, "skinC": 33.28, "ambC": 24.12, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 19.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132875, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.413, "gyroDps": 71.3, "skinC": 33.28, "ambC": 24.12, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 19.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131886, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.357, "gyroDps": 69.9, "skinC": 33.28, "ambC": 24.12, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 19.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131423, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.393, "gyroDps": 70.7, "skinC": 33.28, "ambC": 24.12, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 20.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.362, "gyroDps": 70.0, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 20.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.4, "gyroDps": 70.3, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 20.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.386, "gyroDps": 70.2, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 20.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.381, "gyroDps": 70.1, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 20.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.396, "gyroDps": 70.1, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 21.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.366, "gyroDps": 70.6, "skinC": 33.28, "ambC": 24.09, "rhPct": 44.7, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 21.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.395, "gyroDps": 70.3, "skinC": 33.28, "ambC": 24.09, "rhPct": 44.7, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 21.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.361, "gyroDps": 70.9, "skinC": 33.28, "ambC": 24.09, "rhPct": 44.7, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 21.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.387, "gyroDps": 70.1, "skinC": 33.28, "ambC": 24.09, "rhPct": 44.7, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 21.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 524287, "sat": true, "ovf": false, "haptic": false, "dynAccel": 0.376, "gyroDps": 70.2, "skinC": 33.28, "ambC": 24.09, "rhPct": 44.7, "sysMa": 1.73, "ppgValidPct": 0}, {"t": 22.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132323, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.398, "gyroDps": 70.8, "skinC": 33.3, "ambC": 24.17, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 22.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131432, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.363, "gyroDps": 69.7, "skinC": 33.3, "ambC": 24.17, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 22.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132287, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.416, "gyroDps": 71.2, "skinC": 33.3, "ambC": 24.17, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 22.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 133789, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.381, "gyroDps": 70.6, "skinC": 33.3, "ambC": 24.17, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 22.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132556, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.414, "gyroDps": 70.8, "skinC": 33.3, "ambC": 24.17, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 23.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131613, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.4, "gyroDps": 69.5, "skinC": 33.29, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 23.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131946, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.381, "gyroDps": 70.6, "skinC": 33.29, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 23.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 133865, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.396, "gyroDps": 70.0, "skinC": 33.29, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 23.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132713, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.364, "gyroDps": 71.2, "skinC": 33.29, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 23.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131693, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.398, "gyroDps": 70.5, "skinC": 33.29, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 24.0, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131561, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.362, "gyroDps": 70.8, "skinC": 33.28, "ambC": 24.1, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 24.2, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 133744, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.402, "gyroDps": 71.4, "skinC": 33.28, "ambC": 24.1, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 24.4, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 132948, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.354, "gyroDps": 69.9, "skinC": 33.28, "ambC": 24.1, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 24.6, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131844, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.388, "gyroDps": 70.6, "skinC": 33.28, "ambC": 24.1, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 24.8, "activity": "running", "fit": "OPTIMAL", "ppgAdc": 131455, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.358, "gyroDps": 70.1, "skinC": 33.28, "ambC": 24.1, "rhPct": 44.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 25.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133547, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.7, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 161.71, "ppgValidPct": 100}, {"t": 25.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133249, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.026, "gyroDps": 2.4, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 161.71, "ppgValidPct": 100}, {"t": 25.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132013, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.029, "gyroDps": 1.5, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 25.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131397, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.9, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 25.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133169, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.024, "gyroDps": 1.8, "skinC": 33.28, "ambC": 24.11, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 26.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133470, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 1.8, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 26.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132174, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.034, "gyroDps": 1.6, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 26.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131359, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.032, "gyroDps": 1.7, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 26.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132711, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.033, "gyroDps": 1.6, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 26.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133689, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.035, "gyroDps": 1.6, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.5, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 27.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132300, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.8, "skinC": 33.29, "ambC": 24.13, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 27.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131446, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.036, "gyroDps": 1.6, "skinC": 33.29, "ambC": 24.13, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 27.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132311, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.034, "gyroDps": 1.3, "skinC": 33.29, "ambC": 24.13, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 27.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133848, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.049, "gyroDps": 2.5, "skinC": 33.29, "ambC": 24.13, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 27.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132508, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.026, "gyroDps": 2.0, "skinC": 33.29, "ambC": 24.13, "rhPct": 45.2, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 28.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131566, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.031, "gyroDps": 1.6, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 28.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131953, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.04, "gyroDps": 2.1, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 28.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133878, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.037, "gyroDps": 1.8, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 28.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132644, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.027, "gyroDps": 1.5, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 28.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131745, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.037, "gyroDps": 1.6, "skinC": 33.3, "ambC": 24.14, "rhPct": 44.3, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 29.0, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131639, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.03, "gyroDps": 1.7, "skinC": 33.3, "ambC": 24.14, "rhPct": 43.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 29.2, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 133701, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.026, "gyroDps": 1.5, "skinC": 33.3, "ambC": 24.14, "rhPct": 43.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 29.4, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 132970, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.025, "gyroDps": 1.4, "skinC": 33.3, "ambC": 24.14, "rhPct": 43.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 29.6, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131890, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.036, "gyroDps": 2.1, "skinC": 33.3, "ambC": 24.14, "rhPct": 43.8, "sysMa": 1.73, "ppgValidPct": 100}, {"t": 29.8, "activity": "rest", "fit": "OPTIMAL", "ppgAdc": 131475, "sat": false, "ovf": false, "haptic": false, "dynAccel": 0.031, "gyroDps": 2.4, "skinC": 33.3, "ambC": 24.14, "rhPct": 43.8, "sysMa": 1.73, "ppgValidPct": 100}];

export const DECISION_WINDOWS_PHASE2 = [
  { window: '0.00–9.99 s', activity: 'mixed (rest 60% · walk 40%)', state: 'MIXED_ACTIVITY_MODERATE_SIGNAL', confidence: 'MEDIUM' },
  { window: '10.00–19.99 s', activity: 'mixed (rest 60% · walk 20% · run 20%)', state: 'MIXED_ACTIVITY_MODERATE_SIGNAL', confidence: 'MEDIUM' },
  { window: '20.00–29.99 s', activity: 'mixed (rest 50% · run 50%)', state: 'MIXED_HIGH_ACTIVITY_SIGNAL', confidence: 'LOW' },
];
