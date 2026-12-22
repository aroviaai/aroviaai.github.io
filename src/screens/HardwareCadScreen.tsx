import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Eye,
  Layers,
  Maximize2,
  RotateCw,
  Ruler,
  X,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import {
  CAD_FIT_CHECKS,
  CAD_META,
  CAD_RENDER_GALLERY,
  CAD_SUBASSEMBLIES,
  type CadFitCheckItem,
} from '../data/cadSpec';
import { ScreenHeader } from '../components/ui/Primitives';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Poly3D {
  pts: Vec3[];
  fill: string;
  stroke: string;
  alpha?: number;
  lineWidth?: number;
  dashed?: boolean;
  layerId: string;
}

function makeBoxPolys(
  cx: number,
  cy: number,
  cz: number,
  lx: number,
  ly: number,
  lz: number,
  fill: string,
  stroke: string,
  layerId: string,
  alpha = 1,
  dashed = false
): Poly3D[] {
  const hx = lx / 2;
  const hy = ly / 2;
  const hz = lz / 2;
  const v: Vec3[] = [
    { x: cx - hx, y: cy - hy, z: cz - hz },
    { x: cx + hx, y: cy - hy, z: cz - hz },
    { x: cx + hx, y: cy + hy, z: cz - hz },
    { x: cx - hx, y: cy + hy, z: cz - hz },
    { x: cx - hx, y: cy - hy, z: cz + hz },
    { x: cx + hx, y: cy - hy, z: cz + hz },
    { x: cx + hx, y: cy + hy, z: cz + hz },
    { x: cx - hx, y: cy + hy, z: cz + hz },
  ];
  const faces = [
    [0, 1, 2, 3], // bottom
    [4, 5, 6, 7], // top
    [0, 1, 5, 4], // front
    [2, 3, 7, 6], // back
    [1, 2, 6, 5], // right
    [3, 0, 4, 7], // left
  ];
  return faces.map((f) => ({
    pts: f.map((i) => v[i]),
    fill,
    stroke,
    alpha,
    dashed,
    lineWidth: dashed ? 1.2 : 0.7,
    layerId,
  }));
}

function makeBandScene(
  explode: number,
  showKicadGhost: boolean,
  showLipoGhost: boolean,
  xray: boolean,
  highlightLayer: string | null
): Poly3D[] {
  const polys: Poly3D[] = [];
  const e = explode / 100;
  const dimFactor = (id: string) => (highlightLayer && highlightLayer !== id ? 0.22 : 1);

  // 09 Strap: 22 segmented outer links wrapping the real 66.41 x 54.70 mm oval loop
  // Placed in X-Z plane centered at (0, 0, -22) so pod sits cleanly around Z=0..9
  const rx = 33.2;
  const rz = 26.8;
  const czLoop = -21.5;
  const strapW = 22.0;
  const segCount = 28;
  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2;
    const a1 = ((i + 0.84) / segCount) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const x0 = Math.cos(a0) * rx;
    const z0 = Math.sin(a0) * rz + czLoop;
    const x1 = Math.cos(a1) * rx;
    const z1 = Math.sin(a1) * rz + czLoop;
    // Skip top pod arc where enclosure mounts
    if (Math.sin(am) > 0.78) continue;
    const t = 2.0;
    const ix0 = Math.cos(a0) * (rx - t);
    const iz0 = Math.sin(a0) * (rz - t) + czLoop;
    const ix1 = Math.cos(a1) * (rx - t);
    const iz1 = Math.sin(a1) * (rz - t) + czLoop;
    const drop = -e * 6;
    const hy = strapW / 2;
    const aBase = (xray ? 0.42 : 0.94) * dimFactor('strap');
    // Outer band face
    polys.push({
      pts: [
        { x: x0, y: -hy, z: z0 + drop },
        { x: x1, y: -hy, z: z1 + drop },
        { x: x1, y: hy, z: z1 + drop },
        { x: x0, y: hy, z: z0 + drop },
      ],
      fill: '#3F474A',
      stroke: 'rgba(255,255,255,0.16)',
      alpha: aBase,
      layerId: 'strap',
    });
    // Side walls (for crisp silhouette)
    polys.push({
      pts: [
        { x: x0, y: hy, z: z0 + drop },
        { x: x1, y: hy, z: z1 + drop },
        { x: ix1, y: hy, z: iz1 + drop },
        { x: ix0, y: hy, z: iz0 + drop },
      ],
      fill: '#2B3235',
      stroke: 'rgba(255,255,255,0.12)',
      alpha: aBase,
      layerId: 'strap',
    });
    polys.push({
      pts: [
        { x: x0, y: -hy, z: z0 + drop },
        { x: x1, y: -hy, z: z1 + drop },
        { x: ix1, y: -hy, z: iz1 + drop },
        { x: ix0, y: -hy, z: iz0 + drop },
      ],
      fill: '#2B3235',
      stroke: 'rgba(255,255,255,0.12)',
      alpha: aBase,
      layerId: 'strap',
    });
  }

  // 07 Optical & Thermal Windows (bottom of lower pod)
  const wOff = -e * 18;
  polys.push(
    ...makeBoxPolys(
      5.3,
      0,
      -0.6 + wOff,
      CAD_META.opticalWindowLengthMm,
      CAD_META.opticalWindowWidthMm,
      1.1,
      '#4B9C7C',
      '#A8E0C6',
      'optical_windows',
      0.92 * dimFactor('optical_windows')
    )
  );
  polys.push(
    ...makeBoxPolys(
      -6.7,
      0,
      -0.6 + wOff,
      CAD_META.tempWindowSizeMm,
      CAD_META.tempWindowSizeMm,
      1.1,
      '#7AB5BF',
      '#CBE8EE',
      'optical_windows',
      0.92 * dimFactor('optical_windows')
    )
  );

  // 08 Two Circular Charging Pogo Pads (represented as slim octagonal/square gold studs)
  for (const py of [-3.6, 3.6]) {
    polys.push(
      ...makeBoxPolys(
        -12.4,
        py,
        -0.5 + wOff,
        2.1,
        2.1,
        0.9,
        '#D9B382',
        '#F5DEC0',
        'charging_contacts',
        0.95 * dimFactor('charging_contacts')
      )
    );
  }

  // 02 Lower Enclosure Housing (34.0 x 21.6 x 3.95 mm)
  polys.push(
    ...makeBoxPolys(
      0,
      0,
      1.5 - e * 10,
      CAD_META.podOuterLengthMm,
      CAD_META.podOuterWidthMm,
      3.95,
      '#354145',
      'rgba(217,179,130,0.42)',
      'lower_housing',
      (xray ? 0.24 : 0.85) * dimFactor('lower_housing')
    )
  );

  // 06 Sensor module (internal SFH7072 + TMP119 package on B.Cu)
  polys.push(
    ...makeBoxPolys(
      5.3,
      0,
      1.1 - e * 4.5,
      7.5,
      3.9,
      0.9,
      '#6FA287',
      '#C2E5D3',
      'sensor_modules',
      0.96 * dimFactor('sensor_modules')
    )
  );
  polys.push(
    ...makeBoxPolys(
      -6.7,
      0,
      1.1 - e * 4.5,
      2.0,
      2.0,
      0.8,
      '#6AA8B5',
      '#D6F1F7',
      'sensor_modules',
      0.96 * dimFactor('sensor_modules')
    )
  );

  // 04 Internal PCB (30.0 x 17.0 x 0.70 mm)
  polys.push(
    ...makeBoxPolys(
      0,
      0,
      2.15 + e * 2.5,
      CAD_META.pcbSlotLengthMm,
      CAD_META.pcbSlotWidthMm,
      0.9,
      '#1F5943',
      '#75AD90',
      'internal_pcb',
      0.95 * dimFactor('internal_pcb')
    )
  );

  // Ghost Overlay: KiCad Rev2.0 PCB (44.0 x 26.0 mm) showing real overhang!
  if (showKicadGhost) {
    polys.push(
      ...makeBoxPolys(
        0,
        0,
        2.15 + e * 2.5,
        CAD_META.kicadPcbLengthMm,
        CAD_META.kicadPcbWidthMm,
        1.1,
        'rgba(212,129,99,0.16)',
        '#E27B5A',
        'kicad_ghost',
        0.92,
        true
      )
    );
  }

  // 05 Rechargeable Battery Bay (24.0 x 14.4 x 2.60 mm)
  polys.push(
    ...makeBoxPolys(
      -1.5,
      0,
      3.9 + e * 11,
      CAD_META.batteryBayLengthMm,
      CAD_META.batteryBayWidthMm,
      CAD_META.batteryBayHeightMm,
      '#B8894B',
      '#F3D9B1',
      'battery',
      0.92 * dimFactor('battery')
    )
  );

  if (showLipoGhost) {
    polys.push(
      ...makeBoxPolys(
        -1.5,
        0,
        4.6 + e * 11,
        CAD_META.lipoLengthMm,
        CAD_META.lipoWidthMm,
        CAD_META.lipoHeightMm,
        'rgba(212,129,99,0.14)',
        '#F2B04B',
        'lipo_ghost',
        0.9,
        true
      )
    );
  }

  // 03 Upper Enclosure Cover (34.0 x 21.6 x 2.30 mm)
  polys.push(
    ...makeBoxPolys(
      0,
      0,
      4.65 + e * 19,
      CAD_META.podOuterLengthMm,
      CAD_META.podOuterWidthMm,
      2.3,
      '#5C686C',
      'rgba(255,255,255,0.34)',
      'upper_cover',
      (xray ? 0.16 : 0.78) * dimFactor('upper_cover')
    )
  );

  // 10 Clasp Side Rails (38.71 x 2.4 mm at Y = ±12.2 mm) + end hinge bar
  for (const sy of [-12.2, 12.2]) {
    polys.push(
      ...makeBoxPolys(
        0,
        sy,
        5.5 + e * 24,
        CAD_META.claspLengthMm,
        2.4,
        3.2,
        '#727E82',
        'rgba(255,255,255,0.38)',
        'fastener',
        (xray ? 0.36 : 0.92) * dimFactor('fastener')
      )
    );
  }
  polys.push(
    ...makeBoxPolys(
      -16.8,
      0,
      6.8 + e * 24,
      5.1,
      CAD_META.claspOuterWidthMm,
      2.6,
      '#7B878B',
      'rgba(255,255,255,0.4)',
      'fastener',
      (xray ? 0.38 : 0.94) * dimFactor('fastener')
    )
  );

  return polys;
}

const FIT_BADGE: Record<CadFitCheckItem['status'], { label: string; fg: string; bg: string }> = {
  pass: { label: 'PASS', fg: 'var(--brand-sage)', bg: 'var(--brand-green-bg)' },
  tight: { label: 'TIGHT', fg: 'var(--brand-sand)', bg: 'var(--brand-amber-bg)' },
  fail: { label: 'RESIZE', fg: 'var(--brand-terracotta)', bg: 'var(--brand-pitta-bg)' },
  missing: { label: 'MISSING', fg: 'var(--brand-terracotta)', bg: 'var(--brand-pitta-bg)' },
  deferred: { label: 'DEFERRED', fg: 'var(--text-muted)', bg: 'var(--surface-inset)' },
};

export const HardwareCadScreen: React.FC = () => {
  const { goBack, navigate, openAsk } = useArovia();
  const [tab, setTab] = useState<'fit' | 'parts' | 'renders'>('fit');
  const [yaw, setYaw] = useState(-0.58);
  const [pitch, setPitch] = useState(0.52);
  const [autoSpin, setAutoSpin] = useState(true);
  const [explode, setExplode] = useState(32);
  const [xray, setXray] = useState(true);
  const [showKicadGhost, setShowKicadGhost] = useState(true);
  const [showLipoGhost, setShowLipoGhost] = useState(false);
  const [showDims, setShowDims] = useState(true);
  const [highlightLayer, setHighlightLayer] = useState<string | null>(null);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!autoSpin) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setYaw((y) => y + dt * 0.42);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoSpin]);

  const polys = useMemo(
    () => makeBandScene(explode, showKicadGhost, showLipoGhost, xray, highlightLayer),
    [explode, showKicadGhost, showLipoGhost, xray, highlightLayer]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 360;
    const h = 250;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle CAD grid backdrop
    ctx.strokeStyle = 'rgba(117,173,144,0.09)';
    ctx.lineWidth = 1;
    for (let x = 20; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 20; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const shiftZ = 14 - (explode / 100) * 6;
    const project = (p: Vec3) => {
      const pz = p.z + shiftZ;
      const x1 = p.x * cy - p.y * sy;
      const y1 = p.x * sy + p.y * cy;
      const y2 = y1 * cp - pz * sp;
      const z2 = y1 * sp + pz * cp;
      const fov = 260;
      const dist = 175 + z2;
      const scale = fov / Math.max(40, dist);
      return {
        sx: w / 2 + x1 * scale * 2.05,
        sy: h / 2 + 12 - y2 * scale * 2.05,
        depth: z2,
      };
    };

    const projected = polys.map((poly) => {
      const pp = poly.pts.map(project);
      const avgDepth = pp.reduce((s, q) => s + q.depth, 0) / pp.length;
      return { poly, pp, avgDepth };
    });

    // Painter's sort back-to-front (smaller depth farther when z points toward camera)
    projected.sort((a, b) => a.avgDepth - b.avgDepth);

    for (const { poly, pp } of projected) {
      ctx.save();
      ctx.globalAlpha = poly.alpha ?? 1;
      ctx.beginPath();
      pp.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
      ctx.closePath();
      ctx.fillStyle = poly.fill;
      ctx.fill();
      if (poly.dashed) ctx.setLineDash([4, 3]);
      ctx.strokeStyle = poly.stroke;
      ctx.lineWidth = poly.lineWidth ?? 0.7;
      ctx.stroke();
      ctx.restore();
    }

    if (showDims) {
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillStyle = 'rgba(217,179,130,0.92)';
      ctx.fillText('Pod 34.0 × 21.6 × 6.25 mm', 12, 18);
      ctx.fillStyle = 'rgba(117,173,144,0.92)';
      ctx.fillText('Loop 66.4 × 54.7 mm · Strap 22.0 mm', 12, h - 10);
      if (showKicadGhost) {
        ctx.fillStyle = '#E58A6C';
        ctx.fillText('KiCad 44 × 26 mm ↗', w - 118, 18);
      }
      if (showLipoGhost) {
        ctx.fillStyle = '#F2B04B';
        ctx.fillText('LP402030 30×20×4', w - 112, h - 10);
      }
    }
  }, [polys, yaw, pitch, explode, showDims, showKicadGhost, showLipoGhost]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setAutoSpin(false);
    dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setYaw(dragRef.current.yaw + dx * 0.012);
    setPitch(Math.max(-1.45, Math.min(1.45, dragRef.current.pitch + dy * 0.012)));
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const failCount = CAD_FIT_CHECKS.filter((c) => c.status === 'fail' || c.status === 'missing').length;
  const passCount = CAD_FIT_CHECKS.filter((c) => c.status === 'pass' || c.status === 'tight').length;

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Hardware CAD Twin"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => navigate({ name: 'engineering_lab', tab: 'pcb' })}
            className="text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer px-1.5 whitespace-nowrap"
            style={{ color: 'var(--brand-sage)' }}
          >
            PCB Lab
          </button>
        }
      />

      {/* Interactive 3D CAD Viewport */}
      <div
        className="rounded-[22px] overflow-hidden border relative"
        style={{
          background: 'linear-gradient(160deg, #131B1E 0%, #0D1214 100%)',
          borderColor: 'var(--border-accent)',
        }}
      >
        <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1">
          <div className="flex items-center gap-1.5">
            <Box size={13} style={{ color: 'var(--brand-sage)' }} />
            <span className="text-[10.5px] font-bold uppercase tracking-[0.08em]" style={{ color: '#D6DFDB' }}>
              {CAD_META.sourceFile}
            </span>
          </div>
          <span className="text-[10.5px]" style={{ color: '#8FA29B' }}>
            Drag to orbit
          </span>
        </div>

        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="w-full h-[228px] block cursor-grab active:cursor-grabbing touch-none"
          aria-label="Interactive 3D CAD view of Arovia smart band"
        />

        {/* Quick Camera Viewpoints */}
        <div className="flex items-center justify-between gap-1 px-2.5 pb-2.5">
          {[
            { label: 'Iso', fn: () => { setAutoSpin(false); setYaw(-0.58); setPitch(0.52); } },
            { label: 'Pod', fn: () => { setAutoSpin(false); setYaw(0.15); setPitch(-1.22); } },
            { label: 'Top', fn: () => { setAutoSpin(false); setYaw(0.0); setPitch(1.32); } },
            { label: 'Side', fn: () => { setAutoSpin(false); setYaw(1.56); setPitch(0.05); } },
          ].map((v) => (
            <button
              key={v.label}
              type="button"
              onClick={v.fn}
              className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer"
              style={{
                background: 'rgba(255,255,255,0.06)',
                borderColor: 'rgba(255,255,255,0.12)',
                color: '#E7EEEB',
              }}
            >
              {v.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            aria-label="Toggle auto rotate"
            className="w-8 h-[28px] rounded-lg border flex items-center justify-center cursor-pointer"
            style={{
              background: autoSpin ? 'rgba(117,173,144,0.22)' : 'rgba(255,255,255,0.06)',
              borderColor: autoSpin ? 'var(--brand-sage)' : 'rgba(255,255,255,0.12)',
              color: autoSpin ? '#9CD0B4' : '#CFD8D4',
            }}
          >
            <RotateCw size={13} className={autoSpin ? 'animate-spin' : ''} style={{ animationDuration: '6s' }} />
          </button>
        </div>
      </div>

      {/* Interactive Controls: Explode Slider + Toggles */}
      <div className="card-surface p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold flex items-center gap-1.5">
            <Layers size={14} style={{ color: 'var(--brand-sage)' }} />
            Exploded stackup
          </span>
          <span className="font-bold tabular-nums" style={{ color: 'var(--brand-sage)' }}>{explode}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={explode}
          onChange={(e) => setExplode(Number(e.target.value))}
          aria-label="Exploded view percentage"
          className="w-full accent-[#6FA287] cursor-pointer"
        />
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {[
            { label: 'X-Ray', active: xray, icon: Eye, fn: () => setXray((v) => !v) },
            { label: 'KiCad 44×26 Ghost', active: showKicadGhost, icon: Ruler, fn: () => setShowKicadGhost((v) => !v) },
            { label: 'LP402030 Ghost', active: showLipoGhost, icon: Box, fn: () => setShowLipoGhost((v) => !v) },
            { label: 'Labels', active: showDims, icon: Maximize2, fn: () => setShowDims((v) => !v) },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={b.fn}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer flex items-center gap-1"
              style={{
                background: b.active ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                borderColor: b.active ? 'var(--brand-sage)' : 'transparent',
                color: b.active ? 'var(--brand-sage)' : 'var(--text-muted)',
              }}
            >
              <b.icon size={11.5} />
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Key Alert Summary Banner */}
      <div
        className="card-surface p-3.5 flex items-start gap-2.5 border"
        style={{ borderColor: 'var(--brand-terracotta)' }}
      >
        <AlertTriangle size={18} style={{ color: 'var(--brand-terracotta)' }} className="shrink-0 mt-0.5" />
        <div className="text-[12.5px] leading-snug">
          <strong style={{ color: 'var(--text-primary)' }}>
            {failCount} enclosure↔PCB blockers caught before tooling
          </strong>
          <div className="text-muted-arovia mt-0.5">
            {passCount} optical/thermal cutouts pass, while Rev2.0 PCB (44×26 mm), LP402030 LiPo, and VG1040003D LRA exceed the current 34×21.6 mm CAD pod.
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card-inset flex p-1 rounded-full">
        {(
          [
            { id: 'fit', label: `Fit Check (${CAD_FIT_CHECKS.length})` },
            { id: 'parts', label: '10 Parts' },
            { id: 'renders', label: 'CAD Renders' },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="relative flex-1 py-2 rounded-full text-[12px] font-bold border-0 cursor-pointer bg-transparent"
              style={{ color: active ? '#F3EDE3' : 'var(--text-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="cadTabPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full pill-selected"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'fit' && (
        <div className="flex flex-col gap-2.5">
          {CAD_FIT_CHECKS.map((item) => {
            const st = FIT_BADGE[item.status];
            return (
              <div key={item.id} className="card-surface p-3.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-bold">{item.subsystem}</span>
                  <span
                    className="text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0"
                    style={{ background: st.bg, color: st.fg }}
                  >
                    {st.label}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 text-[11.5px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  <div><strong style={{ color: 'var(--text-muted)' }}>CAD:</strong> {item.cadSpec}</div>
                  <div><strong style={{ color: 'var(--text-muted)' }}>Elec:</strong> {item.elecSpec}</div>
                </div>
                <div className="text-[11.5px] font-semibold" style={{ color: st.fg }}>
                  Δ {item.delta}
                </div>
                <div className="text-muted-arovia leading-snug pt-0.5">{item.recommendation}</div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'parts' && (
        <div className="flex flex-col gap-2">
          <div className="text-[11.5px] px-1" style={{ color: 'var(--text-muted)' }}>
            Tap any sub-assembly to isolate it in the 3D viewer above.
          </div>
          {CAD_SUBASSEMBLIES.map((part) => {
            const selected = highlightLayer === part.id;
            return (
              <button
                key={part.id}
                type="button"
                onClick={() => setHighlightLayer((prev) => (prev === part.id ? null : part.id))}
                className="card-surface p-3.5 text-left border cursor-pointer flex flex-col gap-1 transition"
                style={{ borderColor: selected ? 'var(--brand-sage)' : 'var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 rounded-md text-[10.5px] font-bold flex items-center justify-center shrink-0 tabular-nums"
                      style={{ background: part.color, color: '#FAF7F2' }}
                    >
                      {part.code}
                    </span>
                    <span className="text-[13.5px] font-bold truncate">{part.name}</span>
                  </div>
                  {part.status === 'ok' ? (
                    <CheckCircle2 size={15} style={{ color: 'var(--brand-sage)' }} className="shrink-0" />
                  ) : (
                    <AlertTriangle
                      size={15}
                      style={{ color: part.status === 'mismatch' ? 'var(--brand-terracotta)' : 'var(--brand-sand)' }}
                      className="shrink-0"
                    />
                  )}
                </div>
                <div className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--brand-sand)' }}>
                  {part.dimensionsMm}
                </div>
                <div className="text-muted-arovia leading-snug">{part.role}</div>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'renders' && (
        <div className="grid grid-cols-1 gap-3">
          {CAD_RENDER_GALLERY.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => setZoomImg(asset.src)}
              className="card-surface overflow-hidden p-0 text-left border cursor-pointer"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="bg-[#232A34] flex items-center justify-center">
                <img
                  src={asset.src}
                  alt={asset.title}
                  className="w-full h-[184px] object-contain"
                />
              </div>
              <div className="p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold">{asset.title}</span>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
                    {asset.subtitle}
                  </span>
                </div>
                <p className="text-muted-arovia m-0 mt-1">{asset.caption}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() =>
          openAsk({
            label: 'Hardware CAD & Fit Check',
            screenName: 'hardware_cad',
            prefillPrompt: 'Does the PCB fit the CAD enclosure?',
          })
        }
        className="btn-outline-sage w-full"
      >
        Ask Arovia about CAD ↔ PCB fit
      </button>

      {/* Lightbox */}
      {zoomImg && (
        <div
          className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomImg(null)}
        >
          <button
            type="button"
            aria-label="Close image preview"
            onClick={() => setZoomImg(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center bg-white/15 border-0 text-white cursor-pointer"
          >
            <X size={20} />
          </button>
          <img src={zoomImg} alt="CAD detail" className="max-w-full max-h-[82%] object-contain rounded-xl" />
        </div>
      )}
    </div>
  );
};
