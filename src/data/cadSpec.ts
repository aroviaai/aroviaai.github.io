// Real millimeter-exact mechanical specifications extracted directly from `aroviaandfinalll.f3d` (Fusion 360 OGS/Design segments)
// Cross-checked against KiCad 9.0.4 Rev2.0 PCB (`44.0 x 26.0 mm`), LP402030 LiPo, SFH7072, TMP119AIDRVR, & VG1040003D LRA.

export interface CadSubAssembly {
  id: string;
  code: string;
  name: string;
  dimensionsMm: string;
  explodeOffsetMm: number;
  materialNote: string;
  role: string;
  status: 'ok' | 'warn' | 'mismatch';
  color: string;
}

export interface CadFitCheckItem {
  id: string;
  subsystem: string;
  cadSpec: string;
  elecSpec: string;
  delta: string;
  status: 'pass' | 'tight' | 'fail' | 'missing' | 'deferred';
  recommendation: string;
}

export interface CadRenderAsset {
  id: string;
  title: string;
  subtitle: string;
  src: string;
  caption: string;
}

export const CAD_META = {
  sourceFile: 'aroviaandfinalll.f3d',
  fileSizeMb: 1.8,
  format: 'Autodesk Fusion 360 (.f3d)',
  units: 'mm (extracted from internal cm OGS bounds)',
  overallLoopWidthMm: 66.41,
  overallLoopHeightMm: 54.70,
  strapWidthMm: 22.00,
  claspOuterWidthMm: 26.80,
  claspInnerRailWidthMm: 24.40,
  claspLengthMm: 38.71,
  podOuterLengthMm: 34.00,
  podOuterWidthMm: 21.60,
  podOuterHeightMm: 6.25,
  podStackWithRailMm: 9.55,
  podWallMm: 1.60,
  cavityLengthMm: 30.80,
  cavityWidthMm: 18.40,
  cavityHeightMm: 5.40,
  pcbSlotLengthMm: 30.00,
  pcbSlotWidthMm: 17.00,
  pcbSlotThicknessMm: 0.70,
  batteryBayLengthMm: 24.00,
  batteryBayWidthMm: 14.40,
  batteryBayHeightMm: 2.60,
  opticalWindowLengthMm: 8.20,
  opticalWindowWidthMm: 4.00,
  opticalWindowDepthMm: 1.20,
  tempWindowSizeMm: 3.20,
  tempWindowDepthMm: 1.20,
  strapLinkCount: 24,
  kicadPcbLengthMm: 44.0,
  kicadPcbWidthMm: 26.0,
  lipoLengthMm: 30.0,
  lipoWidthMm: 20.0,
  lipoHeightMm: 4.0,
};

export const CAD_SUBASSEMBLIES: CadSubAssembly[] = [
  {
    id: 'enclosure',
    code: '01',
    name: 'Main electronics enclosure',
    dimensionsMm: '34.0 × 21.6 × 6.25 mm outer · 1.6 mm walls',
    explodeOffsetMm: 0,
    materialNote: 'PrismMaterial-018 (matte graphite finish)',
    role: 'Primary screenless pod carrying electronics, sensor windows, and rail latch.',
    status: 'mismatch',
    color: '#4E5B5E',
  },
  {
    id: 'lower_housing',
    code: '02',
    name: 'Lower enclosure housing',
    dimensionsMm: '34.0 × 21.6 × 3.95 mm (Z: −0.45 → +3.50)',
    explodeOffsetMm: -12,
    materialNote: 'Skin-facing tub w/ sensor cutout pod',
    role: 'Houses underside optical window, temp port, and charging pin bosses.',
    status: 'warn',
    color: '#344043',
  },
  {
    id: 'upper_cover',
    code: '03',
    name: 'Upper enclosure cover',
    dimensionsMm: '34.0 × 21.6 × 2.30 mm (Z: +3.50 → +5.80)',
    explodeOffsetMm: 16,
    materialNote: 'Segmented metallic-look top plate',
    role: 'Seals battery & PCB cavity; blends seamlessly into strap grid pattern.',
    status: 'ok',
    color: '#6B787B',
  },
  {
    id: 'internal_pcb',
    code: '04',
    name: 'Internal PCB (CAD slot)',
    dimensionsMm: '30.0 × 17.0 × 0.70 mm (Z: +1.80 → +2.50)',
    explodeOffsetMm: 2,
    materialNote: 'Compare vs KiCad Rev2.0: 44.0 × 26.0 mm',
    role: 'Main FR-4/HDI logic board carrying nRF52840, MAX86141, BMI270, TMP119, SHT45, PMICs.',
    status: 'mismatch',
    color: '#2A624B',
  },
  {
    id: 'battery',
    code: '05',
    name: 'Rechargeable battery bay',
    dimensionsMm: '24.0 × 14.4 × 2.60 mm (Z: +2.60 → +5.20)',
    explodeOffsetMm: 10,
    materialNote: 'Compare vs LP402030 150 mAh: 30 × 20 × 4.0 mm',
    role: 'Single-cell LiPo pocket above PCB; requires resizing or custom slim pouch cell.',
    status: 'mismatch',
    color: '#B8894B',
  },
  {
    id: 'sensor_modules',
    code: '06',
    name: 'Sensor modules',
    dimensionsMm: 'SFH7072 (7.5 × 3.9 mm) · TMP119 (2.0 × 2.0 mm)',
    explodeOffsetMm: -5,
    materialNote: 'Downward skin-facing optical & thermal stack',
    role: 'Bottom-mounted dual-PD PPG optical package & slotted temperature island.',
    status: 'ok',
    color: '#5C977A',
  },
  {
    id: 'optical_windows',
    code: '07',
    name: 'Optical sensor windows',
    dimensionsMm: '8.2 × 4.0 × 1.2 mm pill · 3.2 × 3.2 mm square',
    explodeOffsetMm: -19,
    materialNote: 'Needs opaque silicone light skirt (>100 µA ALC)',
    role: 'Transmits 525/660/940 nm PPG light & exposes TMP119 thermal window to skin.',
    status: 'warn',
    color: '#88C0A5',
  },
  {
    id: 'charging_contacts',
    code: '08',
    name: 'Charging contacts',
    dimensionsMm: '2 circular pogo pads on underside right',
    explodeOffsetMm: -18,
    materialNote: 'Compare vs KiCad Rev2.0 USB-C J1',
    role: 'Skin-side recessed gold-plated charging contacts for magnetic dock.',
    status: 'warn',
    color: '#D9B382',
  },
  {
    id: 'strap',
    code: '09',
    name: 'Segmented flexible strap',
    dimensionsMm: '22.0 mm wide · 66.4 × 54.7 mm oval loop',
    explodeOffsetMm: -2,
    materialNote: 'Ribbed inner channels + block grid exterior',
    role: 'Woven/tiled ergonomic loop with inner airflow grooves for wrist comfort.',
    status: 'ok',
    color: '#3F474A',
  },
  {
    id: 'fastener',
    code: '10',
    name: 'Strap fastening mechanism',
    dimensionsMm: '26.8 mm outer clasp · 38.7 mm side rails · 5.1 mm hinge',
    explodeOffsetMm: 22,
    materialNote: 'Integrated side-rail retention frame',
    role: 'Low-profile clasp locking strap ends around the main sensor pod.',
    status: 'ok',
    color: '#737F82',
  },
];

export const CAD_FIT_CHECKS: CadFitCheckItem[] = [
  {
    id: 'fit-pcb',
    subsystem: 'PCB ↔ Enclosure Cavity',
    cadSpec: '30.0 × 17.0 mm PCB (30.8 × 18.4 mm cavity)',
    elecSpec: 'KiCad Rev2.0: 44.0 × 26.0 mm (4L HDI)',
    delta: '+14.0 mm L · +9.0 mm W',
    status: 'fail',
    recommendation: 'Scale pod cavity to ≥46 × 28 mm, or convert to dual-board rigid-flex stack before tooling.',
  },
  {
    id: 'fit-batt',
    subsystem: 'LiPo Cell ↔ Battery Bay',
    cadSpec: '24.0 × 14.4 × 2.6 mm bay',
    elecSpec: 'LP402030 (150 mAh): 30.0 × 20.0 × 4.0 mm',
    delta: '+6.0 × +5.6 × +1.4 mm',
    status: 'fail',
    recommendation: 'Enlarge pod depth/length for 150 mAh LP402030, or specify a custom ~80–100 mAh ultra-slim cell (re-run power budget).',
  },
  {
    id: 'fit-lra',
    subsystem: 'Haptic LRA Height',
    cadSpec: '2.6 mm bay (5.4 mm total internal Z)',
    elecSpec: 'VG1040003D coin LRA: Ø10.0 × 4.0 mm',
    delta: '+1.4 mm Z height',
    status: 'fail',
    recommendation: 'Switch to a ≤2.5 mm slim LRA (e.g., 8 × 2.5 mm) or add 1.5–2.0 mm Z clearance in upper cover.',
  },
  {
    id: 'fit-sfh',
    subsystem: 'SFH7072 ↔ Optical Window',
    cadSpec: '8.20 × 4.00 × 1.20 mm pill cutout',
    elecSpec: 'ams OSRAM SFH7072: 7.50 × 3.90 × 0.90 mm',
    delta: '+0.35 mm L · +0.05 mm W/side',
    status: 'tight',
    recommendation: 'Fits mechanically, but add ≥0.3 mm tolerance margin and an opaque silicone light skirt to block >100 µA sunlight.',
  },
  {
    id: 'fit-tmp',
    subsystem: 'TMP119 ↔ Square Window',
    cadSpec: '3.20 × 3.20 × 1.20 mm cutout',
    elecSpec: 'TMP119AIDRVR (WSON-6): 2.00 × 2.00 mm',
    delta: '+0.60 mm margin / side',
    status: 'pass',
    recommendation: 'Clearance looks great; align directly over U-slotted PCB thermal peninsula with thin conductive cap.',
  },
  {
    id: 'fit-sht',
    subsystem: 'SHT45 Ambient Vent Port',
    cadSpec: 'No side air-vent cutout found in housing',
    elecSpec: 'SHT45 needs vented air (0.29°C vs 3.58°C MAE)',
    delta: 'Missing port',
    status: 'missing',
    recommendation: 'Add a hydrophobic ePTFE-backed vent slot on top/side edge away from wrist warmth before 3D printing.',
  },
  {
    id: 'fit-chg',
    subsystem: 'Charging Interface',
    cadSpec: '08 Charging contacts: 2 pogo pin pads',
    elecSpec: 'KiCad Rev2.0: USB-C receptacle (J1)',
    delta: 'Interface mismatch',
    status: 'fail',
    recommendation: 'Decide on magnetic 2-pin pogo dock (water resistance + slim pod) and swap J1 to test/pogo pads on Rev2.1.',
  },
  {
    id: 'fit-ad',
    subsystem: 'AD5940 EDA/BIA Electrodes',
    cadSpec: 'No isolated Kelvin skin electrodes',
    elecSpec: 'BOM marked DNP · FW AROVIA_ENABLE_AD5940=0',
    delta: 'Deferred (IEC 60601)',
    status: 'deferred',
    recommendation: 'Keep unpopulated in V1. Re-visit only after IEC 60601-1 touch-current certification.',
  },
];

export const CAD_RENDER_GALLERY: CadRenderAsset[] = [
  {
    id: 'iso',
    title: 'Isometric View',
    subtitle: 'Fusion 360 export preview',
    src: '/assets/cad/cad-fusion-iso.png',
    caption: 'Screenless segmented grid strap with integrated metallic-finish clasp enclosure (aroviaandfinalll.f3d).',
  },
  {
    id: 'pod',
    title: 'Underside Sensor Pod',
    subtitle: 'Optical · Temp · Charging pins',
    src: '/assets/cad/cad-pod-underside.jpeg',
    caption: 'Shows the 8.2 × 4.0 mm optical pill window, 3.2 × 3.2 mm square window, and 2 circular pogo charging contacts.',
  },
  {
    id: 'top',
    title: 'Top Clasp & Strap Grid',
    subtitle: '22 mm strap · 26.8 mm clasp',
    src: '/assets/cad/cad-top-clasp.jpeg',
    caption: 'Tiled exterior segments with inner ribbed airflow channels and 38.7 mm side retention rails.',
  },
  {
    id: 'side',
    title: 'Side Oval Profile',
    subtitle: '66.4 × 54.7 mm wrist loop',
    src: '/assets/cad/cad-side-profile.jpeg',
    caption: 'Low-profile ergonomic loop (~9.55 mm max pod+rail height) wrapping the wrist comfortably.',
  },
];
