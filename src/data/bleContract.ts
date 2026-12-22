export interface HardwareBlock {
  block: string;
  component: string;
  role: string;
  status: 'V1 Core' | 'Optional V1.5' | 'Deferred';
  rail?: string;
}

export interface BleServiceSpec {
  service: string;
  uuidHint: string;
  direction: 'Band → App' | 'App → Band' | 'Both';
  purpose: string;
}

export interface BleControlOpcode {
  opcode: string;
  name: string;
  payload: string;
  behavior: string;
}

export const HARDWARE_BLOCKS: HardwareBlock[] = [
  {
    block: 'Optical Pulse (PPG)',
    component: 'MAX86141ENP+ (WLP-20) + SFH7072 (12P)',
    role: 'Dual-PD 19-bit optical pulse (525/660/940 nm) with >100 µA ALC and 1 µF VREF bypass.',
    status: 'V1 Core',
    rail: '+1V8 / +4V0_VLED',
  },
  {
    block: 'Motion (6-Axis IMU)',
    component: 'BMI270 (LGA-14)',
    role: 'Steps, activity regularity, 3D tilt gravity removal, and NLMS motion-artifact gating.',
    status: 'V1 Core',
    rail: '+1V8 (TWIM1 0x68)',
  },
  {
    block: 'Strap Contact',
    component: 'FSR 402 (#34-00015)',
    role: 'GPIO-gated (P0.02, <1 µA avg) pressure divider flagging loose (<0.8 N) wrist contact.',
    status: 'V1 Core',
    rail: 'P0.02 → AIN1',
  },
  {
    block: 'Skin Temperature',
    component: 'TMP119AIDRVR (WSON-6)',
    role: 'Slotted U-peninsula wrist temperature trend (±0.08°C IC spec; never core temp or fever).',
    status: 'V1 Core',
    rail: '+1V8 (TWIM1 0x48)',
  },
  {
    block: 'Ambient Environment',
    component: 'SHT45-AD1B (DFN-4)',
    role: 'Vented air temp & RH with Sensirion CRC-8 (0x31) to compute ΔT = TMP119 − SHT45.',
    status: 'V1 Core',
    rail: '+1V8 (TWIM1 0x44)',
  },
  {
    block: 'Haptic Actuator (LRA)',
    component: 'DRV2605LYZFR + VG1040003D',
    role: '170 Hz coin LRA (1.891 Grms @ 100 g sled) triggering 200 ms PPG blanking during buzz.',
    status: 'V1 Core',
    rail: '+3V7_SYS (0x5A)',
  },
  {
    block: 'Main Controller & RF',
    component: 'nRF52840-QIAA-R + 2450AT18B100',
    role: 'Cortex-M4F (Zephyr 4.5), 32 MHz/32.768 kHz XTALs, Pi-match 2.45 GHz chip antenna, 2M PHY BLE.',
    status: 'V1 Core',
    rail: '+1V8 (DCDC)',
  },
  {
    block: 'PMIC, Gauge & Protection',
    component: 'BQ25180 + BQ27441 + BQ29700 + TPS62740/TPS61099',
    role: '150 mAh LiPo charging/UVLO, 10 mΩ coulomb gauge, 88% 1.8 V buck, and 82% 4.0 V LED boost.',
    status: 'V1 Core',
    rail: '+3V7_SYS → 1.8/4.0 V',
  },
  {
    block: 'Ambient Light',
    component: 'VEML7700 (Planned / Optional)',
    role: 'Optional daylight/evening lux context. Not yet populated on KiCad Rev2.0 PCB.',
    status: 'Optional V1.5',
    rail: 'Planned I2C',
  },
  {
    block: 'EDA / Bioimpedance',
    component: 'AD5940BCBZ + TPS7A2030 (DNP)',
    role: 'Research model only — marked DNP in BOM/CPL & locked by AROVIA_ENABLE_AD5940=0 until IEC 60601-1 sign-off.',
    status: 'Deferred',
    rail: '+3V0_AD_DNP',
  },
  {
    block: 'SpO₂ & Respiration',
    component: 'MAX86141 Red/IR (exploratory)',
    role: 'Requires independent pulse-ox / clinical reference validation before claiming in-app.',
    status: 'Deferred',
    rail: 'Software only',
  },
];

export const BLE_SERVICES: BleServiceSpec[] = [
  {
    service: 'AROVIA Primary Service',
    uuidHint: 'AA550000-5A52-4F56-4941-42414E440001',
    direction: 'Both',
    purpose: 'Custom BLE 5.3 2M PHY GATT service defined in firmware/nrf52840_zephyr/src/ble_arovia_svc.c.',
  },
  {
    service: 'Sensor Frame Stream',
    uuidHint: 'AA550001-5A52-4F56-4941-42414E440001',
    direction: 'Band → App',
    purpose: 'Notify-only binary frames (magic 0xAA55, uint16 seq, 64-bit tick_us, CRC-16/CCITT-FALSE).',
  },
  {
    service: 'Control Point',
    uuidHint: 'AA550002-5A52-4F56-4941-42414E440001',
    direction: 'App → Band',
    purpose: 'Write / Write Without Resp for replay (0x01), haptic pulse (0x02), and PPG mode (0x03).',
  },
  {
    service: 'Telemetry Status',
    uuidHint: 'AA550003-5A52-4F56-4941-42414E440001',
    direction: 'Band → App',
    purpose: 'Read/Notify arovia_telemetry_t (vbat_mv, soc_pct, tmp119, sht45, fsr_mv, health_mask).',
  },
  {
    service: 'Battery Service (standard)',
    uuidHint: '0x180F',
    direction: 'Band → App',
    purpose: 'Standard BLE battery percentage synced from BQ27441 fuel gauge.',
  },
  {
    service: 'Device Information (standard)',
    uuidHint: '0x180A',
    direction: 'Band → App',
    purpose: 'Firmware revision (Zephyr 4.5) and hardware revision string.',
  },
];

export const BLE_CONTROL_OPCODES: BleControlOpcode[] = [
  {
    opcode: '0x01',
    name: 'Replay Lost Frames',
    payload: '[0x01, seq_lo, seq_hi]',
    behavior: 'Re-emits cached frames ≥ seq_num from the 128-frame SRAM ring (~8 KB; 0% loss ≤4.0 s blackout).',
  },
  {
    opcode: '0x02',
    name: 'Trigger Haptic Cue',
    payload: '[0x02, waveform_id]',
    behavior: 'Fires DRV2605L VG1040003D pulse and sets 200 ms optical PPG blanking window.',
  },
  {
    opcode: '0x03',
    name: 'Set PPG Power Mode',
    payload: '[0x03, mode_enum]',
    behavior: '0 = 3-LED 100 Hz (73.9 h), 1 = Green 50 Hz (135.5 h), 2 = Low-Power 25 Hz (214–656 h).',
  },
];

export const FIRMWARE_RULES = [
  'Packet wire format (fitness_band_packet.h): magic 0xAA55, version 1, 16 B header + payload + CRC-16/CCITT-FALSE.',
  '528 C11 SIL binary frames decoded byte-for-byte against src/fitness_band/ble_protocol.py with 0 errors.',
  '128-frame SRAM replay ring recovers 0.000% loss across ≤4.0 s BLE outages (2.67% overflow at 8.0 s).',
  'Automatic low-battery load shed: drops 3-LED mode to 25 Hz Green-only at <3,450 mV; UVLO protection ~2,900 mV.',
  'AD5940 remains hard-locked off via AROVIA_ENABLE_AD5940=0 and excluded from SMT CPL (DNP).',
  'All timestamps originate in UTC on monotonic nRF52840 RTC/SysClk; companion app converts to local timezone.',
];
