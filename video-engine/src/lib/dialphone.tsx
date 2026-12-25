import React from 'react';

/**
 * DIALPHONE (net-new 2026-12-24, "Your Thumb Takes Back The Photo").
 *
 * A faceless graphite smartphone seen in 2.5D whose glass raises N knurled control dials. Faceless on purpose:
 * a tool is never a character and software never gets a face. Reusable for any settings, controls or
 * automation story (a camera's manual mode, a thermostat, a car's assists).
 *
 * Geometry is local: the phone face is 640 x 1180 centred on (0, 0) before `s`. `tilt` (degrees) lays the
 * face back from the viewer: the face is squashed by cos(tilt) and each dial is a cylinder whose side wall
 * shows depth * sin(tilt) * rise, so the knurled walls read when the dials stand up. Dial labels are
 * BILLBOARDED on tabs above each rim (never printed on the knurled face), so a tilt can't foreshorten them.
 *
 * Params: dials [{label, color?, r?}], rise 0..1 (centre-out stagger with anticipation and overshoot),
 * turn[] degrees per dial, clickAt[] frames (a click ring per dial), layer 0..1 (a flat silver plate that
 * slides under the dials), preview (render prop (w, h) for the viewfinder), flash 0..1, zoom ('1X' | '2X' |
 * '8X', drawn as a ring chip under the dial row when zoomP > 0), explode 0..1 (layers pulled apart
 * vertically for an exploded view), siri 0..1 (a small violet badge glow), shutterFlip 0..1 (the round
 * shutter button turns over from AUTO to MANUAL on a hinge, AUTO still printed on its back; past 1 it keeps
 * spinning, 3 lands on MANUAL again), seams 0..1 (filled recessed wells open in the glass before the dials rise),
 * grain 0..1 (coarse viewfinder grain). There is no separate MANUAL toggle: the shutter button is the one mode
 * state on screen (2026-12-24 panel r1: a toggle reading ON beside a button reading AUTO contradicted itself).
 */
export const DP = {
  graphite: '#2E3036', graphiteL: '#4A4D56', alu: '#8C9099', aluL: '#C4C8CF', glass: '#12141A', bone: '#EDE7DA',
  boneD: '#C9C1B0', yellow: '#FFC531', yellowD: '#C9921A', silver: '#AEB4C2', dash: '#6C7280', violet: '#B7A6F0',
  violetInk: '#4B3F8C', rim: '#9FB4FF', shadow: '#10132B', ink: '#15161D',
};

export type DialSpec = {label: string; color?: string; r?: number};
export const DIALPHONE_DIALS: DialSpec[] = [
  {label: 'SHUTTER'}, {label: 'ISO'}, {label: 'EXP', color: DP.yellow, r: 72}, {label: 'WB'}, {label: 'FOCUS'},
];
export const DP_FACE = {w: 640, h: 1180, rowY: -340, spacing: 120, vf: {x: -280, y: -210, w: 560, h: 500}, shutterY: 440};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const spring = (t: number) => {
  // anticipation dip, overshoot about 8 percent, settle
  if (t <= 0) return 0;
  if (t < 0.18) return -0.08 * Math.sin((t / 0.18) * Math.PI);
  const u = (t - 0.18) / 0.82;
  return 1 - Math.exp(-5.2 * u) * Math.cos(u * 7.5);
};

/** the screen-space centre of dial i (before the phone's own translate/scale), for parenting a thumb to it */
export const dialCentre = (i: number, n: number, tilt: number, rise = 1, depth = 40): {x: number; y: number; top: number} => {
  const fy = Math.cos((tilt * Math.PI) / 180), sy = Math.sin((tilt * Math.PI) / 180);
  const x = (i - (n - 1) / 2) * DP_FACE.spacing;
  const y = DP_FACE.rowY * fy;
  return {x, y, top: y - depth * sy * rise};
};

const Dial: React.FC<{cx: number; cy: number; r: number; fy: number; wall: number; turn: number; color: string; label?: string;
  labelFs: number; id: string; ring: number; glow: number; rimOp: number; lift?: number}> = ({cx, cy, r, fy, wall, turn, color, label, labelFs, id, ring, glow, rimOp, lift = 0}) => {
  const ry = Math.max(4, r * fy);
  const top = cy - wall;
  const yellow = color === DP.yellow;
  const side = yellow ? DP.yellowD : DP.boneD;
  const knurls = Array.from({length: 28}).map((_, k) => {
    const a = ((turn + k * (360 / 28)) * Math.PI) / 180;
    if (Math.sin(a) <= 0.05) return null;
    const x = cx + r * Math.cos(a);
    return <line key={k} x1={x} y1={top + ry * Math.sin(a)} x2={x} y2={cy + ry * Math.sin(a)} stroke={DP.ink} strokeWidth={2.2} opacity={0.45 * Math.sin(a)} />;
  });
  const ta = ((turn - 90) * Math.PI) / 180;
  const tw = label ? label.length * labelFs * 0.62 + 26 : 0;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={side} /><stop offset="0.35" stopColor={color} /><stop offset="1" stopColor={DP.shadow} stopOpacity={0.9} />
        </linearGradient>
        <radialGradient id={`${id}t`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} /><stop offset="0.5" stopColor={color} /><stop offset="1" stopColor={side} />
        </radialGradient>
      </defs>
      {/* contact shadow on the glass, to the lower right (key top left) */}
      <ellipse cx={cx + 8 + wall * 0.25} cy={cy + 6} rx={r * 1.08} ry={ry * 1.1} fill={DP.shadow} opacity={0.55 * clamp01(wall / 6 + 0.3)} />
      {glow > 0.01 && <ellipse cx={cx} cy={top} rx={r * 1.7} ry={ry * 1.7} fill={DP.yellow} opacity={0.28 * glow} />}
      {wall > 0.5 && (
        <g>
          <path d={`M ${cx - r} ${top} L ${cx - r} ${cy} A ${r} ${ry} 0 0 0 ${cx + r} ${cy} L ${cx + r} ${top} Z`} fill={`url(#${id}s)`} stroke={DP.ink} strokeWidth={4} />
          {knurls}
        </g>
      )}
      <ellipse cx={cx} cy={top} rx={r} ry={ry} fill={`url(#${id}t)`} stroke={DP.ink} strokeWidth={4} />
      <ellipse cx={cx} cy={top} rx={r - 3} ry={Math.max(2, ry - 3)} fill="none" stroke={DP.rim} strokeWidth={3} opacity={0.9 * rimOp} />
      <ellipse cx={cx} cy={top} rx={r * 0.62} ry={ry * 0.62} fill="none" stroke={DP.ink} strokeWidth={2} opacity={0.35} />
      <line x1={cx} y1={top} x2={cx + 0.8 * r * Math.cos(ta)} y2={top + 0.8 * ry * Math.sin(ta)} stroke={DP.ink} strokeWidth={yellow ? 7 : 5} strokeLinecap="round" />
      {ring > 0.01 && ring < 1 && (
        <ellipse cx={cx} cy={top} rx={r + 10 + 46 * ring} ry={ry + (10 + 46 * ring) * fy} fill="none" stroke={DP.yellow} strokeWidth={10 * (1 - ring) + 2} opacity={1 - ring} />
      )}
      {label && (
        <g transform={`translate(${cx} ${top - ry - labelFs * 0.9 - lift})`}>
          <rect x={-tw / 2 + 4} y={-labelFs * 0.62 + 5} width={tw} height={labelFs * 1.25} rx={8} fill={DP.shadow} opacity={0.45} />
          <rect x={-tw / 2} y={-labelFs * 0.62} width={tw} height={labelFs * 1.25} rx={8} fill={DP.graphite} stroke={yellow ? DP.yellow : DP.bone} strokeWidth={2} />
          <text x={0} y={labelFs * 0.36} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={labelFs} fill={DP.bone}>{label}</text>
        </g>
      )}
    </g>
  );
};

export type DialPhoneProps = {
  x: number; y: number; s?: number; f: number; tilt?: number; rot?: number;
  dials?: DialSpec[]; rise?: number; turn?: number[]; clickAt?: number[]; glowDial?: number[];
  layer?: number; layerLabel?: string; preview?: (w: number, h: number) => React.ReactNode; flash?: number;
  /** grain 0..1: a coarse high-contrast speckle over the viewfinder (reads at phone size) */
  grain?: number;
  zoom?: '1X' | '2X' | '8X'; zoomP?: number; explode?: number; siri?: number; shutterFlip?: number; showShutter?: boolean;
  seams?: number; labels?: boolean; labelFs?: number; id: string; screenOn?: number; scan?: number;
  /** beat cues (frames): the phone reacts with its body on each, a lift, a lean and a settle (it has no face to act with) */
  cues?: number[];
};

export const DialPhone: React.FC<DialPhoneProps> = ({
  x, y, s = 1, f, tilt = 0, rot = 0, dials = DIALPHONE_DIALS, rise = 1, turn = [], clickAt = [], glowDial = [], layer = 0,
  layerLabel = 'APPLE PROCESSING', preview, flash = 0, zoom, zoomP = 0, explode = 0, siri = 0, shutterFlip = 0, showShutter = true,
  seams = 0, labels = true, labelFs = 30, id, screenOn = 1, scan = -1, cues = [], grain = 0,
}) => {
  let near = -999;
  for (const c of cues) if (f >= c - 3 && (near < -900 || Math.abs(f - c) < Math.abs(f - near))) near = c;
  const d = f - near;
  const act = near > -900 && d >= -3 && d < 30 ? (d < 0 ? -0.3 * (d + 3) / 3 : Math.exp(-d / 8) * Math.sin(d / 2.4)) : 0;
  const T = (tilt * Math.PI) / 180;
  const fy = Math.cos(T), sy = Math.sin(T);
  const {w, h, vf} = DP_FACE;
  const n = dials.length;
  const ex = clamp01(explode);
  const bodyDy = 240 * ex, layerDy = 70 * ex, dialDy = -160 * ex, siriDx = 420 * ex;
  const depth = 40, thick = 34;
  const faceH = h * fy;
  const order = Array.from({length: n}, (_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2));
  const lit = clamp01(screenOn);
  return (
    <g transform={`translate(${x} ${y - 14 * act * s}) rotate(${rot + 1.6 * act}) scale(${s})`}>
      {/* the body: a graphite slab with a brushed aluminium edge, seen with its thickness under the face */}
      <g transform={`translate(0 ${bodyDy})`}>
        <ellipse cx={18} cy={faceH / 2 + thick * sy + 22} rx={w * 0.58} ry={46 + 40 * fy} fill={DP.shadow} opacity={0.6} />
        <rect x={-w / 2} y={-faceH / 2 + thick * sy * 0.2} width={w} height={faceH + thick * Math.max(0.25, sy)} rx={80 * Math.max(0.45, fy)} fill={DP.alu} stroke={DP.ink} strokeWidth={5} />
        <rect x={-w / 2 + 10} y={faceH / 2 - 6} width={w - 20} height={Math.max(8, thick * sy)} rx={10} fill={DP.aluL} opacity={0.35} />
        <rect x={w / 2 - 4} y={-faceH * 0.28} width={12} height={faceH * 0.12} rx={5} fill={DP.alu} stroke={DP.ink} strokeWidth={3} />
        <rect x={-w / 2} y={-faceH / 2} width={w} height={faceH} rx={80 * Math.max(0.45, fy)} fill={DP.graphite} stroke={DP.ink} strokeWidth={5} />
        {/* brushed lines */}
        {Array.from({length: 9}).map((_, i) => (
          <line key={i} x1={-w / 2 + 30} x2={w / 2 - 30} y1={-faceH / 2 + 8 + i * 2.2} y2={-faceH / 2 + 8 + i * 2.2} stroke={DP.graphiteL} strokeWidth={1} opacity={0.5} />
        ))}
        {/* cool rim on the top and right edges so the slab separates from an indigo field */}
        <path d={`M ${-w / 2 + 70} ${-faceH / 2 + 2} L ${w / 2 - 60} ${-faceH / 2 + 2} Q ${w / 2 - 2} ${-faceH / 2 + 2} ${w / 2 - 2} ${-faceH / 2 + 60 * fy} L ${w / 2 - 2} ${faceH / 2 - 70 * fy}`}
          fill="none" stroke={DP.rim} strokeWidth={4} opacity={0.9} />
        {/* the glass */}
        <rect x={-w / 2 + 22} y={-faceH / 2 + 22 * fy} width={w - 44} height={faceH - 44 * fy} rx={62 * Math.max(0.45, fy)} fill={DP.glass} stroke={DP.ink} strokeWidth={3} />
        <rect x={-w / 2 + 40} y={-faceH / 2 + 34 * fy} width={w * 0.5} height={faceH * 0.18} rx={30 * fy} fill="#FFFFFF" opacity={0.05} />
        {/* three-lens cluster in the BOTTOM-LEFT corner (2026-12-24 panel r1: in the top corner it sat under the FOCUS and WB
            tabs in every studio shot; the dial row and its billboard tabs own the top of the face, the shutter owns bottom centre) */}
        <g transform={`translate(${-w / 2 + 104} ${faceH / 2 - 96 * fy}) scale(0.86 ${0.86 * fy})`}>
          <rect x={-64} y={-64} width={128} height={128} rx={34} fill={DP.graphiteL} stroke={DP.ink} strokeWidth={4} />
          {[[-26, -26], [26, -26], [-26, 26]].map(([lx, ly], i) => (
            <g key={i}><circle cx={lx} cy={ly} r={22} fill={DP.ink} stroke={DP.alu} strokeWidth={4} /><circle cx={lx} cy={ly} r={10} fill="#2A3E6B" /><circle cx={lx - 6} cy={ly - 6} r={4} fill="#FFFFFF" opacity={0.7} /></g>
          ))}
          <circle cx={26} cy={26} r={9} fill={DP.bone} opacity={0.6} />
        </g>
        {/* the viewfinder preview */}
        <g transform={`translate(0 ${vf.y * fy}) scale(1 ${fy}) translate(0 ${-vf.y})`}>
          <clipPath id={`${id}vf`}><rect x={vf.x} y={vf.y} width={vf.w} height={vf.h} rx={20} /></clipPath>
          <g clipPath={`url(#${id}vf)`} opacity={lit}>
            <g transform={`translate(${vf.x} ${vf.y})`}>{preview ? preview(vf.w, vf.h) : <rect width={vf.w} height={vf.h} fill="#3A4A8C" />}</g>
            {grain > 0.01 && (
              <g opacity={clamp01(grain)}>
                <filter id={`${id}gr`} x="0" y="0" width="1" height="1">
                  <feTurbulence type="fractalNoise" baseFrequency="0.2" numOctaves="1" seed={Math.floor(f / 2) % 97} />
                  <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  9 0 0 0 -5.0" />
                </filter>
                <filter id={`${id}gk`} x="0" y="0" width="1" height="1">
                  <feTurbulence type="fractalNoise" baseFrequency="0.2" numOctaves="1" seed={(Math.floor(f / 2) + 41) % 97} />
                  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 4.0" />
                </filter>
                <rect x={vf.x} y={vf.y} width={vf.w} height={vf.h} fill="#000" filter={`url(#${id}gk)`} opacity={0.9} />
                <rect x={vf.x} y={vf.y} width={vf.w} height={vf.h} fill="#fff" filter={`url(#${id}gr)`} opacity={0.95} />
              </g>
            )}
            {flash > 0.01 && <rect x={vf.x} y={vf.y} width={vf.w} height={vf.h} fill="#FFFFFF" opacity={clamp01(flash)} />}
          </g>
          <rect x={vf.x} y={vf.y} width={vf.w} height={vf.h} rx={20} fill="none" stroke={DP.bone} strokeWidth={4} opacity={0.6 + 0.4 * lit} />
          {[[vf.x + 14, vf.y + 14, 1, 1], [vf.x + vf.w - 14, vf.y + 14, -1, 1], [vf.x + 14, vf.y + vf.h - 14, 1, -1], [vf.x + vf.w - 14, vf.y + vf.h - 14, -1, -1]].map(([cx, cy, dx, dy], i) => (
            <path key={i} d={`M ${cx} ${cy + 30 * dy} L ${cx} ${cy} L ${cx + 30 * dx} ${cy}`} stroke={DP.bone} strokeWidth={4} fill="none" opacity={0.8 * lit} />
          ))}
          {/* the glass seams the dials rise out of: CLOSED, FILLED recessed wells (dark floor, inner shadow on the key side,
              a lit lower-right lip), never open outline arcs (2026-12-24 panel r1: dashed rim strokes read as a wireframe) */}
          {seams > 0.01 && dials.map((_, i) => {
            const cx = (i - (n - 1) / 2) * DP_FACE.spacing;
            const rr = (dials[i].r ?? 46) + 7;
            const cy = DP_FACE.rowY;
            return (
              <g key={i} opacity={clamp01(seams)}>
                <circle cx={cx} cy={cy} r={rr} fill="#06070B" stroke={DP.ink} strokeWidth={3} />
                <path d={`M ${cx - rr + 2} ${cy + 4} A ${rr - 2} ${rr - 2} 0 0 1 ${cx + rr - 2} ${cy + 4} A ${rr - 2} ${rr * 0.55} 0 0 0 ${cx - rr + 2} ${cy + 4} Z`} fill="#000000" opacity={0.65} />
                <circle cx={cx} cy={cy} r={rr * 0.72} fill="#1A1D26" opacity={0.55} />
                <path d={`M ${cx + rr * 0.97} ${cy + rr * 0.26} A ${rr} ${rr} 0 0 1 ${cx - rr * 0.26} ${cy + rr * 0.97}`} fill="none" stroke={DP.rim} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
              </g>
            );
          })}
          {showShutter && (() => {
            // shutterFlip 0 = AUTO, 1 = MANUAL; values past 1 keep turning (3 = one full extra spin landing on MANUAL)
            const fl = Math.max(0, shutterFlip);
            const sc = Math.cos(fl * Math.PI);
            const manual = (fl + 0.5) % 2 >= 1;
            const face = manual ? 'MANUAL' : 'AUTO';
            return (
              <g transform={`translate(0 ${DP_FACE.shutterY})`}>
                <circle cx={0} cy={0} r={66} fill={DP.graphiteL} stroke={DP.ink} strokeWidth={4} />
                <g transform={`scale(1 ${Math.max(0.04, Math.abs(sc))})`}>
                  <circle cx={0} cy={0} r={54} fill={manual ? DP.yellow : DP.bone} stroke={DP.ink} strokeWidth={4} />
                  <text x={0} y={face === 'AUTO' ? 9 : 8} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={face === 'AUTO' ? 26 : 20} fill={DP.ink}>{face}</text>
                </g>
              </g>
            );
          })()}
        </g>
        {siri > 0.01 && ex < 0.01 && (
          <g transform={`translate(${-w / 2 + 92} ${-faceH / 2 + 82 * fy})`}>
            <circle r={44} fill={DP.violet} opacity={0.35 * siri} />
            <circle r={26} fill={DP.violet} stroke={DP.violetInk} strokeWidth={3} />
            <path d="M -12 2 Q -6 -12 0 2 Q 6 16 12 2" stroke={DP.violetInk} strokeWidth={4} fill="none" />
          </g>
        )}
      </g>
      {/* the flat silver automatic layer: no face, no menace, a rounded rectangle that slides in under the dials */}
      {layer > 0.01 && (
        <g transform={`translate(${(1 - clamp01(layer)) * -760} ${DP_FACE.rowY * fy + 60 * fy + layerDy})`} opacity={Math.min(1, layer * 2)}>
          <rect x={-w / 2 + 6} y={-70 * fy + 10} width={w - 12} height={150 * fy} rx={26 * fy} fill={DP.shadow} opacity={0.4} />
          <rect x={-w / 2 + 2} y={-80 * fy} width={w - 4} height={150 * fy} rx={26 * fy} fill={DP.silver} fillOpacity={0.82} stroke={DP.dash} strokeWidth={4} strokeDasharray="18 10" />
          <text x={0} y={-80 * fy + 150 * fy - 18} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={26} fill={DP.ink} opacity={0.85}>{layerLabel}</text>
          {scan >= 0 && scan <= 1 && <rect x={-w / 2 + 2 + (w - 20) * scan} y={-80 * fy} width={14} height={150 * fy} fill="#FFFFFF" opacity={0.7} />}
        </g>
      )}
      {siri > 0.01 && ex > 0.01 && (
        <g transform={`translate(${-w / 2 + 60 - siriDx * 0.55} ${-40})`}>
          <ellipse cx={10} cy={70} rx={70} ry={16} fill={DP.shadow} opacity={0.5} />
          <circle r={70} fill={DP.violet} opacity={0.3 * siri} />
          <circle r={50} fill={DP.violet} stroke={DP.violetInk} strokeWidth={4} />
          <path d="M -24 4 Q -12 -24 0 4 Q 12 32 24 4" stroke={DP.violetInk} strokeWidth={6} fill="none" />
        </g>
      )}
      {/* the dials, centre-out stagger */}
      <g transform={`translate(0 ${dialDy})`}>
        {order.map((i, k) => {
          const spec = dials[i];
          const r = spec.r ?? 46;
          const rk = spring(clamp01(rise * 1.6 - k * 0.15));
          const c = dialCentre(i, n, tilt, 0, depth);
          const wall = Math.max(0, depth * sy * rk + 12 * fy * clamp01(rk));
          const ca = clickAt[i] ?? -999;
          const ring = ca > -999 ? clamp01((f - ca) / 14) : 0;
          const shiver = ca > -999 && f >= ca && f < ca + 8 ? 2 * Math.sin((f - ca) * 2.6) * (1 - (f - ca) / 8) : 0;
          return (
            <g key={i} transform={`translate(${shiver} 0)`} opacity={clamp01(rise * 6 - k * 0.6)}>
              <Dial cx={c.x} cy={c.y} r={r} fy={fy} wall={wall} turn={turn[i] ?? 0} color={spec.color ?? DP.bone} label={labels ? spec.label : undefined}
                labelFs={labelFs} id={`${id}d${i}`} ring={ring} glow={glowDial[i] ?? 0} rimOp={1} lift={i % 2 === 1 ? labelFs * 1.5 : 0} />
            </g>
          );
        })}
      </g>
      {zoom && zoomP > 0.01 && (
        <g transform={`translate(${-vf.w / 2 + 150} ${(vf.y + vf.h - 56) * fy}) scale(0.8)`} opacity={clamp01(zoomP)}>
          <rect x={-170} y={-34} width={340} height={68} rx={34} fill={DP.graphite} stroke={DP.bone} strokeWidth={3} />
          {(['1X', '2X', '8X'] as const).map((z, i) => (
            <g key={z}>
              <circle cx={-110 + i * 110} cy={0} r={28} fill={z === zoom ? DP.bone : DP.graphiteL} stroke={DP.ink} strokeWidth={3} />
              <text x={-110 + i * 110} y={9} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight={800} fontSize={24} fill={z === zoom ? DP.ink : DP.bone}>{z}</text>
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
