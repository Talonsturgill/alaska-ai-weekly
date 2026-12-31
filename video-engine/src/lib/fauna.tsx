import React from 'react';
import {INK} from './Character';
import {tones, FormGradient, RimLight, ContactShadow, LIGHT, MotionBlur} from './lighting';
import {makeSpine, smoothPath, FishSurface, FinMembrane, FishSkin, CHROME_SKIN, FINK} from './fishcraft';

// =============================================================================
// FAUNA — the Alaska bestiary. The cast library had exactly one animal (the sled
// dog team, inline in an episode). Alaska stories constantly want wildlife, so
// this is the seed of a growing bestiary: land / air / water, each a bespoke,
// parameterized, idle-animated creature built to the depth-lighting bar
// (tones()/RimLight/ContactShadow) so it reads lit, not like flat clip-art.
//
// LIBRARY DOCTRINE (rebalanced 2026-07-20): CAST from this bestiary by default —
// reuse with fresh staging is the point. Grow it when a story finds a real gap
// (see prompts/dispatch_routine.md §4.3a and lib/ASSET_MANIFEST.md).
//
// Convention: each creature draws in a local space with feet/belly near y=0,
// facing right by default; callers place with x/y/scale/facing and pass frame.
// =============================================================================

const uid = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `fa${(h >>> 0).toString(36)}`;
};

// ---------------------------------------------------------------- MOOSE
// The bull moose, REDRAWN FROM REFERENCE 2026-11-18 (machine pass). The July shelf moose had a
// barrel body on short posts, a short head and floppy antlers, and the panel read it as a bison
// twice: J1 on 10-03 ("a bison or wildebeest: humped barrel body, floppy ear-like antlers, no
// bell, no long drooping muzzle") and J1 and J3 on 11-18 ("moose silhouette reads as a bison",
// "moose does not amble" while it slid across S7 on frozen legs). This one takes the anatomy of
// Ep1003's BullMoose, the episode-local moose that was drawn from reference after the first
// complaint: long pale stockinged legs, a body short against them, a HIGH SHOULDER HUMP falling
// to a low rump, a long drooping head with a bulbous overhanging muzzle, the dewlap bell, and
// broad palmate antlers with tines along the palm. It keeps the old footprint (about 370 x 260
// local units, feet on y=0, facing right), so every caller's scale still fits.
//
// Motion, all deterministic in `f` and the caller's numbers:
//   - idle: breath, head bob, ear flick, tail swish, a swinging bell;
//   - `walk` (NEW 2026-11-18): the gait phase in FRAMES WALKED. Pass a value that advances
//     while the moose travels (e.g. `f` during the move) and holds when it stops. Jointed legs
//     step in the moose's lateral sequence (left hind, left fore, right hind, right fore), the
//     knee folds on the forward swing, the body rises and dips twice a stride and the head
//     nods. `stride` (0..1, default 1) scales it, so a stop can ease to 0 instead of freezing.
//   - `graze` (NEW 2026-11-18, 0..1): the head swings down from the shoulder to browse, so a
//     scene never has to hide the head behind a prop;
//   - `emotion` calm/wary (ear set and brow), `bumpKick` 0..1 (squash-and-stagger comic recoil,
//     2026-07-19) and `alert` 0..1 (ears up, head raised, nostril flare, 2026-07-20) as before.
// A moose that travels across a shot should be given `walk`; sliding the same drawing on frozen
// legs is what the 11-18 panel docked.
export const Moose: React.FC<{x: number; y: number; scale?: number; f: number; facing?: 1 | -1; emotion?: 'calm' | 'wary'; bumpKick?: number; alert?: number; walk?: number; stride?: number; graze?: number}> = ({
  x, y, scale = 1, f, facing = 1, emotion = 'calm', bumpKick = 0, alert = 0, walk, stride = 1, graze = 0,
}) => {
  const id = uid(`moose${x}${y}`);
  const hid = uid(`mooseh${x}${y}`);
  const fur = tones('#4A3326');       // dark brown coat
  const leg = tones('#B8A587');       // pale grey-tan stockings
  const ant = tones('#D9C9A2');       // antler bone
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const bumped = clamp(bumpKick);
  const al = clamp(alert);
  const gz = clamp(graze);
  const st = walk === undefined ? 0 : clamp(stride);
  const ph = ((walk ?? 0) / 32) * Math.PI * 2;
  const breathe = Math.sin(f / 18) * 2;
  const bob = 3 * Math.sin(f / 26) - bumped * 10;
  const earFlick = (emotion === 'wary' ? 8 * Math.sin(f / 5) : 3 * Math.sin(f / 18)) - bumped * 22 - al * 26;
  const tail = 6 * Math.sin(f / 9);
  const rise = -st * 4 * Math.abs(Math.sin(ph));            // the body lifts over each planted leg
  const nod = st * 4 * Math.sin(2 * ph + 0.8);
  const headRot = 62 * gz + nod + bob * 0.4 - bumped * 16 - al * 14;
  // squash-and-stagger: a lateral shove + a volume-preserving squash at the moment of impact
  const staggerX = -bumped * 68 * facing;
  const sx = 1 + bumped * 0.26;
  const sy = 1 - bumped * 0.2;
  // one leg: hip at (hx, -160), thigh 98 to the knee, cannon 62 to the hoof. `off` is its phase
  // in the lateral walk; it swings forward (negative rotation, the drawing faces right) and its
  // knee folds while it travels forward.
  const Leg = (hx: number, off: number, near: boolean, rear: boolean) => {
    const q = ph + off * Math.PI * 2;
    // a hind leg stands on an angled hock even at rest; a foreleg stands nearly plumb
    const swing = -st * 20 * Math.sin(q) + (rear ? -7 : 0);
    const fold = st * (rear ? 26 : 36) * Math.max(0, Math.cos(q)) + (rear ? 15 : 0);
    const tone = near ? leg.base : leg.shade;
    return (
      <g key={`${hx}`} transform={`translate(${hx},-160) rotate(${swing})`}>
        <g transform={`translate(0,98) rotate(${fold})`}>
          <path d="M-10,0 L-8,50 L9,50 L10,0 Z" fill={tone} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-12,48 L13,48 L15,62 L-12,62 Z" fill="#2A2018" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        </g>
        <path d={rear ? 'M-18,0 C-22,40 -8,70 -10,98 L10,98 C10,66 16,36 16,0 Z' : 'M-15,0 L-10,98 L10,98 L15,0 Z'}
          fill={tone} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {/* the knee knob: fill only, so it covers the seam and reads as a joint, not a bolt */}
        <g transform={`translate(0,98) rotate(${fold})`}>
          <ellipse cx={1} cy={2} rx={10} ry={12} fill={tone} />
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(${x + staggerX},${y}) scale(${scale * facing * sx},${scale * sy})`}>
      <g transform="scale(0.75)">
        <FormGradient id={id} t={fur} />
        <FormGradient id={hid} t={fur} softness={0.5} />
        <ContactShadow cx={0} cy={4} rx={210} ry={20} opacity={0.36} blur={12} />
        {/* the neck, drawn BEHIND the body so the hump covers its root (no collar seam) */}
        <g transform={`translate(0,${breathe * 0.5 + rise}) rotate(${headRot} 120 -252)`}>
          <path d="M70,-330 C120,-330 160,-300 176,-266 L168,-220 C140,-198 104,-196 80,-214 Z" fill={fur.base} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M120,-318 C150,-300 168,-282 174,-266" fill="none" stroke={fur.key} strokeWidth={6} opacity={0.5} strokeLinecap="round" />
        </g>
        {/* far legs (right hind, right fore), darker */}
        {Leg(-118, 0.5, false, true)}
        {Leg(70, 0.75, false, false)}
        <g transform={`translate(0,${breathe * 0.5 + rise})`}>
          {/* body: short against the legs, high shoulder hump falling to a low rump */}
          <path d="M-182,-196 C-196,-240 -150,-262 -80,-262 C-30,-270 10,-326 70,-342 C120,-344 150,-300 160,-250 C166,-214 150,-162 60,-150 L-120,-150 C-160,-152 -176,-170 -182,-196 Z"
            fill={`url(#${id})`} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M-160,-200 C-150,-240 -90,-252 -40,-256 C0,-270 40,-322 80,-330 C40,-312 10,-268 -30,-246 C-90,-238 -140,-230 -160,-200 Z" fill={fur.key} opacity={0.5} />
          <path d="M-150,-160 C-60,-150 40,-150 92,-158 L84,-151 C40,-145 -60,-143 -150,-151 Z" fill={fur.shade} />
          <RimLight d="M-80,-262 C-30,-270 10,-326 70,-342" w={4} opacity={0.5} />
          {/* tail */}
          <g transform={`translate(-182,-200) rotate(${tail})`}>
            <path d="M0,0 q-18,10 -10,40" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          </g>
        </g>
        {/* near legs (left hind, left fore) */}
        {Leg(-150, 0, true, true)}
        {Leg(104, 0.25, true, false)}
        {/* neck and head, pivoting at the shoulder: graze swings it down, alert lifts it */}
        <g transform={`translate(0,${breathe * 0.5 + rise}) rotate(${headRot} 120 -252)`}>
          <g transform="translate(150,-262)">
            {/* far antler */}
            <g transform={`rotate(${bumped * 10} 30 -40)`}>
              <path d="M18,-34 C0,-86 40,-118 92,-112 L100,-130 L108,-110 L120,-124 L124,-102 L138,-108 C130,-78 84,-58 36,-44 Z" fill={ant.shade} stroke={INK} strokeWidth={5} strokeLinejoin="round" transform="translate(-26,6) scale(0.92)" />
            </g>
            {/* head: long and drooping, with the bulbous overhanging muzzle */}
            <path d="M-6,-26 C30,-44 84,-36 120,-6 C138,10 140,44 116,56 C96,64 70,48 50,44 C30,40 6,36 -6,26 Z" fill={`url(#${hid})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d="M60,-30 C90,-26 116,-10 124,8 C110,-2 84,-14 56,-18 Z" fill={fur.key} opacity={0.55} />
            <ellipse cx={118} cy={26} rx={6} ry={4} fill="#1A120C" />
            {al > 0.3 && <path d="M120,18 q10,-4 14,2" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={Math.min(1, (al - 0.3) * 2)} />}
            {/* the bell under the jaw */}
            <path d={`M20,34 C26,64 18,96 28,${110 + Math.sin(f / 9) * 4 + nod} C40,96 38,62 40,38 Z`} fill={fur.shade} stroke={INK} strokeWidth={5} />
            {/* ear: flicks; pinned back when bumped, pricked up when alert */}
            <g transform={`rotate(${earFlick} 4 -14)`}>
              <ellipse cx={4} cy={-30} rx={10} ry={20} fill={fur.base} stroke={INK} strokeWidth={5} transform="rotate(-30 4 -30)" />
            </g>
            {/* eye + brow: bumped widens it, alert tracks the pupil up, wary sets the brow */}
            <ellipse cx={46} cy={-10} rx={5.5} ry={bumped > 0.3 || al > 0.3 ? 7.5 : emotion === 'wary' ? 6.5 : 5.5} fill="#F4EDE0" stroke={INK} strokeWidth={2.5} />
            <circle cx={47 - (bumped > 0.3 ? 2 : 0)} cy={-9 - al * 3} r={bumped > 0.3 ? 2.4 : 3.2} fill="#1A120C" />
            <path d={bumped > 0.3 ? 'M34,-24 q12,-8 24,-2' : emotion === 'wary' ? 'M36,-21 q10,-6 22,-1' : 'M36,-18 q10,-3 22,1'} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
            {/* near antler: a broad palm with tines along its edge; wobbles on impact */}
            <g transform={`rotate(${-bumped * 10} 30 -40)`}>
              <path d="M18,-34 C0,-86 40,-118 92,-112 L100,-130 L108,-110 L120,-124 L124,-102 L138,-108 C130,-78 84,-58 36,-44 Z" fill={ant.base} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
              <path d="M30,-48 C40,-80 70,-96 100,-96" fill="none" stroke={ant.shade} strokeWidth={5} />
            </g>
            {/* small impact stars when the bump lands, cheap comic punctuation */}
            {bumped > 0.5 && (
              <g transform="translate(70,-60)" opacity={Math.min(1, (bumped - 0.5) * 3)}>
                {[0, 120, 240].map((r, i) => (
                  <path key={i} d="M0,-14 L4,-3 L14,0 L4,3 L0,14 L-4,3 L-14,0 L-4,-3 Z" fill="#ffd23e" stroke={INK} strokeWidth={2.5}
                    transform={`rotate(${r + f * 6}) translate(${18 + i * 6},0)`} />
                ))}
              </g>
            )}
          </g>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- RAVEN
// The trickster. Perched or in flight. Idle perched: head tilt + throat-hackle
// ruffle + occasional wing settle. Flight: wing-beat cycle. Iridescent black.
export const Raven: React.FC<{x: number; y: number; scale?: number; f: number; facing?: 1 | -1; mode?: 'perch' | 'fly'}> = ({
  x, y, scale = 1, f, facing = 1, mode = 'perch',
}) => {
  const id = uid(`raven${x}${y}`);
  const t = tones('#1b2230');       // near-black with a cool sheen
  const tilt = mode === 'perch' ? 5 * Math.sin(f / 20) : 0;
  const beat = Math.sin(f / 3.2);
  const wingA = mode === 'fly' ? 40 * beat : 8 + 4 * Math.sin(f / 22);
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      {mode === 'perch' && <ContactShadow cx={2} cy={6} rx={40} ry={9} opacity={0.28} blur={7} />}
      {/* far wing */}
      <g transform={`translate(-6,-52) rotate(${-wingA})`}>
        <path d="M0,0 q-56,6 -96,42 q40,6 70,-6 q-30,20 -54,20 q44,10 84,-24 Z" fill={t.shade} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {/* body */}
      <path d="M-34,-30 q10,-40 44,-40 q40,0 46,40 q4,44 -22,66 q-40,16 -68,-8 q-14,-30 0,-58 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <RimLight d="M-34,-30 q10,-40 44,-40" w={3.5} opacity={0.5} />
      {/* iridescent sheen streak */}
      <path d="M-18,-56 q22,-8 40,4 q-6,18 -26,20 Z" fill="#3a5a7a" opacity={0.4} />
      {/* tail wedge */}
      <path d="M-30,20 q-40,10 -66,34 q30,2 52,-8 q-6,16 -22,26 q40,-2 60,-40 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {/* near wing */}
      <g transform={`translate(6,-54) rotate(${wingA})`}>
        <path d="M0,0 q60,4 104,44 q-44,6 -76,-8 q34,22 60,22 q-48,12 -92,-26 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <RimLight d="M0,0 q60,4 104,44" w={3} opacity={0.45} />
      </g>
      {/* head + heavy beak, throat hackles */}
      <g transform={`translate(34,-70) rotate(${tilt})`}>
        <circle r={26} fill={`url(#${id})`} stroke={INK} strokeWidth={6} />
        <path d="M20,4 q40,-6 58,10 q-2,12 -18,12 q-30,0 -42,-10 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M20,10 q34,0 52,10" fill="none" stroke={INK} strokeWidth={3} opacity={0.6} />
        <circle cx={10} cy={-4} r={7} fill="#e8e0d0" stroke={INK} strokeWidth={3} />
        <circle cx={12} cy={-3} r={3.6} fill={INK} />
        {/* shaggy throat hackles */}
        <path d="M6,22 q-6,18 -18,26 q10,-2 18,-10 q-2,14 -12,22 q18,-6 24,-30 Z" fill={t.shade} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
      {mode === 'perch' && (
        <g stroke={INK} strokeWidth={5} strokeLinecap="round">
          <path d="M-8,30 l-4,24 M-14,54 l-8,4 M-14,54 l8,2 M12,30 l2,24 M8,54 l-8,4 M8,54 l10,2" />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- BALD EAGLE
// In flight: broad plank wings, white head/tail, yellow hooked beak. Idle:
// wing-tip flex + slow soar tilt.
export const BaldEagle: React.FC<{x: number; y: number; scale?: number; f: number; facing?: 1 | -1}> = ({
  x, y, scale = 1, f, facing = 1,
}) => {
  const id = uid(`eagle${x}${y}`);
  const t = tones('#4a3524');       // dark chocolate body
  const flex = 6 * Math.sin(f / 8);
  const soar = 3 * Math.sin(f / 30);
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale}) rotate(${soar})`}>
      <FormGradient id={id} t={t} />
      {/* wings, spread wide with fingered primaries */}
      {[1, -1].map((s, i) => (
        <g key={i} transform={`translate(0,-6) scale(${s},1) rotate(${s * flex})`}>
          <path d="M0,-6 q80,-30 150,-16 q26,4 44,-8 q-6,20 -28,26 q22,-2 40,-14 q-8,22 -34,28 q20,0 38,-10 q-10,22 -40,26 q-70,10 -120,-18 Z"
            fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <RimLight d="M0,-6 q80,-30 150,-16" w={3} opacity={0.45} />
        </g>
      ))}
      {/* body */}
      <path d="M-22,-16 q22,-16 44,0 q14,44 4,96 q-26,16 -52,0 q-10,-52 4,-96 Z" fill={t.core} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {/* white tail */}
      <path d="M-18,74 q22,10 40,0 q-4,30 -20,40 q-16,-10 -20,-40 Z" fill="#f0ece0" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {/* white head + hooked yellow beak */}
      <g transform="translate(0,-40)">
        <circle r={26} fill="#f2eee2" stroke={INK} strokeWidth={6} />
        <path d="M-6,-52 a26,26 0 0 1 12,2 l-3,20 a20,20 0 0 0 -9,-2 Z" fill="#d8d2c2" opacity={0.6} />
        <path d="M18,2 q26,-2 30,14 q-4,10 -18,10 q4,8 -6,10 q-14,-2 -14,-18 Z" fill="#f2b937" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={6} cy={-6} r={7} fill="#f2c94c" stroke={INK} strokeWidth={3} />
        <circle cx={8} cy={-5} r={3.4} fill={INK} />
        <path d="M-2,-14 q14,-6 24,2" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      </g>
      {/* talons tucked */}
      <path d="M-10,96 q-6,14 2,22 M6,96 q6,14 -2,22" fill="none" stroke="#f2b937" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- SALMON
// The sockeye run. Idle/swim: body S-curve undulation + tail sweep. Spawning
// red body / green head option via `spawning`.
export const Salmon: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; spawning?: boolean;
  /** swim amplitude 0..1 (0 = hold in current; 1 = traveling swim) */
  swim?: number;
  /** male morphology 0..1: dorsal hump + elongated toothy kype (defaults to spawning) */
  kype?: number;
  /** underwater caustic dapples (turn on for submerged scenes) */
  caustics?: boolean;
}> = ({x, y, scale = 1, f, facing = 1, spawning = true, swim = 1, kype, caustics = false}) => {
  // =========================================================================
  // SOCKEYE v3 (fishcraft engine). ADFG/NOAA anatomy: spawning = scarlet body,
  // olive-green head w/ clean nape break, male hump + hooked toothy kype, drab
  // gray-green UNSPOTTED tail; ocean = CHROME: steel-silver mirror flank,
  // blue-green back, white belly, fine back stipple only. Full salmonid fin
  // set incl. the adipose nub. Surface + swim come from lib/fishcraft (chrome
  // layer stack, shingle scales, carangiform traveling wave, gill pulse,
  // rippling membranes). Owner note that drove v3: "salmon are silver and
  // scaly and shiny" — the silver phase is the DEFAULT hero look.
  // =========================================================================
  const K0 = kype !== undefined ? 1 : 0;
  const id = uid(`salmon${x}${y}${spawning ? 's' : 'o'}${swim}${K0}${caustics ? 'c' : ''}`);
  const K = kype !== undefined ? Math.max(0, Math.min(1, kype)) : (spawning ? 1 : 0);
  const sp = makeSpine(f, {len: 232, nose: 128, T: 0.55, swim, ampBL: 0.085});
  // caudal-wrist FLOOR (v8): the old profile's sine saturated by u~0.85 and the
  // rear quarter collapsed to a ~6px rod (the "skewer" read). Real salmon keep
  // a chunky wrist ~9-10% of body length right to the tail base.
  const dTop = (u: number) => {
    const base = 6 + 30 * Math.sin(Math.PI * Math.min(1, u * 1.05));
    const hump = K * 11 * Math.exp(-Math.pow((u - 0.34) / 0.13, 2));
    return Math.max(9 + 2 * (1 - u), base) + hump;
  };
  const dBot = (u: number) => Math.max(8, 5 + 26 * Math.sin(Math.PI * Math.min(1, u * 1.02)));
  const skin: FishSkin = spawning
    ? {back: '#8e1f1a', shoulder: '#b3312a', flank: '#d84b3a', preBelly: '#e06552', belly: '#e88a74',
       irid1: '#e8a03c', irid2: '#d84b3a', irid3: '#b04a8c', scaleEdge: '#5c0f0c', sheenGain: 0.24, scaleAmp: 0.3}
    : {...CHROME_SKIN};
  const HEAD = spawning ? '#4f7040' : '#aebfc9';
  const HEAD_D = spawning ? '#35502c' : '#7d929e';
  const TAILC = spawning ? '#6b7562' : '#8a9aa2';
  const th = tones(HEAD);
  const NOSE = 128;
  const snoutLen = 14 + K * 15;
  const nape = {X: sp.sx(0.22), Y: sp.sway(0.22)};
  const tailB = {X: sp.sx(1), Y: sp.sway(1)};
  const finC = spawning ? '#a8352a' : '#95a8b2';
  const finD = spawning ? '#6e1c15' : '#5f7480';
  return (
    <g transform={`translate(${x},${y + sp.bobY}) scale(${scale * facing},${scale}) rotate(${sp.yaw + sp.roll * 0.4} ${NOSE - 232 * 0.35} 0)`}>
      <FormGradient id={`${id}h`} t={th} softness={0.85} />
      {/* forked caudal: heave + pitch coupling (the figure-8 emerges) */}
      <g transform={`translate(${tailB.X},${tailB.Y}) rotate(${sp.tailAngle})`}>
        <path d="M2,0 q-26,-34 -52,-40 q8,16 6,30 q-14,4 -26,12 q12,8 26,12 q2,14 -6,30 q26,-6 52,-40 Z"
          fill={TAILC} stroke={FINK} strokeWidth={5.5} strokeLinejoin="round" />
        {[-30, -18, 16, 28].map((ry, i) => (
          <path key={i} d={`M0,${ry * 0.2} L${-40 - (i % 2) * 6},${ry}`} stroke={FINK} strokeWidth={2} opacity={0.35} fill="none" />
        ))}
        <path d="M-6,-34 q-20,-4 -40,-4" fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.3} style={{mixBlendMode: 'screen'} as any} />
      </g>
      {/* pelvic + anal behind the body */}
      <FinMembrane x={sp.sx(0.55)} y={sp.sway(0.55) + dBot(0.55) - 3} rot={12 + sp.slope(0.55)} f={f}
        length={26} depth={20} color={finC} dark={finD} rays={3} phase={0.8} />
      <FinMembrane x={sp.sx(0.78)} y={sp.sway(0.78) + dBot(0.78) - 2} rot={30 + sp.slope(0.78)} f={f}
        length={30} depth={20} color={finC} dark={finD} rays={4} phase={1.6} />
      {/* THE BODY: countershade + scales + specular chrome + rim (fishcraft) */}
      <FishSurface uid={id} sp={sp} dTop={dTop} dBot={dBot} skin={skin} caustics={caustics} outlineW={6.5}>
        {/* ocean phase: fine dark stipple on the BACK only (sockeye lack big spots) */}
        {!spawning && [0.28, 0.36, 0.45, 0.53, 0.62, 0.7, 0.78].map((u, i) => (
          <circle key={i} cx={sp.sx(u) - 3 + (i % 3) * 6} cy={sp.sway(u) - dTop(u) * (0.55 + (i % 2) * 0.16)} r={1.7} fill={FINK} opacity={0.45} />
        ))}
        {/* lateral line: a faint broken pore-line, not a stripe */}
        <path d={smoothPath(Array.from({length: 13}, (_, i) => {
          const u = i / 12; return [sp.sx(u), sp.sway(u) + 2] as [number, number];
        }))} fill="none" stroke={skin.back} strokeWidth={1.2} opacity={0.28} strokeDasharray="5 9" />
      </FishSurface>
      {/* dorsal + adipose riding the spine */}
      <g transform={`translate(${sp.sx(0.46)},${sp.sway(0.46) - dTop(0.46) + 2}) rotate(${sp.slope(0.46)})`}>
        <path d="M-16,2 q6,-26 34,-30 q2,16 -8,30 Z" fill={spawning ? skin.back : finC} stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${-8 + i * 8},0 L${2 + i * 9},-24`} stroke={finD} strokeWidth={1.6} opacity={0.45} fill="none" />)}
        <path d="M18,-28 q-8,14 -10,28" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.4} style={{mixBlendMode: 'screen'} as any} />
      </g>
      <path d={`M${sp.sx(0.84) - 6},${sp.sway(0.84) - dTop(0.84) + 2} q8,-9 16,-2 q-4,7 -14,6 Z`}
        fill={spawning ? skin.back : finC} stroke={FINK} strokeWidth={3.5} strokeLinejoin="round" />
      {/* HEAD: one OUTER-CONTOUR path string shared by the fill and the ink stroke
          (guarantees alignment); the nape edge fades via gradient, no seam */}
      <defs>
        <linearGradient id={`${id}_napefade`} x1={nape.X + 2} x2={nape.X + 22} y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={HEAD} stopOpacity={0} />
          <stop offset="1" stopColor={HEAD} stopOpacity={1} />
        </linearGradient>
      </defs>
      <g transform={`translate(0,${sp.sway(0.08)})`}>
        {(() => {
          const crownY = -dTop(0.2) * 0.8;
          const cheekY = dBot(0.2) * 0.9;
          const outer = `M${nape.X + 18},${crownY} q30,-7 56,0 L${NOSE + snoutLen - 8},-9 q8,5 8,12 q-2,7 -9,9 q-18,15 -49,14 q-20,-1 -34,-6`;
          const wedge = `${outer} L${nape.X - 12},${cheekY} L${nape.X - 12},${crownY + 4} Z`;
          return (
            <g>
              <path d={wedge} fill={`url(#${id}_napefade)`} stroke="none" />
              <path d={outer} fill="none" stroke={FINK} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })()}
        {/* operculum: breathes (asymmetric gill pulse) */}
        <g transform={`translate(${nape.X + 10},0) scale(${1 + 0.05 * sp.gill},1) translate(${-(nape.X + 10)},0)`}>
          <path d={`M${nape.X + 10},${-dTop(0.22) + 8} q14,22 2,40`} fill="none" stroke={FINK} strokeWidth={3.5} opacity={0.55} />
          <path d={`M${nape.X + 2},${-dTop(0.22) + 4} q10,24 0,42 q-8,-2 -10,-6 Z`} fill={HEAD_D} opacity={0.5} />
        </g>
        {/* head sheen so the head belongs to the same shiny animal */}
        <path d={`M${nape.X + 14},${-dTop(0.22) + 10} q30,2 52,12`} fill="none" stroke="#fff" strokeWidth={3.5}
          opacity={spawning ? 0.22 : 0.45} strokeLinecap="round" style={{mixBlendMode: 'screen'} as any} />
        {K > 0.3 ? (
          <g>
            {/* spawning kype: hooked snout + upturned white-margined jaw + teeth */}
            <path d={`M${NOSE + snoutLen - 10},-8 q${8 + K * 6},6 ${4 + K * 3},${14 + K * 5} q-6,${3 + K * 3} -12,${1 + K * 2} Z`}
              fill={th.core} stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" />
            <path d={`M${NOSE + snoutLen - 30},14 q${16 + K * 8},${2 + K * 6} ${24 + K * 8},${-2 + K * 2} q-2,6 -8,8 q-14,4 -22,-1 Z`}
              fill="#efe8da" stroke={FINK} strokeWidth={4} strokeLinejoin="round" />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M${NOSE + snoutLen - 24 + i * 7},${11 - i} l2.6,${5 + K * 2} l2.6,-${5 + K * 2}`} fill="#fff" stroke={FINK} strokeWidth={1.6} />
            ))}
          </g>
        ) : (
          <path d={`M${NOSE + snoutLen - 4},6 q-16,8 -34,7`} fill="none" stroke={FINK} strokeWidth={4} strokeLinecap="round" />
        )}
        <circle cx={NOSE - 26} cy={-8} r={9.5} fill="#e8c860" stroke={FINK} strokeWidth={3} />
        <circle cx={NOSE - 25} cy={-8} r={5} fill={FINK} />
        <circle cx={NOSE - 27.5} cy={-10} r={1.8} fill="#fff" opacity={0.9} />
        <circle cx={NOSE - 6} cy={-10} r={1.6} fill={FINK} opacity={0.6} />
      </g>
      {/* pectoral over the head base, sculling on its own rhythm */}
      <FinMembrane x={sp.sx(0.24) + 6} y={sp.sway(0.24) + dBot(0.24) - 8} rot={20 + sp.pecAngle} f={f}
        length={30} depth={22} color={finC} dark={finD} rays={3} phase={0.3} />
    </g>
  );
};

// ---------------------------------------------------------------- COHO (silver salmon)
// NET-NEW 2026-07-21 (fish-mastery). ADFG field marks: ocean phase is the
// BRILLIANT CHROME fish (steel-blue back, mirror silver flank, white belly);
// small black spots on the BACK and the UPPER TAIL LOBE ONLY (the coho tell
// vs chinook), and a PALE/WHITE gum base at the teeth. Spawning male: dark
// olive/blackish head and back, maroon-brick flanks, modest hump, strong kype.
export const Coho: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; spawning?: boolean;
  swim?: number; caustics?: boolean;
}> = ({x, y, scale = 1, f, facing = 1, spawning = false, swim = 1, caustics = false}) => {
  const id = uid(`coho${x}${y}${spawning ? 's' : 'o'}${swim}${caustics ? 'c' : ''}`);
  const K = spawning ? 1 : 0;
  const sp = makeSpine(f, {len: 244, nose: 134, T: 0.5, swim, ampBL: 0.08});
  const dTop = (u: number) => {
    const base = 6 + 32 * Math.sin(Math.PI * Math.min(1, u * 1.05));
    const hump = K * 6 * Math.exp(-Math.pow((u - 0.34) / 0.14, 2)); // modest coho hump
    return Math.max(9 + 2 * (1 - u), base) + hump; // caudal-wrist floor, no skewer
  };
  const dBot = (u: number) => Math.max(8, 5 + 27 * Math.sin(Math.PI * Math.min(1, u * 1.02)));
  const skin: FishSkin = spawning
    ? {back: '#20281c', shoulder: '#33402c', flank: '#7c2e2e', preBelly: '#8c3a2e', belly: '#4a4640',
       irid1: '#8c5a2e', irid2: '#7c2e2e', irid3: '#5a3a5c', scaleEdge: '#141a10', sheenGain: 0.18, scaleAmp: 0.25}
    : {back: '#26485e', shoulder: '#8fa4b2', flank: '#d8dde1', preBelly: '#eef2f4', belly: '#f8fafb',
       irid1: '#39d0c8', irid2: '#5a7bf0', irid3: '#e56ab0', scaleEdge: '#0a1a24', sheenGain: 1, scaleAmp: 0.6};
  const HEAD = spawning ? '#2c3624' : '#a8bcc6';
  const th = tones(HEAD);
  const TAILC = spawning ? '#3c4434' : '#c2c8cd';
  const finC = spawning ? '#4a4038' : '#8a9299';
  const finD = spawning ? '#2c261e' : '#5a6870';
  const NOSE = 134;
  const snoutLen = 12 + K * 16;
  const nape = {X: sp.sx(0.22), Y: sp.sway(0.22)};
  return (
    <g transform={`translate(${x},${y + sp.bobY}) scale(${scale * facing},${scale}) rotate(${sp.yaw + sp.roll * 0.4} ${NOSE - 244 * 0.35} 0)`}>
      {/* moderately forked silvery tail: SPOTS ON THE UPPER LOBE ONLY */}
      <g transform={`translate(${sp.sx(1)},${sp.sway(1)}) rotate(${sp.tailAngle})`}>
        <path d="M2,0 q-26,-36 -54,-42 q9,17 7,31 q-15,4 -27,13 q13,8 27,12 q2,15 -7,31 q28,-6 54,-41 Z"
          fill={TAILC} stroke={FINK} strokeWidth={5.5} strokeLinejoin="round" />
        {[-32, -20, 16, 30].map((ry, i) => (
          <path key={i} d={`M0,${ry * 0.2} L${-42 - (i % 2) * 6},${ry}`} stroke={FINK} strokeWidth={2} opacity={0.35} fill="none" />
        ))}
        {[[-40, -26], [-26, -32], [-14, -18], [-34, -12]].map(([sxx, syy], i) => (
          <circle key={`ts${i}`} cx={sxx} cy={syy} r={2.1} fill={FINK} opacity={0.65} />
        ))}
      </g>
      <FinMembrane x={sp.sx(0.56)} y={sp.sway(0.56) + dBot(0.56) - 3} rot={12 + sp.slope(0.56)} f={f}
        length={26} depth={20} color={finC} dark={finD} rays={3} phase={0.8} />
      <FinMembrane x={sp.sx(0.79)} y={sp.sway(0.79) + dBot(0.79) - 2} rot={16 + sp.slope(0.79)} f={f}
        length={30} depth={20} color={finC} dark={finD} rays={4} phase={1.6} />
      <FishSurface uid={id} sp={sp} dTop={dTop} dBot={dBot} skin={skin} caustics={caustics} outlineW={6.5}>
        {/* back spots (upper third only), both phases */}
        {[0.26, 0.33, 0.41, 0.48, 0.56, 0.63, 0.71, 0.78, 0.85].map((u, i) => (
          <circle key={i} cx={sp.sx(u) - 3 + (i % 3) * 7} cy={sp.sway(u) - dTop(u) * (0.5 + (i % 3) * 0.14)} r={2.2}
            fill={FINK} opacity={spawning ? 0.5 : 0.55} />
        ))}
        <path d={smoothPath(Array.from({length: 13}, (_, i) => {
          const u = i / 12; return [sp.sx(u), sp.sway(u) + 2] as [number, number];
        }))} fill="none" stroke={skin.back} strokeWidth={1.2} opacity={0.26} strokeDasharray="5 9" />
      </FishSurface>
      <g transform={`translate(${sp.sx(0.47)},${sp.sway(0.47) - dTop(0.47) + 2}) rotate(${sp.slope(0.47)})`}>
        <path d="M-16,2 q6,-27 35,-31 q2,17 -8,31 Z" fill={finC} stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${-8 + i * 8},0 L${2 + i * 9},-25`} stroke={finD} strokeWidth={1.6} opacity={0.45} fill="none" />)}
      </g>
      <path d={`M${sp.sx(0.85) - 6},${sp.sway(0.85) - dTop(0.85) + 2} q8,-9 16,-2 q-4,7 -14,6 Z`}
        fill={finC} stroke={FINK} strokeWidth={3.5} strokeLinejoin="round" />
      {/* head with shared outer contour; pale gum line on the jaw (the coho tell) */}
      <defs>
        <linearGradient id={`${id}_napefade`} x1={nape.X - 10} x2={nape.X + 26} y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={HEAD} stopOpacity={0} />
          <stop offset="1" stopColor={HEAD} stopOpacity={1} />
        </linearGradient>
      </defs>
      <g transform={`translate(0,${sp.sway(0.08)})`}>
        {(() => {
          const crownY = -dTop(0.2) * 0.8;
          const cheekY = dBot(0.2) * 0.9;
          const outer = `M${nape.X + 18},${crownY} q30,-7 58,0 L${NOSE + snoutLen - 8},-9 q8,5 8,12 q-2,7 -9,9 q-18,15 -50,14 q-20,-1 -35,-6`;
          const wedge = `${outer} L${nape.X - 12},${cheekY} L${nape.X - 12},${crownY + 4} Z`;
          return (
            <g>
              <path d={wedge} fill={`url(#${id}_napefade)`} stroke="none" />
              <path d={outer} fill="none" stroke={FINK} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })()}
        <g transform={`translate(${nape.X + 10},0) scale(${1 + 0.05 * sp.gill},1) translate(${-(nape.X + 10)},0)`}>
          <path d={`M${nape.X + 12},${-dTop(0.2) * 0.55} q14,22 2,40`} fill="none" stroke={FINK} strokeWidth={3.5} opacity={0.55} />
        </g>
        {K > 0.3 ? (
          <g>
            <path d={`M${NOSE + snoutLen - 10},-8 q13,6 8,18 q-6,5 -13,3 Z`} fill={th.core} stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" />
            {/* white gum base at the teeth: THE coho ID mark */}
            <path d={`M${NOSE + snoutLen - 34},14 q22,8 32,0 q-2,7 -9,9 q-15,4 -23,-2 Z`} fill="#e9e2da" stroke={FINK} strokeWidth={4} strokeLinejoin="round" />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M${NOSE + snoutLen - 27 + i * 7},12 l2.4,6 l2.4,-6`} fill="#fff" stroke={FINK} strokeWidth={1.5} />
            ))}
          </g>
        ) : (
          <g>
            <path d={`M${NOSE + snoutLen - 4},6 q-16,9 -35,8`} fill="none" stroke={FINK} strokeWidth={4} strokeLinecap="round" />
            <path d={`M${NOSE + snoutLen - 12},9 q-10,4 -20,4`} fill="none" stroke="#e9e2da" strokeWidth={2.5} opacity={0.9} strokeLinecap="round" />
          </g>
        )}
        <circle cx={NOSE - 24} cy={-8} r={9} fill={spawning ? '#c8a03c' : '#dce4e8'} stroke={FINK} strokeWidth={3} />
        <circle cx={NOSE - 23} cy={-8} r={4.8} fill={FINK} />
        <circle cx={NOSE - 25.5} cy={-10} r={1.7} fill="#fff" opacity={0.9} />
      </g>
      <FinMembrane x={sp.sx(0.24) + 6} y={sp.sway(0.24) + dBot(0.24) - 8} rot={20 + sp.pecAngle} f={f}
        length={30} depth={22} color={finC} dark={finD} rays={3} phase={0.3} />
    </g>
  );
};

// ---------------------------------------------------------------- RAINBOW TROUT
// NET-NEW 2026-07-21. ADFG field marks: olive-to-blue-green back, the PINK
// LATERAL STRIPE gill-to-tail + rosy cheek, silver lower sides, white belly;
// PROFUSE small black spots above the lateral line and onto the dorsal,
// adipose and BOTH tail lobes in radiating rows; squared (barely forked)
// spotted tail; small mouth that does NOT reach past the eye.
export const RainbowTrout: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  swim?: number; caustics?: boolean;
}> = ({x, y, scale = 1, f, facing = 1, swim = 1, caustics = false}) => {
  const id = uid(`rbt${x}${y}${swim}${caustics ? 'c' : ''}`);
  const sp = makeSpine(f, {len: 216, nose: 118, T: 0.46, swim, ampBL: 0.075});
  const dTop = (u: number) => Math.max(8 + 2 * (1 - u), 6 + 30 * Math.sin(Math.PI * Math.min(1, u * 1.05)));
  const dBot = (u: number) => Math.max(7, 5 + 27 * Math.sin(Math.PI * Math.min(1, u * 1.02)));
  const skin: FishSkin = {
    back: '#3e5b4e', shoulder: '#6f8a6a', flank: '#cbd2d2', preBelly: '#e8ecea', belly: '#f3f4f2',
    irid1: '#7cc8a8', irid2: '#d45c6e', irid3: '#e0a0b0', scaleEdge: '#22302a', sheenGain: 0.75, scaleAmp: 0.5,
  };
  const finC = '#9aa89c';
  const finD = '#5c6a5e';
  const NOSE = 118;
  const nape = {X: sp.sx(0.22), Y: sp.sway(0.22)};
  // deterministic speckle field (no Math.random in Remotion)
  const spots: Array<[number, number, number]> = [];
  for (let i = 0; i < 46; i++) {
    const u = 0.16 + ((i * 37) % 68) / 100;
    const v = 0.06 + ((i * 53) % 46) / 100; // upper half + a few below midline
    spots.push([u, v, 1.5 + ((i * 29) % 10) / 9]);
  }
  return (
    <g transform={`translate(${x},${y + sp.bobY}) scale(${scale * facing},${scale}) rotate(${sp.yaw + sp.roll * 0.4} ${NOSE - 216 * 0.35} 0)`}>
      {/* squared, fully SPOTTED tail (both lobes, radiating rows) */}
      <g transform={`translate(${sp.sx(1)},${sp.sway(1)}) rotate(${sp.tailAngle})`}>
        <path d="M2,-2 q-20,-26 -44,-32 q6,14 5,26 q-9,4 -16,8 q7,5 16,8 q1,12 -5,26 q24,-6 44,-32 Z"
          fill="#a8b0a4" stroke={FINK} strokeWidth={5.5} strokeLinejoin="round" />
        {Array.from({length: 12}).map((_, i) => (
          <circle key={i} cx={-10 - ((i * 17) % 30)} cy={-24 + ((i * 23) % 48)} r={1.8} fill={FINK} opacity={0.6} />
        ))}
      </g>
      <FinMembrane x={sp.sx(0.56)} y={sp.sway(0.56) + dBot(0.56) - 3} rot={12 + sp.slope(0.56)} f={f}
        length={24} depth={18} color={finC} dark={finD} rays={3} phase={0.8} />
      <FinMembrane x={sp.sx(0.79)} y={sp.sway(0.79) + dBot(0.79) - 2} rot={16 + sp.slope(0.79)} f={f}
        length={27} depth={18} color={finC} dark={finD} rays={4} phase={1.6} />
      <FishSurface uid={id} sp={sp} dTop={dTop} dBot={dBot} skin={skin} caustics={caustics} outlineW={6}>
        {/* THE pink lateral stripe, gill to tail, riding the spine */}
        <path d={smoothPath(Array.from({length: 13}, (_, i) => {
          const u = 0.14 + (i / 12) * 0.86; return [sp.sx(u), sp.sway(u) + 1] as [number, number];
        }))} fill="none" stroke="#d45c6e" strokeWidth={13} opacity={0.6} strokeLinecap="round" />
        <path d={smoothPath(Array.from({length: 13}, (_, i) => {
          const u = 0.14 + (i / 12) * 0.86; return [sp.sx(u), sp.sway(u) + 1] as [number, number];
        }))} fill="none" stroke="#e0607a" strokeWidth={5} opacity={0.5} strokeLinecap="round" style={{mixBlendMode: 'screen'} as any} />
        {/* profuse small black spots above the line (resident form: some below) */}
        {spots.map(([u, v, r], i) => (
          <circle key={i} cx={sp.sx(u)} cy={sp.sway(u) - dTop(u) + (dTop(u) + dBot(u)) * v} r={r}
            fill={FINK} opacity={0.6} />
        ))}
      </FishSurface>
      {/* spotted dorsal + adipose */}
      <g transform={`translate(${sp.sx(0.47)},${sp.sway(0.47) - dTop(0.47) + 2}) rotate(${sp.slope(0.47)})`}>
        <path d="M-15,2 q6,-24 32,-28 q2,15 -8,28 Z" fill={finC} stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={-4 + i * 7} cy={-8 - (i % 2) * 7} r={1.6} fill={FINK} opacity={0.6} />)}
      </g>
      <g>
        <path d={`M${sp.sx(0.85) - 6},${sp.sway(0.85) - dTop(0.85) + 2} q8,-8 15,-2 q-4,7 -13,6 Z`}
          fill={finC} stroke={FINK} strokeWidth={3.5} strokeLinejoin="round" />
        <circle cx={sp.sx(0.85) + 1} cy={sp.sway(0.85) - dTop(0.85) - 1} r={1.3} fill={FINK} opacity={0.6} />
      </g>
      {/* head: rosy gill cheek; SMALL mouth ending under the eye */}
      <defs>
        <linearGradient id={`${id}_napefade`} x1={nape.X - 10} x2={nape.X + 24} y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5c7260" stopOpacity={0} />
          <stop offset="1" stopColor="#5c7260" stopOpacity={1} />
        </linearGradient>
      </defs>
      <g transform={`translate(0,${sp.sway(0.08)})`}>
        {(() => {
          const crownY = -dTop(0.2) * 0.8;
          const cheekY = dBot(0.2) * 0.9;
          const outer = `M${nape.X + 16},${crownY} q28,-6 52,0 L${NOSE + 6},-9 q8,5 8,11 q-2,7 -9,9 q-16,13 -44,12 q-18,-1 -31,-5`;
          const wedge = `${outer} L${nape.X - 12},${cheekY} L${nape.X - 12},${crownY + 4} Z`;
          return (
            <g>
              <path d={wedge} fill={`url(#${id}_napefade)`} stroke="none" />
              {/* rosy cheek blush on the gill plate */}
              <ellipse cx={nape.X + 26} cy={2} rx={16} ry={13} fill="#d97f8c" opacity={0.55} />
              <path d={outer} fill="none" stroke={FINK} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })()}
        <path d={`M${nape.X + 12},${-dTop(0.2) * 0.5} q13,20 2,37`} fill="none" stroke={FINK} strokeWidth={3.2} opacity={0.5} />
        {/* small mouth: ends BELOW the eye, never past it */}
        <path d={`M${NOSE + 4},5 q-10,6 -22,6`} fill="none" stroke={FINK} strokeWidth={3.5} strokeLinecap="round" />
        <circle cx={NOSE - 20} cy={-7} r={8.5} fill="#e8d8a0" stroke={FINK} strokeWidth={3} />
        <circle cx={NOSE - 19} cy={-7} r={4.4} fill={FINK} />
        <circle cx={NOSE - 21.5} cy={-9} r={1.6} fill="#fff" opacity={0.9} />
      </g>
      <FinMembrane x={sp.sx(0.24) + 5} y={sp.sway(0.24) + dBot(0.24) - 7} rot={20 + sp.pecAngle} f={f}
        length={26} depth={19} color={finC} dark={finD} rays={3} phase={0.3} />
    </g>
  );
};

// ---------------------------------------------------------------- PACIFIC HALIBUT
// NET-NEW 2026-07-21. ADFG field marks: the giant RIGHT-EYED flatfish lying on
// its side: elongated-diamond outline, BOTH eyes on the dark mottled gray-brown
// eyed side (drawn as the up-facing side), white blind side beneath; a LONG
// continuous dorsal fringe along the whole top edge and anal fringe along the
// bottom, both undulating (that ripple IS how it swims); broad crescent
// unforked tail; big nearly-symmetric jaw; lateral line ARCHING high over the
// pectoral. Drawn side-on as seen from a diver: camo side toward camera.
export const Halibut: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  swim?: number; caustics?: boolean;
}> = ({x, y, scale = 1, f, facing = 1, swim = 0.6, caustics = false}) => {
  const id = uid(`hal${x}${y}${swim}${caustics ? 'c' : ''}`);
  const sw = Math.max(0, Math.min(1, swim));
  const ph = f / 4.6;
  // gentle whole-body flex (flatfish undulation), nose u=0 .. tail base u=1
  const LEN = 300;
  const NOSE = 160;
  const sxx = (u: number) => NOSE - LEN * u;
  const flex = (u: number) => (3 + 9 * sw) * Math.sin(ph - u * 2.0) * (0.2 + 0.8 * u);
  // diamond profile: deepest mid-body
  const dHalf = (u: number) => Math.max(10, 64 * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.88)));
  const N = 16;
  const top: Array<[number, number]> = Array.from({length: N + 1}, (_, i) => {
    const u = i / N; return [sxx(u), flex(u) - dHalf(u)];
  });
  const bot: Array<[number, number]> = Array.from({length: N + 1}, (_, i) => {
    const u = i / N; return [sxx(u), flex(u) + dHalf(u)];
  });
  const outline = smoothPath([...top, ...[...bot].reverse()], true); // single closed loop, no chord artifacts
  // undulating fin fringes (the swim): sampled ribbons outside the body edge
  const fringe = (side: 1 | -1): string => {
    const pts: Array<[number, number]> = Array.from({length: 13}, (_, i) => {
      const u = 0.06 + (i / 12) * 0.86;
      const wave = (6 + 8 * sw) * Math.sin(ph * 1.6 - u * 5.2 + (side === 1 ? 0 : 0.9));
      // fringe width TAPERS with the body profile AND to a point at both ends
      // (constant width read as a barrel rim; blunt caps read as a collar)
      const endTaper = Math.max(0, Math.min(1, (u - 0.02) / 0.16, (0.98 - u) / 0.12));
      const fw = Math.max(2, (4 + (dHalf(u) - 10) * 0.42 + wave * 0.5) * endTaper);
      return [sxx(u), flex(u) + side * (dHalf(u) + fw)];
    });
    const back: Array<[number, number]> = Array.from({length: 13}, (_, i) => {
      const u = 0.92 - (i / 12) * 0.86;
      return [sxx(u), flex(u) + side * dHalf(u)];
    });
    return smoothPath([...pts, ...back], true); // single closed loop
  };
  const mottle: Array<[number, number, number]> = [];
  for (let i = 0; i < 26; i++) {
    const u = 0.08 + ((i * 41) % 80) / 100;
    const v = -0.7 + ((i * 59) % 140) / 100;
    mottle.push([u, v, 4 + ((i * 31) % 12)]);
  }
  return (
    <g transform={`translate(${x},${y + 4 * Math.sin(f / 40)}) scale(${scale * facing},${scale})`}>
      <defs>
        <clipPath id={`${id}_clip`}><path d={outline} /></clipPath>
        <radialGradient id={`${id}_body`} cx="0.42" cy="0.4" r="0.75">
          <stop offset="0" stopColor="#7a6b54" />
          <stop offset="0.55" stopColor="#5a4b3b" />
          <stop offset="1" stopColor="#3a3128" />
        </radialGradient>
      </defs>
      {/* dorsal + anal fringes undulating (drawn behind the body); darker than
          the body + rayed so they read as FIN, not more body */}
      <path d={fringe(-1)} fill="#2e261c" stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" opacity={0.95} />
      <path d={fringe(1)} fill="#2e261c" stroke={FINK} strokeWidth={4.5} strokeLinejoin="round" opacity={0.95} />
      {([-1, 1] as const).flatMap((side) => [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((u) => {
        const wave = (6 + 8 * sw) * Math.sin(ph * 1.6 - u * 5.2 + (side === 1 ? 0 : 0.9));
        const endTaper = Math.max(0, Math.min(1, (u - 0.02) / 0.16, (0.98 - u) / 0.12));
        const fw = Math.max(2, (4 + (dHalf(u) - 10) * 0.42 + wave * 0.5) * endTaper);
        return (
          <path key={`fr${side}${u}`}
            d={`M${sxx(u)},${flex(u) + side * (dHalf(u) - 4)} L${sxx(u) - 3},${flex(u) + side * (dHalf(u) + fw - 2)}`}
            stroke="#141008" strokeWidth={1.8} opacity={0.5} fill="none" />
        );
      }))}
      {/* broad crescent unforked tail */}
      <g transform={`translate(${sxx(1)},${flex(1)}) rotate(${(10 + 8 * sw) * Math.sin(ph - 2.6)})`}>
        <path d="M2,-14 q-30,-12 -48,-30 q4,20 -2,30 q6,2 6,14 q0,12 -6,14 q6,10 2,30 q18,-18 48,-30 q4,-14 0,-28 Z"
          fill="#4a3e30" stroke={FINK} strokeWidth={5} strokeLinejoin="round" />
        {[-18, 0, 18].map((ry, i) => (
          <path key={i} d={`M-2,${ry * 0.4} L-34,${ry}`} stroke={FINK} strokeWidth={1.8} opacity={0.35} fill="none" />
        ))}
      </g>
      {/* the flat camo body */}
      <path d={outline} fill={`url(#${id}_body)`} stroke={FINK} strokeWidth={6.5} strokeLinejoin="round" />
      <g clipPath={`url(#${id}_clip)`}>
        {/* camo mottling: irregular blotches + pale dapples, never uniform */}
        {mottle.map(([u, v, r], i) => (
          <ellipse key={i} cx={sxx(u)} cy={flex(u) + v * dHalf(u) * 0.8} rx={r} ry={r * 0.7}
            fill={i % 3 === 0 ? '#7a6b54' : '#3a3128'} opacity={i % 3 === 0 ? 0.5 : 0.55} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={`d${i}`} cx={sxx(0.15 + i * 0.13)} cy={flex(0.15 + i * 0.13) + (i % 2 ? -12 : 14)} r={2.6}
            fill="#a89878" opacity={0.7} />
        ))}
        {/* clear the camo behind the eyes so the face reads (look-dev round 2) */}
        <ellipse cx={sxx(0.12)} cy={flex(0.12) - dHalf(0.12) * 0.4} rx={42} ry={30} fill="#6a5b46" opacity={0.7} />
        {/* the HIGH-ARCHED lateral line over the pectoral: the halibut tell */}
        <path d={`M${sxx(0.1)},${flex(0.1)} q-14,-34 -44,-38 q-26,-2 -36,10 T${sxx(0.55)},${flex(0.55) + 2} L${sxx(0.97)},${flex(0.97)}`}
          fill="none" stroke="#2c2620" strokeWidth={2.6} opacity={0.75} />
        {/* soft top-light + belly shade for dimension */}
        <path d={smoothPath(top.map(([px, py]) => [px, py + 16] as [number, number]))} fill="none" stroke="#fff"
          strokeWidth={16} opacity={0.13} strokeLinecap="round" style={{mixBlendMode: 'screen'} as any} />
        <path d={smoothPath(bot.map(([px, py]) => [px, py - 12] as [number, number]))} fill="none" stroke="#14100c"
          strokeWidth={14} opacity={0.2} strokeLinecap="round" />
        {caustics && [0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx={sxx(0.15 + i * 0.22) + 10 * Math.sin(ph * 0.5 + i * 2)} cy={flex(0.15 + i * 0.22) - 20 + 6 * Math.sin(ph * 0.3 + i)}
            rx={18} ry={9} fill="#fff" opacity={0.14} style={{mixBlendMode: 'screen'} as any} />
        ))}
      </g>
      {/* pectoral on the eyed side */}
      <g transform={`translate(${sxx(0.3)},${flex(0.3) + 4}) rotate(${16 + 10 * Math.sin(f / 16)})`}>
        <path d="M0,0 q6,18 -4,34 q-14,-6 -16,-22 q6,-10 20,-12 Z" fill="#3a3128" stroke={FINK} strokeWidth={4} strokeLinejoin="round" />
      </g>
      {/* the head: BOTH eyes on the eyed side near the high forehead; big
          slanted jaw drawn INSIDE the silhouette (v1's floated outside = beak) */}
      <g>
        <path d={`M${NOSE - 4},${flex(0.01) - 2} q-12,15 -36,19`} fill="none" stroke={FINK} strokeWidth={5} strokeLinecap="round" />
        <path d={`M${NOSE - 8},${flex(0.01) + 4} q-10,11 -28,14`} fill="none" stroke="#a89878" strokeWidth={2.6} opacity={0.85} />
        {/* two eyes, stacked on the up side, big enough to beat the camo */}
        <g transform={`translate(${sxx(0.09)},${flex(0.09) - dHalf(0.09) * 0.42})`}>
          <circle cx={0} cy={0} r={10.5} fill="#e8d9a8" stroke={FINK} strokeWidth={3.5} />
          <circle cx={1} cy={0} r={5.2} fill={FINK} />
          <circle cx={-1.8} cy={-2.2} r={1.8} fill="#fff" opacity={0.9} />
          <path d="M-10,-9 q10,-6 20,-2" fill="none" stroke={FINK} strokeWidth={2.5} opacity={0.6} strokeLinecap="round" />
        </g>
        <g transform={`translate(${sxx(0.16)},${flex(0.16) - dHalf(0.16) * 0.62})`}>
          <circle cx={0} cy={0} r={9} fill="#e8d9a8" stroke={FINK} strokeWidth={3.5} />
          <circle cx={1} cy={0} r={4.6} fill={FINK} />
          <circle cx={-1.6} cy={-2} r={1.6} fill="#fff" opacity={0.9} />
          <path d="M-9,-8 q9,-5 18,-2" fill="none" stroke={FINK} strokeWidth={2.5} opacity={0.6} strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- GRIZZLY (v2)
// NET-NEW 2026-07-20c (asset-library session, UPGRADE #2). Brown bear with
// PURPOSE-BUILT anatomy per stance (v1 rotated one body path and read as a
// potato — taste-loop redo): 'all4' (massive horizontal bulk, hump the highest
// point, head slung forward BELOW the hump line), 'stand' (the iconic upright
// tower: pear-shaped trunk, wide planted hind legs, dangling forepaws),
// 'fish' (all4 with the head dropped to the waterline, jaw ready). Idle: breath
// swell + head sway + ear flicks. `roar` 0..1 throws the head + opens the jaw.
export const Grizzly: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  stance?: 'all4' | 'stand' | 'fish'; emotion?: 'calm' | 'alert'; roar?: number;
}> = ({x, y, scale = 1, f, facing = 1, stance = 'all4', emotion = 'calm', roar = 0}) => {
  const id = uid(`griz${x}${y}${stance}`);
  const t = tones('#6b4a2f');
  const rr = Math.max(0, Math.min(1, roar));
  const breath = 1 + 0.014 * Math.sin(f / 16);
  const sway = 3 * Math.sin(f / 24);
  const earFlick = emotion === 'alert' ? -14 : 3 * Math.sin(f / 19 + 2);

  // ---- the head is shared (drawn at a stance-chosen anchor) ----
  const Head: React.FC<{hx: number; hy: number; rot?: number}> = ({hx, hy, rot = 0}) => (
    <g transform={`translate(${hx},${hy + sway}) rotate(${rot + sway * 0.5 - rr * 18})`}>
      <path d="M-36,-8 q4,-40 42,-46 q36,-6 52,20 q10,18 2,38 q-14,26 -48,22 q-40,-4 -48,-34 Z"
        fill={`url(#${id})`} stroke={INK} strokeWidth={6.5} strokeLinejoin="round" />
      <path d="M52,-16 q26,-2 32,14 q2,14 -12,18 q-20,6 -32,-6 q-2,-20 12,-26 Z" fill="#8a6a48" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={78} cy={2} rx={8} ry={6.5} fill={INK} />
      <g transform={`rotate(${rr * 26} 30 16)`}>
        <path d="M30,14 q26,4 42,14 q-4,12 -22,12 q-22,-2 -26,-14 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {rr > 0.25 && [0, 1].map((k) => <path key={k} d={`M${44 + k * 12},22 l4,8 l5,-7`} fill="#fff" stroke={INK} strokeWidth={2} />)}
      </g>
      <ellipse cx={24} cy={-18} rx={7} ry={emotion === 'alert' ? 9 : 7} fill="#fff" stroke={INK} strokeWidth={3} />
      <circle cx={26} cy={-17} r={3.8} fill={INK} />
      <path d={emotion === 'alert' ? 'M12,-32 q14,-8 26,-3' : 'M12,-28 q14,-4 26,0'} fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
      <g transform={`translate(-14,-42) rotate(${earFlick})`}>
        <circle r={13} fill={t.core} stroke={INK} strokeWidth={5} /><circle r={6} fill={t.shade} />
      </g>
      <g transform="translate(24,-48) rotate(6)">
        <circle r={12} fill={t.base} stroke={INK} strokeWidth={5} /><circle r={5.5} fill={t.shade} />
      </g>
    </g>
  );

  if (stance === 'stand') {
    // ---- UPRIGHT TOWER: purpose-built pear trunk, planted hinds, dangling paws ----
    const paw = 5 * Math.sin(f / 18);
    return (
      <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
        <FormGradient id={id} t={t} />
        <ContactShadow cx={0} cy={4} rx={104} ry={20} opacity={0.3} blur={12} />
        {/* planted hind legs, wide */}
        {[-58, 22].map((lx, i) => (
          <path key={i} d={`M${lx},-90 q-8,50 -4,88 l38,0 q4,-40 -4,-86 Z`} fill={i ? t.shade : t.core} stroke={INK} strokeWidth={6} />
        ))}
        {/* pear-shaped trunk: narrow shoulders swelling to a wide rump, hump at the top-back */}
        <g transform={`scale(1,${breath})`} style={{transformOrigin: '0px -220px'} as any}>
          <path d="M-92,-84 q-24,-96 -8,-196 q10,-72 66,-92 q60,-20 104,22 q30,32 26,96 q-4,88 -22,170 q-72,28 -166,0 Z"
            fill={`url(#${id})`} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M70,-350 q30,32 26,96 q-4,88 -22,170 q-34,12 -60,12 q52,-120 20,-256 Z" fill={t.shade} opacity={0.5} />
          {/* hump at the top-back shoulder */}
          <path d="M-66,-358 q26,-26 66,-24 q-30,12 -44,34 Z" fill={t.key} opacity={0.45} />
          <RimLight d="M-92,-84 q-24,-96 -8,-196 q10,-72 66,-92" w={4} opacity={0.55} />
          {/* belly fur break-up */}
          {[[-40, -160, 10], [-8, -120, 12], [24, -180, 10], [-52, -240, 9]].map(([fx, fy, fl], i) => (
            <path key={i} d={`M${fx},${fy} q${(fl as number) / 2},6 ${fl},2`} fill="none" stroke={t.shade} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
          ))}
          {/* dangling forepaws with claws, gentle idle swing */}
          {[-1, 1].map((s2, i) => (
            <g key={i} transform={`translate(${s2 * 66},-232) rotate(${s2 * (6 + paw)})`}>
              <path d="M-14,0 q-4,54 6,96 q16,6 26,-2 q6,-46 -2,-92 Z" fill={i ? t.core : t.shade} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
              {[0, 1, 2].map((c) => <path key={c} d={`M${-6 + c * 9},94 l-2,12`} stroke="#e8dcc8" strokeWidth={4} strokeLinecap="round" />)}
            </g>
          ))}
        </g>
        <Head hx={10} hy={-392} rot={-4} />
      </g>
    );
  }

  // ---- ALL4 / FISH: horizontal bulk, hump the HIGHEST point, head slung forward ----
  const fishing = stance === 'fish';
  const headY = fishing ? -60 : -138;
  const headRot = fishing ? 16 : 0;
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={150} ry={22} opacity={0.3} blur={12} />
      {/* four planted legs */}
      {[-112, -64, 46, 96].map((lx, i) => (
        <path key={i} d={`M${lx},-104 q-4,46 -2,100 l30,0 q2,-50 -4,-98 Z`} fill={i % 2 ? t.shade : t.core} stroke={INK} strokeWidth={6} />
      ))}
      {/* claws on the near front paw */}
      {[0, 1, 2].map((c) => <path key={c} d={`M${104 + c * 8},-6 l2,10`} stroke="#e8dcc8" strokeWidth={4} strokeLinecap="round" />)}
      {/* the bulk: hump peaks over the FRONT shoulders, back slopes to the rump */}
      <g transform={`scale(1,${breath})`} style={{transformOrigin: '0px -140px'} as any}>
        <path d="M-152,-116 q-14,-58 30,-88 q40,-26 96,-30 q52,-4 94,20 q26,18 22,52 q-4,40 -52,52 q-104,18 -170,-6 q-18,-10 -20,-24 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {/* hump highlight at the front-shoulder peak */}
        <path d="M18,-230 q28,-14 56,-6 q-24,10 -36,28 Z" fill={t.key} opacity={0.5} />
        <path d="M68,-198 q26,18 22,52 q-4,40 -52,52 q46,-54 30,-104 Z" fill={t.shade} opacity={0.5} />
        <RimLight d="M-152,-116 q-14,-58 30,-88 q40,-26 96,-30" w={4} opacity={0.55} />
        {/* fur break-up along belly + hump */}
        {[[-90, -104, 10], [-40, -96, 11], [10, -98, 10], [-120, -150, 9], [46, -110, 9]].map(([fx, fy, fl], i) => (
          <path key={i} d={`M${fx},${fy} q${(fl as number) / 2},6 ${fl},2`} fill="none" stroke={t.shade} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        ))}
      </g>
      {/* head slung FORWARD of the shoulders, below the hump line */}
      <Head hx={124} hy={headY} rot={headRot} />
      {/* fishing: a water hint under the dropped jaw */}
      {fishing && (
        <g opacity={0.7}>
          {[0, 1, 2].map((w) => (
            <path key={w} d={`M${120 + w * 34},${6 + 3 * Math.sin(f / 7 + w)} q14,-6 28,0`} fill="none" stroke="#7fb6d9" strokeWidth={4} strokeLinecap="round" />
          ))}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- CARIBOU
// NET-NEW 2026-07-20c (asset-library session #2). The barren-ground caribou:
// lighter build than the moose, C-swept beam antlers with forward shovel, pale
// neck/mane against a brown body, short tail. `trot` 0..1 blends a leggy trot
// cycle (diagonal pairs, head pumping) over the idle graze-lift. Emotion via
// ear + eye. Pairs with multiplicity: scatter several at depth for a herd.
export const Caribou: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  trot?: number; emotion?: 'calm' | 'wary';
}> = ({x, y, scale = 1, f, facing = 1, trot = 0, emotion = 'calm'}) => {
  const id = uid(`cari${x}${y}`);
  const t = tones('#7a5c3e');            // warm brown coat
  const tr = Math.max(0, Math.min(1, trot));
  const gait = f / 4.2;                   // trot cycle phase
  const bob = 3 * Math.sin(f / 22) + tr * 5 * Math.sin(gait * 2);
  const earFlick = emotion === 'wary' ? -12 : 3 * Math.sin(f / 17);
  // diagonal-pair trot: FL+RR vs FR+RL swing in opposition
  const legSwing = (ph: number) => tr * 24 * Math.sin(gait + ph);
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={118} ry={19} opacity={0.3} blur={11} />
      {/* legs: slender, dark socks; diagonal trot pairs */}
      {[[-86, 0], [-44, Math.PI], [40, Math.PI], [84, 0]].map(([lx, ph], i) => (
        <g key={i} transform={`translate(${lx},-108) rotate(${legSwing(ph as number)})`}>
          <rect x={-8} y={0} width={16} height={78} rx={6} fill={i % 2 ? t.core : t.shade} stroke={INK} strokeWidth={5} />
          <rect x={-8} y={72} width={16} height={38} rx={5} fill="#3d2e1e" stroke={INK} strokeWidth={4.5} />
        </g>
      ))}
      {/* body: lighter/leggier than the moose */}
      <g transform={`translate(0,${bob * 0.4})`}>
        <path d="M-118,-124 q6,-52 58,-64 q56,-14 108,-2 q42,10 48,48 q6,36 -12,60 q-84,20 -172,2 q-28,-12 -30,-44 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6.5} strokeLinejoin="round" />
        <path d="M84,-140 q6,36 -12,60 q-36,10 -66,10 q54,-34 42,-82 Z" fill={t.shade} opacity={0.5} />
        <RimLight d="M-118,-124 q6,-52 58,-64 q56,-14 108,-2" w={4} opacity={0.55} />
        {/* the pale mane wrapping the chest/neck (species read #1) */}
        <path d="M42,-186 q34,6 44,34 q10,30 -2,58 q-16,8 -30,4 q16,-50 -12,-96 Z" fill="#e8ddcb" stroke={INK} strokeWidth={5} strokeLinejoin="round" opacity={0.95} />
        {/* short tail */}
        <path d="M-116,-118 q-14,4 -14,20 q10,2 16,-6 Z" fill="#e8ddcb" stroke={INK} strokeWidth={4.5} />
        {/* flank fur break-up */}
        {[[-70, -104, 9], [-28, -96, 10], [16, -100, 9]].map(([fx, fy, fl], i) => (
          <path key={i} d={`M${fx},${fy} q${(fl as number) / 2},5 ${fl},2`} fill="none" stroke={t.shade} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
        ))}
      </g>
      {/* neck + head, pumping with the trot */}
      <g transform={`translate(96,${-168 + bob}) rotate(${bob * 0.6 - tr * 4})`}>
        <path d="M-24,6 q2,-34 30,-42 q30,-8 44,14 q10,18 4,36 q-10,22 -38,20 q-32,-4 -40,-28 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {/* pale muzzle */}
        <path d="M42,-8 q22,0 28,12 q2,12 -10,15 q-16,4 -26,-5 q-2,-16 8,-22 Z" fill="#e8ddcb" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <ellipse cx={64} cy={8} rx={6.5} ry={5.5} fill={INK} />
        <ellipse cx={16} cy={-14} rx={6.5} ry={emotion === 'wary' ? 8.5 : 6.5} fill="#fff" stroke={INK} strokeWidth={3} />
        <circle cx={18} cy={-13} r={3.4} fill={INK} />
        {/* ear */}
        <g transform={`translate(-6,-30) rotate(${earFlick})`}>
          <path d="M0,0 q-16,-8 -22,-24 q14,-3 26,8 Z" fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        </g>
        {/* C-swept beam antlers + the forward shovel (species read #2) */}
        {[1, -1].map((s2, i) => (
          <g key={i} transform={`translate(${2 + s2 * 3},-34) scale(${(s2 === 1 ? 1 : 0.92) * 1.55},1.55) rotate(${s2 * 2})`} opacity={i ? 0.85 : 1}>
            {/* main beam: sweeps back then curves forward high */}
            <path d="M0,0 q-26,-34 -18,-72 q6,-30 34,-44 q-14,26 -8,48 q22,-8 34,-26 q-2,24 -20,38 q16,-2 28,-14 q-4,22 -24,30 q-14,28 -26,40 Z"
              fill={t.key} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            {/* the forward brow shovel over the muzzle */}
            {i === 0 && <path d="M4,-6 q22,2 34,16 q-8,10 -22,6 q-14,-6 -12,-22 Z" fill={t.key} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />}
          </g>
        ))}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- ORCA
// NET-NEW 2026-07-20c (asset-library session #2). The killer whale: glossy
// black body, white eye patch + chin + belly sweep, gray saddle patch behind
// the tall dorsal fin. `surface` 0..1 arcs the body through a breach curve
// (0 = level cruise, 1 = full porpoising arc); swim undulation + pec/fluke
// secondary motion; a blowhole spray puff near the top of the arc.
export const Orca: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; surface?: number;
}> = ({x, y, scale = 1, f, facing = 1, surface = 0}) => {
  const id = uid(`orca${x}${y}`);
  const t = tones('#1a222e');            // glossy near-black
  const su = Math.max(0, Math.min(1, surface));
  const undul = 4 * Math.sin(f / 9);
  const arc = -su * 22;                   // body pitch through the breach
  const fluke = 10 * Math.sin(f / 7) + su * 8;
  const spray = su > 0.6;
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale}) rotate(${arc})`}>
      <FormGradient id={id} t={t} />
      {/* body: torpedo with the blunt orca head */}
      <g transform={`translate(0,${undul})`}>
        <path d="M-150,-40 q-24,-34 -6,-58 q40,-38 130,-40 q86,-2 132,30 q28,20 24,44 q-6,30 -50,40 q-110,26 -196,2 q-28,-8 -34,-18 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6.5} strokeLinejoin="round" />
        {/* white belly sweep */}
        <path d="M-140,-32 q60,26 180,16 q46,-6 88,-24 q6,18 -22,30 q-96,30 -196,4 q-36,-10 -50,-26 Z" fill="#eef4f8" stroke={INK} strokeWidth={4.5} opacity={0.96} />
        {/* gray saddle patch behind the dorsal */}
        <path d="M-24,-92 q30,-8 54,2 q-6,16 -26,20 q-22,2 -28,-22 Z" fill="#8fa0ae" stroke={INK} strokeWidth={3.5} opacity={0.9} />
        {/* the TALL dorsal fin (species read #1): a genuine upright blade */}
        <path d={`M-24,-92 q-2,-92 22,-152 q34,40 38,104 q2,34 -18,50 Z`} fill={t.base} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        <path d="M0,-240 q28,38 32,96 q-8,-12 -22,-16 Z" fill={t.shade} opacity={0.6} />
        {/* white eye patch (species read #2) + eye + chin white */}
        <path d="M66,-72 q36,-16 62,0 q6,18 -18,26 q-36,8 -44,-26 Z" fill="#eef4f8" stroke={INK} strokeWidth={4.5} />
        <circle cx={66} cy={-42} r={5.5} fill={INK} />
        <path d="M118,-42 q18,4 22,16 q-14,8 -28,0 Z" fill="#eef4f8" stroke={INK} strokeWidth={3.5} />
        <RimLight d="M-150,-40 q-24,-34 -6,-58 q40,-38 130,-40" w={4} opacity={0.6} />
        {/* pectoral paddle, sculling */}
        <g transform={`translate(52,-14) rotate(${8 + 6 * Math.sin(f / 8)})`}>
          <path d="M0,0 q26,10 30,36 q-20,10 -36,-2 q-6,-22 6,-34 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        </g>
        {/* tail stock + flukes with follow-through */}
        <g transform={`translate(-152,-52) rotate(${fluke})`}>
          <path d="M0,0 q-30,4 -44,-10 q-8,-14 4,-24 q10,-4 18,4 Z" fill={t.base} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-40,-8 q-26,-18 -28,-42 q22,2 34,20 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-40,-12 q-30,10 -40,32 q24,4 38,-12 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        </g>
        {/* blowhole spray at the top of the arc */}
        {spray && (
          <g opacity={Math.min(1, (su - 0.6) * 3)}>
            {[0, 1, 2, 3].map((k) => (
              <circle key={k} cx={96 + k * 4 - 6 * Math.sin(k * 2)} cy={-112 - k * 14 - 4 * Math.sin(f / 3 + k)} r={5 - k} fill="#cfe6f2" opacity={0.8 - k * 0.15} />
            ))}
          </g>
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- PUFFIN
// NET-NEW 2026-07-20c (asset-library session #2). The horned puffin: upright
// tuxedo seabird, oversized orange-yellow parrot bill, orange feet, white face
// disc. Endearing by build (big head, short body). `flap` 0..1 whirrs the
// stubby wings (they beat FAST); idle: waddle-shift + head tilt + blink.
export const Puffin: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; flap?: number;
}> = ({x, y, scale = 1, f, facing = 1, flap = 0}) => {
  const id = uid(`puff${x}${y}`);
  const t = tones('#1c2430');
  const fl = Math.max(0, Math.min(1, flap));
  const waddle = 3 * Math.sin(f / 14);
  const tilt = 6 * Math.sin(f / 21);
  const wing = fl * 34 * Math.sin(f / 1.6) + (1 - fl) * (4 + 3 * Math.sin(f / 18));
  const blink = ((f + 40) % 130) < 5;
  return (
    <g transform={`translate(${x + waddle},${y}) scale(${scale * facing},${scale}) rotate(${waddle * 0.6})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={2} rx={54} ry={12} opacity={0.3} blur={9} />
      {/* tuxedo body: black back, white front */}
      <path d="M-44,-64 q-10,-64 22,-96 q30,-28 62,-8 q26,18 24,62 q-2,44 -22,66 q-44,18 -74,-6 q-10,-8 -12,-18 Z"
        fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-26,-58 q-6,-52 18,-76 q22,-18 38,-2 q18,20 14,54 q-4,38 -18,52 q-32,10 -52,-28 Z" fill="#f2f6f8" stroke={INK} strokeWidth={4} />
      <RimLight d="M-44,-64 q-10,-64 22,-96 q30,-28 62,-8" w={3.5} opacity={0.55} />
      {/* big orange webbed feet, drawn OVER the belly and pointing forward (machine pass 2026-12-03:
          the old feet sat under the body in shadow, and with no feet and a small beak the bird read
          as a penguin at 0.6). Short orange shanks, then a three-toed web splayed toward the bill. */}
      {[[-14, 0], [16, 1]].map(([fx, k]) => (
        <g key={k} transform={`translate(${fx},-14)`}>
          <path d="M-4,-10 l0,12 l8,0 l0,-12 Z" fill="#e8662a" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-6,0 q14,-4 36,4 l-6,5 l4,5 q-18,4 -38,-2 q-4,-6 4,-12 Z" fill="#f2782c" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M2,4 l18,3 M2,8 l16,6" stroke="#b9471a" strokeWidth={2} strokeLinecap="round" />
        </g>
      ))}
      {/* stubby wing (fast whirr when flapping) */}
      <g transform={`translate(-30,-96) rotate(${wing})`}>
        <path d="M0,0 q-34,10 -44,38 q22,10 40,-4 q10,-16 4,-34 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {/* black collar: the band that parts the white face from the white breast (a penguin's white runs
          straight up into its face; a puffin's does not) */}
      <path d="M-14,-118 q30,12 62,-2 l2,14 q-34,14 -66,2 Z" fill={t.core} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      {/* head: grey-white face disc + the BILL */}
      <g transform={`translate(18,-136) rotate(${tilt})`}>
        <circle r={34} fill={t.base} stroke={INK} strokeWidth={5.5} />
        <circle cx={6} cy={4} r={25} fill="#e9edf0" stroke={INK} strokeWidth={4} />
        {/* the puffin bill: a TALL laterally flat triangle as deep as the face, a grey-yellow base plate,
            a red-orange blade with two pale grooves, and a yellow rosette at the gape */}
        <g transform="translate(22,0) scale(1.22) translate(-22,0)">
        <path d="M24,-24 q24,6 44,26 q-10,14 -44,22 q-6,-24 0,-48 Z" fill="#e4552c" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M24,-24 q9,2 14,5 q-4,22 0,40 q-7,2 -14,3 q-6,-24 0,-48 Z" fill="#d9c98a" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M44,-12 q-3,14 0,26 M54,-4 q-2,9 0,16" fill="none" stroke="#f6c64a" strokeWidth={3} strokeLinecap="round" />
        <path d="M30,2 l38,0" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={24} cy={6} r={4.5} fill="#f6c64a" stroke={INK} strokeWidth={2} />
        </g>
        {/* eye with its red ring, and the dark line that runs back from it */}
        {blink ? (
          <path d="M0,-8 q6,4 12,0" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        ) : (
          <>
            <circle cx={6} cy={-8} r={7} fill="#d84a32" stroke={INK} strokeWidth={2} />
            <circle cx={6} cy={-8} r={4.5} fill={INK} />
            <circle cx={8} cy={-10} r={1.6} fill="#fff" />
          </>
        )}
        <path d="M-1,-6 q-10,4 -18,2" fill="none" stroke="#5b6670" strokeWidth={2.5} strokeLinecap="round" />
        <path d="M2,-17 q4,-9 12,-9" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- GULL
// NET-NEW 2026-12-03 (machine pass, queue puffin-reads-penguin). The glaucous-winged gull, promoted
// from Ep1203's episode-local bird, because the shelf had a Puffin and no gull and 12-03 cast the
// Puffin in the gull's role at 0.6, where it read as a penguin. White head and body, pale grey mantle,
// yellow bill with the red gonys spot, pink legs. `mode` 'fly' beats the wings in an M (`flap` 0..1
// scales the stroke, 0 is a glide); 'perch' folds them along the back with a breath and a head bob.
export const Gull: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; mode?: 'fly' | 'perch'; flap?: number;
}> = ({x, y, scale = 1, f, facing = 1, mode = 'fly', flap = 1}) => {
  const fl = Math.max(0, Math.min(1, flap));
  const w = mode === 'fly' ? fl * Math.sin(f / 2.2) + (1 - fl) * 0.15 * Math.sin(f / 16) : 0;
  const bob = mode === 'perch' ? 2.5 * Math.sin(f / 17) : 0;
  const breath = mode === 'perch' ? 1 + 0.015 * Math.sin(f / 13) : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      {mode === 'perch' && (
        <>
          <ContactShadow cx={0} cy={2} rx={34} ry={7} opacity={0.28} blur={6} />
          {[-8, 8].map((lx) => (
            <path key={lx} d={`M${lx},-18 l0,16 l8,2 M${lx},-2 l-6,2`} fill="none" stroke="#d98b8b" strokeWidth={4} strokeLinecap="round" />
          ))}
        </>
      )}
      <g transform={`translate(0,${mode === 'perch' ? -34 : 0}) scale(1,${breath})`}>
        {mode === 'fly' && (
          <>
            <path d={`M -10 -6 Q -50 ${-40 - 30 * w} -96 ${-20 - 40 * w} Q -60 ${-14 - 10 * w} -20 4 Z`} fill="#B9C3C8" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
            <path d={`M -88 ${-22 - 38 * w} L -96 ${-20 - 40 * w} L -84 ${-14 - 34 * w}`} fill="none" stroke={INK} strokeWidth={4} />
          </>
        )}
        <ellipse cx={0} cy={0} rx={38} ry={16} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
        <path d="M -34 6 Q 0 18 34 6 Q 10 12 -34 6 Z" fill="#C9D2D6" />
        <path d="M -36 2 L -58 -8 L -54 10 Z" fill="#E6EAEC" stroke={INK} strokeWidth={3} />
        {mode === 'perch' ? (
          <path d="M -30 -8 Q 4 -18 26 -6 Q 4 4 -48 0 Z" fill="#B9C3C8" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        ) : (
          <path d="M -30 -6 Q 0 -12 28 -8" stroke="#8E9AA0" strokeWidth={6} fill="none" opacity={0.8} />
        )}
        <g transform={`translate(0,${bob})`}>
          <circle cx={32} cy={-12} r={13} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
          <circle cx={36} cy={-15} r={2.6} fill={INK} />
          <path d="M 43 -12 L 62 -9 L 44 -5 Z" fill="#F2C230" stroke={INK} strokeWidth={2.5} />
          <circle cx={55} cy={-8} r={2} fill="#C8243B" />
        </g>
        {mode === 'fly' && (
          <path d={`M 4 4 Q 40 ${-30 - 34 * w} 70 ${-40 - 44 * w} Q 44 ${-12 - 14 * w} 14 10 Z`} fill="#A7B2B8" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- WOLF
// NET-NEW 2026-07-20c (asset-library session #2). The gray wolf: lean deep-
// chested frame, straight bushy tail (never curled — that's the dog tell),
// grizzled gray saddle over cream legs/belly, amber eyes. `howl` 0..1 tips the
// muzzle skyward with a closed-eye throat stretch; `stalk` 0..1 lowers the head
// below the shoulder line, ears pinned forward, tail flat. Idles: breath, ear
// swivel, tail sway.
export const Wolf: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  howl?: number; stalk?: number; emotion?: 'calm' | 'alert';
}> = ({x, y, scale = 1, f, facing = 1, howl = 0, stalk = 0, emotion = 'calm'}) => {
  const id = uid(`wolf${x}${y}`);
  const t = tones('#6e7480');            // grizzled gray
  const hw = Math.max(0, Math.min(1, howl));
  const st = Math.max(0, Math.min(1, stalk)) * (1 - hw);
  const breath = 1 + 0.013 * Math.sin(f / 15);
  const earSwivel = emotion === 'alert' || st > 0.3 ? -10 : 4 * Math.sin(f / 18);
  const tailSway = (1 - st) * 5 * Math.sin(f / 13);
  const headDrop = st * 44;
  const headTip = -hw * 52 + st * 10;
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={116} ry={18} opacity={0.3} blur={11} />
      {/* legs: cream, lean */}
      {[[-78, 0], [-40, Math.PI], [42, Math.PI], [80, 0]].map(([lx, ph], i) => (
        <g key={i} transform={`translate(${lx},-96) rotate(${st * 6 * Math.sin((ph as number) + 1)})`}>
          <rect x={-8} y={0} width={16} height={94 - st * 18} rx={6} fill={i % 2 ? '#c9c2b4' : '#b5ac9c'} stroke={INK} strokeWidth={5} />
        </g>
      ))}
      {/* body: deep chest tapering to lean hips; stalk crouches it */}
      <g transform={`translate(0,${st * 16}) scale(1,${breath})`}>
        <path d="M-116,-108 q-10,-40 18,-54 l52,-14 q60,-10 104,0 q34,8 44,36 q8,24 -4,44 q-70,18 -156,4 q-38,-8 -58,-16 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {/* the grizzled saddle: a BAND along the topline (not a closed oval) */}
        <path d="M-98,-160 l52,-14 q60,-10 104,0 q20,5 32,16 l-6,10 q-24,-12 -60,-14 q-56,-4 -100,8 q-16,5 -26,10 Z" fill={t.shade} opacity={0.65} />
        {/* cream belly */}
        <path d="M-96,-90 q60,18 150,8 q-4,12 -22,16 q-80,10 -122,-10 Z" fill="#c9c2b4" stroke={INK} strokeWidth={3.5} opacity={0.9} />
        <RimLight d="M-112,-104 q-8,-44 30,-58 q44,-18 96,-14" w={3.5} opacity={0.55} />
        {/* fur break-up */}
        {[[-64, -122, 9], [-18, -128, 10], [30, -120, 9]].map(([fx, fy, fl], i) => (
          <path key={i} d={`M${fx},${fy} q${(fl as number) / 2},5 ${fl},2`} fill="none" stroke={t.shade} strokeWidth={2.5} strokeLinecap="round" opacity={0.75} />
        ))}
      </g>
      {/* STRAIGHT bushy tail (the wolf tell) */}
      <g transform={`translate(-112,${-118 + st * 22}) rotate(${tailSway + st * 14})`}>
        <path d="M0,0 q-40,6 -64,28 q-10,12 -4,24 q22,4 44,-10 q22,-16 24,-42 Z" fill={t.core} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        <path d="M-56,24 q-8,10 -4,22 q14,2 26,-6 Z" fill="#c9c2b4" stroke={INK} strokeWidth={3.5} />
      </g>
      {/* neck wedge into the chest, then the head (bigger, connected) */}
      <path d={`M64,${-150 + headDrop * 0.5} q28,-16 56,-10 l14,26 q-30,14 -58,6 Z`} fill={t.base} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <g transform={`translate(112,${-152 + headDrop}) rotate(${headTip}) scale(1.28)`}>
        <path d="M-30,4 q0,-30 26,-38 q28,-8 42,10 q10,14 6,30 q-8,20 -34,18 q-30,-2 -40,-20 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {/* long tapered muzzle */}
        <path d="M34,-12 q28,-2 40,8 q4,10 -6,15 q-18,7 -32,-2 q-6,-12 -2,-21 Z" fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <ellipse cx={72} cy={0} rx={6} ry={5} fill={INK} />
        {/* cream chin/cheek */}
        <path d="M-2,14 q18,10 36,4 q-4,10 -18,12 q-16,0 -18,-16 Z" fill="#c9c2b4" stroke={INK} strokeWidth={3.5} />
        {/* howl: closed-arc eye + open muzzle; else amber eye */}
        {hw > 0.4 ? (
          <path d="M8,-14 q7,5 14,0" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        ) : (
          <>
            <ellipse cx={14} cy={-12} rx={6.5} ry={st > 0.3 ? 5 : 6.5} fill="#e8b23e" stroke={INK} strokeWidth={3} />
            <circle cx={16} cy={-11} r={3} fill={INK} />
          </>
        )}
        {hw > 0.4 && <path d={`M56,4 q10,6 6,${14 + hw * 6} q-12,2 -16,-8 Z`} fill="#5b1b1b" stroke={INK} strokeWidth={3.5} />}
        {/* pricked ears */}
        {[[-8, -30, -6], [14, -34, 8]].map(([ex, ey, er], i) => (
          <g key={i} transform={`translate(${ex},${ey}) rotate(${(er as number) + earSwivel})`}>
            <path d="M0,0 L-9,-24 L10,-6 Z" fill={i ? t.base : t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          </g>
        ))}
      </g>
      {/* howl breath puff */}
      {hw > 0.6 && (
        <g opacity={(hw - 0.6) * 2}>
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={150 + k * 12} cy={-210 - k * 18} r={6 - k} fill="#e8eef5" opacity={0.7 - k * 0.2} />
          ))}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- RED FOX
// NET-NEW 2026-07-20c (asset-library session #2). Small, quick, delicate:
// flame-red coat, black stockings + ear tips, white chest bib and tail tip
// (the diagnostic), huge triangular ears, a lush tail nearly body-length.
// `pounce` 0..1 arcs the mouse-jump (crouch -> vault, forepaws tucked);
// idles: light bounce, ear radar, tail curl.
export const RedFox: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; pounce?: number;
}> = ({x, y, scale = 1, f, facing = 1, pounce = 0}) => {
  const id = uid(`fox${x}${y}`);
  const t = tones('#c25a28');            // flame red
  const po = Math.max(0, Math.min(1, pounce));
  // pounce arc: crouch (0-0.3), vault up (0.3-0.7), nose-down dive (0.7-1)
  const crouch = po < 0.3 ? po / 0.3 : Math.max(0, 1 - (po - 0.3) / 0.25);
  const vault = po > 0.3 ? Math.sin(((po - 0.3) / 0.7) * Math.PI) : 0;
  const dive = po > 0.7 ? (po - 0.7) / 0.3 : 0;
  const bounce = (1 - po) * 1.8 * Math.sin(f / 11);
  const earRadar = 6 * Math.sin(f / 16);
  const tailCurl = 8 * Math.sin(f / 14) + po * 22;
  return (
    <g transform={`translate(${x},${y + bounce - vault * 88}) scale(${scale * facing},${scale}) rotate(${-vault * 10 + dive * 38 + crouch * 4})`}>
      <FormGradient id={id} t={t} />
      {po < 0.2 && <ContactShadow cx={0} cy={4} rx={74} ry={13} opacity={0.28} blur={9} />}
      {/* black-stocking legs (tucked in the vault) */}
      {[[-46, 0], [-20, Math.PI], [24, Math.PI], [48, 0]].map(([lx, ph], i) => (
        <g key={i} transform={`translate(${lx},-58) rotate(${vault * (i < 2 ? 34 : -20)})`}>
          <rect x={-6} y={0} width={12} height={56 - crouch * 14 - vault * 10} rx={5} fill="#1c1c22" stroke={INK} strokeWidth={4} />
        </g>
      ))}
      {/* body: small and delicate */}
      <g transform={`scale(1,${1 - crouch * 0.14})`}>
        <path d="M-64,-62 q-6,-30 22,-40 q30,-12 62,-8 q28,4 38,24 q8,18 0,32 q-44,14 -94,4 q-24,-6 -28,-12 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {/* white chest bib */}
        <path d="M38,-84 q18,10 20,32 q-2,16 -14,20 q-8,-30 -22,-46 Z" fill="#f2ede2" stroke={INK} strokeWidth={3.5} />
        <RimLight d="M-64,-62 q-6,-30 22,-40 q30,-12 62,-8" w={3} opacity={0.55} />
      </g>
      {/* the LUSH tail with the white tip (diagnostic) */}
      <g transform={`translate(-62,${-70}) rotate(${tailCurl})`}>
        <path d="M0,0 q-44,-2 -72,20 q-16,14 -12,30 q20,10 48,-2 q30,-14 36,-48 Z" fill={t.base} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-78,44 q-8,8 -6,18 q16,4 30,-6 Z" fill="#f2ede2" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-6,4 q-30,0 -50,14" fill="none" stroke={t.shade} strokeWidth={3} opacity={0.6} />
      </g>
      {/* head: sharp small face, huge ears */}
      <g transform={`translate(64,${-84 + crouch * 10}) rotate(${dive * 24})`}>
        <path d="M-22,2 q-2,-22 18,-28 q22,-6 32,8 q8,12 2,24 q-8,14 -28,12 q-20,-2 -24,-16 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {/* white cheek + sharp muzzle */}
        <path d="M22,-4 q18,-2 26,6 q2,8 -6,10 q-14,4 -22,-4 q-2,-8 2,-12 Z" fill="#f2ede2" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <ellipse cx={46} cy={4} rx={4.5} ry={4} fill={INK} />
        <ellipse cx={6} cy={-8} rx={5} ry={po > 0.3 ? 6 : 5} fill="#e8b23e" stroke={INK} strokeWidth={2.5} />
        <circle cx={7.5} cy={-7} r={2.4} fill={INK} />
        {/* HUGE triangular ears, black-tipped, radar-swiveling */}
        {[[-10, -22, -8], [10, -24, 10]].map(([ex, ey, er], i) => (
          <g key={i} transform={`translate(${ex},${ey}) rotate(${(er as number) + earRadar})`}>
            <path d="M0,0 L-10,-28 L12,-8 Z" fill={t.base} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            <path d="M-10,-28 L-4,-12 L4,-16 Z" fill="#1c1c22" />
          </g>
        ))}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- DALL SHEEP
// NET-NEW 2026-07-20c (asset-library session #2). The white mountain monarch:
// snow-white coat, massive amber curl horns (ram; `ewe` swaps to short spikes),
// blocky roman nose, perched on crags. `graze` 0..1 drops the head to feed;
// idles: breath, jaw chew when grazing, ear flick, weight shift.
export const DallSheep: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  ewe?: boolean; graze?: number;
}> = ({x, y, scale = 1, f, facing = 1, ewe = false, graze = 0}) => {
  const id = uid(`dall${x}${y}`);
  const t = tones('#e8e4da');            // snow white (warm)
  const gz = Math.max(0, Math.min(1, graze));
  const breath = 1 + 0.012 * Math.sin(f / 15);
  const shift = 2 * Math.sin(f / 28);
  const chew = gz * 3 * Math.sin(f / 5);
  const headDrop = gz * 58;
  const earFlick = 4 * Math.sin(f / 19 + 1);
  return (
    <g transform={`translate(${x + shift},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={96} ry={16} opacity={0.28} blur={10} />
      {/* sturdy legs, dark hooves */}
      {[-62, -30, 30, 60].map((lx, i) => (
        <g key={i}>
          <rect x={lx - 8} y={-88} width={16} height={82} rx={6} fill={i % 2 ? t.core : t.base} stroke={INK} strokeWidth={5} />
          <rect x={lx - 8} y={-12} width={16} height={12} rx={3} fill="#3a342c" stroke={INK} strokeWidth={3.5} />
        </g>
      ))}
      {/* compact woolly body */}
      <g transform={`scale(1,${breath})`}>
        <path d="M-92,-92 q-10,-40 22,-56 q36,-20 84,-16 q40,4 54,30 q10,22 2,42 q-58,18 -128,6 q-28,-6 -34,-6 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M64,-134 q10,22 2,42 q-26,9 -54,10 q38,-26 30,-56 Z" fill={t.shade} opacity={0.55} />
        <RimLight d="M-92,-92 q-10,-40 22,-56 q36,-20 84,-16" w={3.5} opacity={0.6} />
        {/* wool texture scallops */}
        {[[-58, -108, 10], [-20, -118, 11], [16, -112, 10], [-40, -96, 9]].map(([wx, wy, wr], i) => (
          <path key={i} d={`M${wx},${wy} q${(wr as number) / 2},${(wr as number) / 2} ${wr},0`} fill="none" stroke={t.shade} strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />
        ))}
      </g>
      {/* stub tail */}
      <path d="M-88,-96 q-10,2 -12,12 q8,4 14,-2 Z" fill={t.core} stroke={INK} strokeWidth={4} />
      {/* neck + head with the horn curl */}
      <g transform={`translate(78,${-118 + headDrop}) rotate(${gz * 26})`}>
        <path d="M-24,4 q-2,-26 20,-32 q24,-6 36,8 q10,12 6,26 q-6,18 -30,16 q-24,-2 -32,-18 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {/* roman nose muzzle */}
        <path d={`M30,-6 q18,2 24,${12 + chew * 0.4} q0,10 -12,11 q-14,2 -20,-8 q-2,-10 8,-15 Z`} fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <ellipse cx={48} cy={10} rx={4.5} ry={4} fill={INK} />
        <ellipse cx={8} cy={-10} rx={5.5} ry={5} fill="#e8b23e" stroke={INK} strokeWidth={2.5} />
        <circle cx={9} cy={-9} r={2.6} fill={INK} />
        {/* ear */}
        <g transform={`translate(-12,-20) rotate(${earFlick})`}>
          <path d="M0,0 q-14,-4 -20,-14 q10,-5 20,2 Z" fill={t.core} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
        {/* horns: massive amber curl (ram) or ewe spikes */}
        {ewe ? (
          <path d="M-2,-26 q-2,-16 8,-22 q8,8 4,22 Z" fill="#c9a06a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        ) : (
          <>
            {/* far horn */}
            <path d="M-8,-24 q-30,-12 -34,-40 q-2,-24 16,-34 q22,-10 36,6 q10,14 2,26 q-6,10 -16,10 q-8,0 -12,-8"
              fill="none" stroke="#b08a54" strokeWidth={13} strokeLinecap="round" opacity={0.75} />
            {/* near horn: the full curl */}
            <path d="M2,-28 q-34,-14 -38,-46 q-2,-28 20,-38 q26,-12 42,8 q12,16 2,30 q-8,12 -20,11 q-10,-1 -14,-10"
              fill="none" stroke="#c9a06a" strokeWidth={15} strokeLinecap="round" />
            {/* growth ridges */}
            {[0.25, 0.5, 0.75].map((tt, i) => (
              <circle key={i} cx={2 - 36 * Math.sin(tt * 3.6)} cy={-28 - 40 * Math.sin(tt * 2.6)} r={2.2} fill="#8a6a3e" opacity={0.8} />
            ))}
          </>
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- SEA OTTER
// NET-NEW 2026-07-20c (asset-library session #2). The charmer: floats on its
// back, paws on chest, big whiskered muzzle. `mode`: 'float' (backstroke bob,
// optional `withRock` cracking a shell with tick-tock paws) or 'dive' (arched
// porpoise silhouette). Idles: water bob, paw tap, whisker twitch, kicky feet.
export const SeaOtter: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  mode?: 'float' | 'dive'; withRock?: boolean;
}> = ({x, y, scale = 1, f, facing = 1, mode = 'float', withRock = true}) => {
  const id = uid(`otter${x}${y}`);
  const t = tones('#5a4634');            // rich brown
  const bob = 3 * Math.sin(f / 14);
  const paw = withRock ? 10 * Math.sin(f / 6) : 3 * Math.sin(f / 12);
  const feetKick = 8 * Math.sin(f / 9);
  if (mode === 'dive') {
    return (
      <g transform={`translate(${x},${y}) scale(${scale * facing},${scale}) rotate(-18)`}>
        <FormGradient id={id} t={t} />
        <path d="M-90,-20 q-14,-26 8,-38 q50,-26 118,-14 q34,8 40,30 q4,18 -12,26 q-70,20 -128,6 q-22,-6 -26,-10 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        <path d="M-88,-24 q-30,10 -40,30 q16,8 34,-2 q14,-10 16,-26 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={62} cy={-34} r={5} fill={INK} />
        <RimLight d="M-90,-20 q-14,-26 8,-38 q50,-26 118,-14" w={3.5} opacity={0.55} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y + bob}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      {/* water line hint */}
      <path d={`M-120,6 q60,${4 + 2 * Math.sin(f / 10)} 120,0 q60,-4 130,2`} fill="none" stroke="#7fb6d9" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
      {/* the floating back-body: a relaxed banana */}
      <path d="M-104,-10 q-16,-24 6,-36 q40,-22 106,-18 q46,4 64,24 q10,14 0,26 q-40,18 -104,14 q-52,-4 -72,-10 Z"
        fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
      {/* pale chest/face fur */}
      <path d="M18,-52 q30,-4 46,10 q6,10 -2,18 q-24,10 -44,-2 q-8,-16 0,-26 Z" fill="#a8886a" stroke={INK} strokeWidth={3.5} opacity={0.9} />
      <RimLight d="M-104,-10 q-16,-24 6,-36 q40,-22 106,-18" w={3.5} opacity={0.5} />
      {/* kicky webbed feet up out of the water */}
      <g transform={`translate(-92,-34) rotate(${feetKick})`}>
        <path d="M0,0 q-18,-14 -34,-12 q-4,10 8,18 q14,8 26,2 Z" fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
      </g>
      <g transform={`translate(-70,-40) rotate(${-feetKick * 0.7})`}>
        <path d="M0,0 q-16,-16 -32,-16 q-6,10 6,20 q14,9 26,4 Z" fill={t.shade} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
      </g>
      {/* head: big round, whiskered muzzle */}
      <g transform={`translate(64,-46)`}>
        <circle r={30} fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} />
        <circle cx={6} cy={6} r={19} fill="#a8886a" stroke={INK} strokeWidth={3.5} />
        {/* muzzle + nose */}
        <ellipse cx={10} cy={4} rx={9} ry={7} fill="#e8ddcb" stroke={INK} strokeWidth={3} />
        <path d="M6,0 l8,0 l-4,5 Z" fill={INK} />
        {/* whiskers twitch */}
        {[-1, 0, 1].map((k) => (
          <path key={k} d={`M18,${2 + k * 4} q14,${k * 2 + 2 * Math.sin(f / 8)} 26,${k * 3}`} fill="none" stroke="#e8ddcb" strokeWidth={2} strokeLinecap="round" />
        ))}
        {/* eyes + tiny ears */}
        <circle cx={-6} cy={-8} r={4} fill={INK} />
        <circle cx={-4.6} cy={-9.4} r={1.4} fill="#fff" />
        <circle cx={-24} cy={-14} r={5} fill={t.core} stroke={INK} strokeWidth={3} />
      </g>
      {/* paws on chest, cracking a shell tick-tock */}
      <g transform={`translate(30,-56) rotate(${paw})`}>
        <circle cx={0} cy={0} r={9} fill={t.core} stroke={INK} strokeWidth={4} />
        <circle cx={-18} cy={2} r={9} fill={t.shade} stroke={INK} strokeWidth={4} />
        {withRock && <ellipse cx={-9} cy={-8} rx={11} ry={8} fill="#8b93a0" stroke={INK} strokeWidth={3.5} />}
      </g>
      {/* splash droplets on the paw beat */}
      {withRock && Math.abs(Math.sin(f / 6)) > 0.92 && (
        <g opacity={0.8}>
          {[0, 1].map((k) => <circle key={k} cx={26 + k * 14} cy={-78 - k * 6} r={3} fill="#cfe6f2" />)}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- HUMPBACK
// NET-NEW 2026-07-20c (asset-library session #2). The whale of Southeast:
// knobbled head (tubercles), impossibly long white pectorals, throat grooves,
// the fluke-up dive. `mode`: 'breach' (body arcing clear, pecs flung, spray),
// 'fluke' (the classic tail-up dive silhouette), 'cruise' (level swim, blow).
export const Humpback: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  mode?: 'cruise' | 'breach' | 'fluke';
}> = ({x, y, scale = 1, f, facing = 1, mode = 'cruise'}) => {
  const id = uid(`hump${x}${y}`);
  const t = tones('#2c3a4a');            // slate blue-gray
  const undul = 3 * Math.sin(f / 12);
  if (mode === 'fluke') {
    // the classic dive: tail stock rising out of the water, flukes spread
    const drip = (f % 40) / 40;
    return (
      <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
        <FormGradient id={id} t={t} />
        {/* waterline */}
        <path d={`M-140,0 q70,${5 + 3 * Math.sin(f / 9)} 140,0 q70,-5 150,2`} fill="none" stroke="#7fb6d9" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
        {/* tail stock arcing up */}
        <path d="M-40,6 q-10,-70 24,-118 q10,-12 24,-10 q16,26 10,64 q-6,42 -30,70 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {/* the flukes: two trailing-edge-scalloped blades, white beneath */}
        <g transform={`translate(10,-120) rotate(${4 * Math.sin(f / 16)})`}>
          <path d="M0,0 q-46,-28 -88,-20 q-10,14 4,26 q40,22 82,10 Z" fill={t.base} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
          <path d="M2,0 q48,-30 92,-24 q12,14 -2,28 q-42,24 -88,12 Z" fill={t.core} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
          <path d="M-84,-16 q40,18 80,10 l-2,8 q-40,10 -76,-8 Z" fill="#e8eef4" opacity={0.85} />
        </g>
        {/* dripping water off the flukes */}
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={-30 + k * 34} cy={-96 + drip * 90 + k * 8} r={3.5 - k * 0.6} fill="#cfe6f2" opacity={Math.max(0, 0.9 - drip)} />
        ))}
      </g>
    );
  }
  if (mode === 'breach') {
    return (
      <g transform={`translate(${x},${y}) scale(${scale * facing},${scale}) rotate(-34)`}>
        <FormGradient id={id} t={t} />
        {/* arcing body clear of the water */}
        <path d="M-140,-10 q-16,-40 20,-58 q60,-34 150,-28 q60,6 76,40 q10,26 -8,44 q-90,30 -180,14 q-46,-8 -58,-12 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6.5} strokeLinejoin="round" />
        {/* throat grooves */}
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M${-60 + k * 6},${10 - k * 10} q90,22 170,6`} fill="none" stroke="#e8eef4" strokeWidth={3} opacity={0.5} />
        ))}
        {/* the LONG white pectoral flung out */}
        <g transform={`translate(30,-6) rotate(${18 + 6 * Math.sin(f / 10)})`}>
          <path d="M0,0 q40,44 96,58 q16,-4 12,-20 q-30,-44 -84,-56 q-20,2 -24,18 Z" fill="#e8eef4" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          {/* knobbled leading edge */}
          {[0.25, 0.5, 0.75].map((tt, i) => <circle key={i} cx={tt * 96} cy={tt * 52 - 6} r={3} fill={t.shade} opacity={0.7} />)}
        </g>
        {/* knobbled rostrum (tubercles) + eye + jaw line */}
        {[[112, -54], [128, -44], [140, -30]].map(([tx, ty], i) => <circle key={i} cx={tx} cy={ty} r={3.4} fill={t.key} stroke={INK} strokeWidth={2} />)}
        <circle cx={104} cy={-6} r={6} fill={INK} />
        <path d="M150,-16 q-40,18 -96,14" fill="none" stroke={INK} strokeWidth={4} opacity={0.7} />
        <RimLight d="M-140,-10 q-16,-40 20,-58 q60,-34 150,-28" w={4} opacity={0.6} />
        {/* breach spray sheeting off */}
        {[0, 1, 2, 3, 4].map((k) => (
          <circle key={k} cx={-100 - k * 22 + 8 * Math.sin(f / 5 + k)} cy={30 + k * 12} r={7 - k} fill="#cfe6f2" opacity={0.8 - k * 0.14} />
        ))}
      </g>
    );
  }
  // cruise: level swim with the blow
  return (
    <g transform={`translate(${x},${y + undul}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <path d={`M-160,-16 q70,${6 + 3 * Math.sin(f / 8)} 160,0 q80,-6 170,4`} fill="none" stroke="#7fb6d9" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
      {/* long back breaking the surface, small dorsal hump */}
      <path d="M-130,-18 q-8,-30 30,-40 q70,-22 150,-12 q44,6 56,26 q6,14 -4,22 q-100,18 -186,8 q-40,-6 -46,-4 Z"
        fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M28,-62 q12,-10 22,-2 q4,8 -4,14 q-14,2 -18,-12 Z" fill={t.base} stroke={INK} strokeWidth={4.5} />
      {/* knobbled rostrum + eye */}
      {[[86, -50], [100, -42], [112, -32]].map(([tx, ty], i) => <circle key={i} cx={tx} cy={ty} r={3} fill={t.key} stroke={INK} strokeWidth={2} />)}
      <circle cx={78} cy={-18} r={5.5} fill={INK} />
      <RimLight d="M-130,-18 q-8,-30 30,-40 q70,-22 150,-12" w={3.5} opacity={0.55} />
      {/* the blow: a tall V mist column */}
      <g opacity={0.5 + 0.3 * Math.sin(f / 20)}>
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} cx={96 + (k % 2 ? 7 : -7) * (k / 2)} cy={-72 - k * 16} r={5 + k * 2.4} fill="#dcecf5" opacity={0.65 - k * 0.12} />
        ))}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- PTARMIGAN
// NET-NEW 2026-07-20c (asset-library session #2). The state bird: a plump
// grouse; `season` 'winter' (all-white with the black tail edge + red eye comb)
// or 'summer' (mottled brown). Feathered snowshoe feet. Idles: pecking bob,
// head jerk, feather shake; `flush` 0..1 startles it into a wing-burst.
export const Ptarmigan: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  season?: 'winter' | 'summer'; flush?: number;
}> = ({x, y, scale = 1, f, facing = 1, season = 'winter', flush = 0}) => {
  const id = uid(`ptar${x}${y}${season}`);
  const t = tones(season === 'winter' ? '#eef0ee' : '#8a6a44');
  const flu = Math.max(0, Math.min(1, flush));
  const peck = flu > 0.2 ? 0 : Math.max(0, Math.sin(f / 8)) * 12;
  const jerk = 4 * Math.sin(f / 23);
  const wingBurst = flu * (26 + 10 * Math.sin(f / 1.8));
  return (
    <g transform={`translate(${x},${y - flu * 40}) scale(${scale * facing},${scale}) rotate(${-flu * 14})`}>
      <FormGradient id={id} t={t} />
      {flu < 0.2 && <ContactShadow cx={0} cy={2} rx={44} ry={9} opacity={0.28} blur={8} />}
      {/* feathered snowshoe feet */}
      {[-12, 12].map((fx, i) => (
        <g key={i}>
          <path d={`M${fx - 10},-4 q10,-6 20,0 l-4,6 -12,0 Z`} fill={t.base} stroke={INK} strokeWidth={3} />
        </g>
      ))}
      {/* plump body */}
      <path d="M-40,-30 q-10,-38 18,-52 q26,-14 50,-2 q20,12 18,38 q-2,22 -20,30 q-34,12 -58,-4 q-8,-6 -8,-10 Z"
        fill={`url(#${id})`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {/* summer mottling / winter purity */}
      {season === 'summer' && [[-18, -52, 5], [4, -60, 4], [18, -44, 5], [-8, -38, 4]].map(([mx, my, mr], i) => (
        <circle key={i} cx={mx} cy={my} r={mr} fill="#5f4a2c" opacity={0.65} />
      ))}
      {/* the black tail edge (winter diagnostic) */}
      <path d="M-38,-34 q-14,2 -20,10 q8,8 20,4 Z" fill={season === 'winter' ? '#1c1c22' : '#3a2c1c'} stroke={INK} strokeWidth={3.5} />
      <RimLight d="M-40,-30 q-10,-38 18,-52 q26,-14 50,-2" w={3} opacity={0.6} />
      {/* wing (bursts on flush) */}
      <g transform={`translate(-8,-52) rotate(${wingBurst})`}>
        <path d="M0,0 q-24,4 -34,18 q12,10 30,4 q10,-8 4,-22 Z" fill={t.core} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
      {/* head on a pecking bob */}
      <g transform={`translate(30,${-64 + peck}) rotate(${jerk})`}>
        <circle r={16} fill={`url(#${id})`} stroke={INK} strokeWidth={4.5} />
        {/* the red eye comb */}
        <path d="M-6,-12 q6,-8 14,-4 q-2,6 -12,7 Z" fill="#e8402f" stroke={INK} strokeWidth={2.5} />
        <circle cx={4} cy={-4} r={3.4} fill={INK} />
        <circle cx={5.2} cy={-5} r={1.2} fill="#fff" />
        {/* stubby beak */}
        <path d="M14,0 l10,3 -10,4 Z" fill="#3a342c" stroke={INK} strokeWidth={2.5} />
      </g>
      {/* flush snow-poof */}
      {flu > 0.3 && (
        <g opacity={(flu - 0.3) * 1.4}>
          {[0, 1, 2].map((k) => <circle key={k} cx={-20 - k * 12} cy={6 + k * 4} r={5 - k} fill="#f2f6f8" opacity={0.8 - k * 0.2} />)}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- KING CRAB
// NET-NEW 2026-07-20c (asset-library session #2). The Bering Sea money crab:
// spiky carmine carapace, one oversized right claw, six walking legs that
// scuttle. `scuttle` 0..1 walks it sideways (legs ripple in wave phase);
// `clawSnap` 0..1 snaps the big claw open-shut. Eyestalks with googly reach.
/** KingCrab's gait (machine pass 2026-12-23, queue held-figure-motion repeat 7). Two alternating tripods
 *  (legs 0, 2, 4 and 1, 3, 5) step half a cycle apart. A cycle is one stride of 4 * CRAB_REACH local units:
 *  in the stance half a foot slides back LINEARLY at exactly the body's speed, so it stays planted on the
 *  ground in world space; in the swing half it lifts CRAB_LIFT and returns forward. `travel` is the px the
 *  crab has moved in the parent's x (its x minus the start x), so the legs step only when it moves, and
 *  backwards when it backs up. Exported for tests/kingcrab_gait.tsx. */
export const CRAB_REACH = 16;
export const CRAB_LIFT = 18;
export function crabGait(travel: number, scale = 1, facing: 1 | -1 = 1) {
  const stride = 4 * CRAB_REACH * scale;
  const cyc = (facing * travel) / stride;
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const u = ((cyc + (i % 2) * 0.5) % 1 + 1) % 1;
    if (u < 0.5) return {dx: CRAB_REACH * (1 - 4 * u), lift: 0, stance: true};
    const w = (u - 0.5) * 2;
    const e = w * w * (3 - 2 * w);
    return {dx: -CRAB_REACH + 2 * CRAB_REACH * e, lift: CRAB_LIFT * Math.sin(Math.PI * w), stance: false};
  });
}

export const KingCrab: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  scuttle?: number; clawSnap?: number;
  /** machine pass 2026-12-23: px walked in the parent's x (x minus the start x). When set, the legs step in a
   *  planted alternating gait driven by the travel, the body bobs on each step and the claws swing; `scuttle`
   *  is then ignored. Unset, the crab renders exactly as before. */
  travel?: number;
}> = ({x, y, scale = 1, f, facing = 1, scuttle = 0, clawSnap = 0, travel}) => {
  const id = uid(`crab${x}${y}`);
  const t = tones('#c23a28');            // carmine
  const walking = travel !== undefined && Number.isFinite(travel);
  const sc = walking ? 0 : Math.max(0, Math.min(1, scuttle));
  const snap = Math.max(0, Math.min(1, clawSnap)) * (0.5 + 0.5 * Math.sin(f / 4));
  const gait = walking ? crabGait(travel as number, scale, facing) : null;
  // the body rides up as each tripod pushes off (twice a stride)
  const stepBob = gait ? -3 * (gait[0].lift + gait[1].lift) / CRAB_LIFT : 0;
  const clawSwing = gait ? 5 * (gait[0].dx / CRAB_REACH) : 0;
  const bob = 2 * Math.sin(f / 12) + sc * 2 * Math.sin(f / 3) + stepBob;
  return (
    <g transform={`translate(${x + sc * 3 * Math.sin(f / 3)},${y + bob}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={92} ry={14} opacity={0.3} blur={10} />
      {/* six walking legs, wave-phase scuttle, spiky joints */}
      {[[-70, 0], [-46, 1], [-22, 2], [26, 2.4], [50, 1.2], [74, 0.2]].map(([lx, ph], i) => {
        const spread = i < 3 ? -1 : 1;
        if (gait) {
          // hip fixed, knee follows half the foot's slide, foot at the gait's offset; the foot lands at y -bob
          // relative to the body (the whole bob, in local units) so it stays on the ground line while the body rides up
          const g = gait[i];
          const ground = bob / scale;
          const kx = spread * 10 + g.dx * 0.5, ky = 34 - g.lift * 0.6 - ground * 0.5;
          const fx = spread * 22 + g.dx, fy = 44 - g.lift - ground;
          const d = `M0,0 Q${spread * 12 + g.dx * 0.3},14 ${kx.toFixed(2)},${ky.toFixed(2)} Q${(kx + spread * 2).toFixed(2)},${(ky + 8).toFixed(2)} ${fx.toFixed(2)},${fy.toFixed(2)}`;
          return (
            <g key={i} transform={`translate(${lx},-40)`} data-foot={`${(lx + fx).toFixed(2)} ${(fy - 40).toFixed(2)}`}>
              <path d={d} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
              <path d={d} fill="none" stroke={i % 2 ? t.core : t.base} strokeWidth={5.5} strokeLinecap="round" />
            </g>
          );
        }
        const lift = sc * 8 * Math.max(0, Math.sin(f / 3 + (ph as number) * 2));
        return (
          <g key={i} transform={`translate(${lx},-40)`}>
            <path d={`M0,0 q${spread * 12},14 ${spread * 10},${34 - lift} q${spread * 2},8 ${spread * 12},${10 - lift * 0.4}`}
              fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
            <path d={`M0,0 q${spread * 12},14 ${spread * 10},${34 - lift} q${spread * 2},8 ${spread * 12},${10 - lift * 0.4}`}
              fill="none" stroke={i % 2 ? t.core : t.base} strokeWidth={5.5} strokeLinecap="round" />
          </g>
        );
      })}
      {/* spiky carapace */}
      <path d="M-78,-56 q-8,-34 24,-46 q34,-14 74,-10 q34,4 48,26 q10,20 0,36 q-46,16 -104,8 q-34,-6 -42,-14 Z"
        fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {/* carapace spikes */}
      {[[-58, -96], [-28, -106], [6, -108], [38, -100], [62, -84]].map(([sx2, sy2], i) => (
        <path key={i} d={`M${sx2},${sy2} l5,-12 l6,11 Z`} fill={t.key} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      ))}
      {/* shell mottling */}
      {[[-40, -74, 5], [-6, -82, 4], [24, -72, 5]].map(([mx, my, mr], i) => (
        <circle key={i} cx={mx} cy={my} r={mr} fill={t.shade} opacity={0.5} />
      ))}
      <RimLight d="M-78,-56 q-8,-34 24,-46 q34,-14 74,-10" w={3.5} opacity={0.55} />
      {/* the OVERSIZED right claw, snapping */}
      <g transform={clawSwing ? `translate(96,-64) rotate(${(-8 + clawSwing).toFixed(2)})` : 'translate(96,-64) rotate(-8)'}>
        <path d="M-10,10 q-4,-18 12,-24 q20,-6 34,4 q12,10 10,26 q-4,18 -24,20 q-22,2 -32,-26 Z" fill={t.base} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {/* fixed finger */}
        <path d="M28,10 q22,2 34,12 q-4,10 -16,10 q-16,-2 -24,-12 Z" fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        {/* snapping thumb */}
        <g transform={`rotate(${-18 - snap * 26} 22 2)`}>
          <path d="M22,2 q24,-8 38,-2 q0,10 -12,12 q-16,2 -26,-10 Z" fill={t.key} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        </g>
      </g>
      {/* smaller left claw */}
      <g transform={clawSwing ? `translate(-92,-58) rotate(${(14 - clawSwing).toFixed(2)})` : 'translate(-92,-58) rotate(14)'}>
        <path d="M0,0 q-16,-4 -22,6 q2,10 14,10 q12,-2 8,-16 Z" fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
      </g>
      {/* eyestalks */}
      {[[46, -8], [66, 6]].map(([ex], i) => (
        <g key={i} transform={`translate(${28 + i * 22},-102)`}>
          <line x1={0} y1={14} x2={0} y2={0} stroke={INK} strokeWidth={4.5} />
          <circle cy={-4} r={7} fill="#fff" stroke={INK} strokeWidth={3.5} />
          <circle cx={1.5} cy={-4} r={3} fill={INK} />
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- MOSQUITO
// NET-NEW 2026-07-20c (asset-library session #2). The unofficial state bird,
// built for COMIC beats: comically oversized proboscis, whiny wing blur,
// dangling legs. `divebomb` 0..1 arcs an attack run; `swat` 0..1 sends it
// tumbling with dizzy stars. Hover wobble idle.
export const Mosquito: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  divebomb?: number; swat?: number;
}> = ({x, y, scale = 1, f, facing = 1, divebomb = 0, swat = 0}) => {
  const id = uid(`mosq${x}${y}`);
  const t = tones('#4a4436');
  const dv = Math.max(0, Math.min(1, divebomb)) * (1 - swat);
  const sw = Math.max(0, Math.min(1, swat));
  const wob = (1 - dv - sw) * 4;
  const hx = wob * Math.sin(f / 5) + dv * 30;
  const hy = wob * Math.cos(f / 4) + dv * 46 - sw * 20;
  const tumble = sw * (f * 14 % 360);
  return (
    <g transform={`translate(${x + hx},${y + hy}) scale(${scale * facing},${scale}) rotate(${dv * 38 + tumble})`}>
      <FormGradient id={id} t={t} />
      {/* wing blur (the whine) */}
      {[-1, 1].map((s2, i) => (
        <ellipse key={i} cx={-6} cy={-16 + s2 * 2} rx={26} ry={7} fill="#cdd6e0" opacity={0.4}
          transform={`rotate(${s2 * (28 + 14 * Math.sin(f * 2.2 + i))} -6 -14)`} />
      ))}
      {/* thorax + striped abdomen */}
      <ellipse cx={0} cy={-6} rx={16} ry={12} fill={`url(#${id})`} stroke={INK} strokeWidth={4.5} />
      <g transform="rotate(24 10 0)">
        <ellipse cx={-22} cy={4} rx={20} ry={9} fill={t.core} stroke={INK} strokeWidth={4} />
        {[0, 1, 2].map((k) => <line key={k} x1={-32 + k * 8} y1={-2} x2={-30 + k * 8} y2={10} stroke={t.shade} strokeWidth={3} />)}
      </g>
      {/* dangly legs */}
      {[[-4, 0], [4, 0.8], [10, 1.6]].map(([lx, ph], i) => (
        <path key={i} d={`M${lx},4 q${2 + Math.sin(f / 6 + (ph as number)) * 2},10 ${8 + Math.sin(f / 6 + (ph as number)) * 3},16`}
          fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      ))}
      {/* head + big eye + THE PROBOSCIS */}
      <g transform="translate(16,-10)">
        <circle r={9} fill={t.base} stroke={INK} strokeWidth={4} />
        <circle cx={2} cy={-2} r={4.5} fill="#e8402f" stroke={INK} strokeWidth={2.5} />
        <circle cx={3.4} cy={-3.2} r={1.6} fill="#fff" />
        {/* comically long needle */}
        <line x1={8} y1={2} x2={40} y2={12} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <line x1={8} y1={2} x2={40} y2={12} stroke="#8b93a0" strokeWidth={2} strokeLinecap="round" />
      </g>
      {/* swat dizzy stars */}
      {sw > 0.3 && (
        <g opacity={(sw - 0.3) * 1.4}>
          {[0, 120, 240].map((rot, i) => (
            <path key={i} d="M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2 Z" fill="#ffd23e" stroke={INK} strokeWidth={1.5}
              transform={`rotate(${rot + f * 8}) translate(20,0)`} />
          ))}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- SLED DOG TEAM
// PROMOTED 2026-07-20d from Episode.tsx (built 07-18, gallop gait + motion blur;
// flagged "needs refactor" in the manifest since). Now parameterized: `dogs`
// sets the string length, `vx` drives the 180-degree-shutter smear while the
// team is moving. Gallop: faster cycle, two-segment folding legs, a real
// vertical bound (suspension) so the team reads as RUNNING, not a sliding
// sprite. A gang line links the dogs.
export const SledDogTeam: React.FC<{x: number; y: number; scale?: number; f: number; facing?: 1 | -1; vx?: number; dogs?: number}> = ({
  x, y, scale = 1, f, facing = 1, vx = 0, dogs = 3,
}) => {
  const id = uid(`sled${x}${y}`);
  const AMBER = '#c67c3e';
  const AMBER_D = '#8f5726';
  const HARNESS = '#5c4326';
  const n = Math.max(1, Math.min(6, Math.round(dogs)));
  const Dog: React.FC<{dx: number; phase: number}> = ({dx, phase}) => {
    const ph = f / 3.4 + phase;
    const stride = Math.sin(ph);
    const legF = 24 * stride;
    const legB = -24 * stride;
    const kneeF = 10 * Math.max(0, Math.cos(ph));
    const kneeB = 10 * Math.max(0, -Math.cos(ph));
    const bound = 8 * Math.max(0, Math.sin(ph * 2)) - 2;
    return (
      <g transform={`translate(${dx},${-bound})`}>
        <path d={`M-18,10 q${-8 + kneeB},14 ${-18 + legF},24`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d={`M-8,10 q${8 - kneeF},14 ${-8 + legB},24`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d={`M14,10 q${-8 + kneeB},14 ${14 + legB},24`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d={`M24,10 q${8 - kneeF},14 ${24 + legF},24`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M-30,-6 q34,-20 68,0 q6,16 -4,26 q-30,10 -60,0 q-10,-10 -4,-26 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M8,-10 q22,2 30,14 q4,10 -4,18 q-14,6 -28,2 Z" fill={AMBER_D} opacity={0.55} />
        <path d="M-30,-6 q34,-20 68,0" fill="none" stroke={LIGHT.rim} strokeWidth={2.5} opacity={0.5} strokeLinecap="round" style={{mixBlendMode: 'screen'}} />
        <path d={`M-30,-2 q-22,${-8 - 4 * Math.sin(f / 5 + phase)} -14,-24`} fill="none" stroke={AMBER} strokeWidth={8} strokeLinecap="round" />
        <g transform="translate(38,-14)">
          <path d="M-4,0 q18,-14 32,0 q4,10 -4,16 q-16,6 -28,-2 Z" fill={AMBER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M22,2 q10,0 14,6 q-2,4 -8,4 q-6,-2 -6,-10 Z" fill={AMBER_D} stroke={INK} strokeWidth={3.5} />
          <path d="M2,-6 L-4,-20 L6,-10 Z" fill={AMBER} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M14,-8 L14,-22 L22,-10 Z" fill={AMBER} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <circle cx={20} cy={4} r={2.6} fill={INK} />
        </g>
        <path d="M-6,-10 q26,-6 44,-4" stroke={HARNESS} strokeWidth={4} opacity={0.7} />
      </g>
    );
  };
  const spread = (n - 1) * 70;
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={tones(AMBER)} softness={0.85} />
      <ContactShadow cx={0} cy={38} rx={60 + spread / 2 + 50} ry={15} opacity={0.24} blur={9} />
      <MotionBlur vx={vx} gain={0.7} max={13}>
        {/* gang line linking the string */}
        {n > 1 && <path d={`M${-spread / 2 - 30},-4 L${spread / 2 + 40},-8`} stroke={HARNESS} strokeWidth={4} opacity={0.6} />}
        {Array.from({length: n}).map((_, i) => (
          <Dog key={i} dx={-spread / 2 + i * 70} phase={i * 1.4} />
        ))}
      </MotionBlur>
    </g>
  );
};

// ---------------------------------------------------------------- LYNX
// NET-NEW 2026-07-20d (asset-library session #2, gap list). The snow ghost:
// black EAR TUFTS, wide facial ruff, stilt legs on huge snowshoe paws, stub
// black-tipped tail. `stance` 'sit' (upright, radar ears) | 'stalk' (belly-low
// creep). Idles: ear-tuft swivel, ruff breath, tail-stub twitch, slow blink.
export const Lynx: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  stance?: 'sit' | 'stalk';
}> = ({x, y, scale = 1, f, facing = 1, stance = 'sit'}) => {
  const id = uid(`lynx${x}${y}`);
  const t = tones('#b8a488');            // tawny gray
  const sit = stance === 'sit';
  const earSwivel = 7 * Math.sin(f / 17);
  const tailTwitch = 9 * Math.sin(f / 8);
  const breath = 1 + 0.012 * Math.sin(f / 16);
  const creep = sit ? 0 : 2.2 * Math.sin(f / 20);   // slow stalking sway
  const blink = Math.sin(f / 47) > 0.96 ? 0.15 : 1;
  const paw = (px: number, py: number) => (
    <path d={`M${px - 15},${py} q0,-12 15,-12 q15,0 15,12 q0,7 -15,7 q-15,0 -15,-7 Z`} fill={t.core} stroke={INK} strokeWidth={4.5} />
  );
  const head = (hx: number, hy: number, rot: number) => (
    <g transform={`translate(${hx},${hy}) rotate(${rot})`}>
      {/* skull + the wide RUFF flares */}
      <path d="M-24,4 q-4,-26 18,-32 q26,-8 38,8 q8,12 2,24 q-10,14 -30,12 q-22,-2 -28,-12 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-22,10 q-14,4 -20,14 q12,7 26,0 Z" fill="#e8e0d0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M20,16 q10,8 6,16 q-14,2 -20,-8 Z" fill="#e8e0d0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {/* ruff streaks */}
      <path d="M-30,16 q-6,4 -9,9 M18,20 q4,5 3,9" fill="none" stroke={INK} strokeWidth={2.5} opacity={0.6} />
      {/* muzzle + nose */}
      <path d="M26,0 q14,2 18,10 q0,8 -10,9 q-12,1 -16,-7 q-2,-8 8,-12 Z" fill="#e8e0d0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M40,6 q5,2 3,6 l-6,-1 Z" fill="#8a5a5a" stroke={INK} strokeWidth={2.5} />
      {/* eye: gold, slow blink */}
      <g transform={`scale(1,${blink})`}>
        <ellipse cx={10} cy={-8} rx={5.5} ry={5} fill="#e8c04a" stroke={INK} strokeWidth={2.5} />
        <ellipse cx={11} cy={-7.5} rx={2} ry={3.4} fill={INK} />
      </g>
      {/* triangular ears with the BLACK TUFTS (diagnostic) */}
      {[[-8, -26, -10], [14, -28, 12]].map(([ex, ey, er], i) => (
        <g key={i} transform={`translate(${ex},${ey}) rotate(${(er as number) + earSwivel})`}>
          <path d="M0,0 L-9,-22 L12,-6 Z" fill={t.base} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d={`M-9,-22 q-3,-8 ${2 + 2 * Math.sin(f / 9 + i)},-16`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
  return (
    <g transform={`translate(${x + creep},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={sit ? 66 : 88} ry={13} opacity={0.28} blur={9} />
      {sit ? (
        <g>
          {/* SEATED TRIANGLE (pass-2 rebuild: pass 1 read as a standing blob):
              big round haunch planted at the rear, chest column rising to the
              head over the front legs */}
          <g transform={`scale(1,${breath})`}>
            <path d="M-64,-2 q-24,-40 -6,-72 q14,-24 44,-28 q10,-28 34,-32 q22,-2 30,16 q8,20 4,52 q-4,34 -12,64 Z"
              fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            {/* haunch read: inner thigh arc */}
            <path d="M-52,-8 q-16,-34 2,-58 q12,-18 32,-20" fill="none" stroke={t.shade} strokeWidth={3.5} opacity={0.7} />
            <RimLight d="M-70,-74 q14,-24 44,-28 q10,-28 34,-32" w={3} opacity={0.55} />
            {/* faint coat spots */}
            {[[-34, -44], [-16, -64], [-40, -24], [6, -76], [-6, -34]].map(([sx2, sy2], i) => (
              <circle key={i} cx={sx2} cy={sy2} r={3} fill={t.shade} opacity={0.5} />
            ))}
          </g>
          {/* hind paw peeking at the haunch base */}
          {paw(-38, 0)}
          {/* stub tail with black tip, twitching */}
          <g transform={`translate(-66,-24) rotate(${tailTwitch})`}>
            <path d="M0,0 q-16,2 -22,12 q8,8 20,4 Z" fill={t.base} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M-22,12 q-4,3 -2,7 q6,1 10,-4 Z" fill={INK} />
          </g>
          {/* stilt front legs down to snowshoe paws */}
          <rect x={14} y={-66} width={15} height={62} rx={6} fill={t.base} stroke={INK} strokeWidth={4.5} />
          <rect x={38} y={-64} width={15} height={60} rx={6} fill={t.core} stroke={INK} strokeWidth={4.5} />
          {paw(22, 0)}
          {paw(46, 0)}
          {head(34, -128, -4)}
        </g>
      ) : (
        <g>
          {/* belly-low creep: long body, folded stilts */}
          <g transform={`scale(1,${breath})`}>
            <path d="M-74,-34 q-8,-26 20,-34 q40,-12 88,-8 q28,4 34,22 q4,14 -4,24 q-56,12 -110,4 q-24,-4 -28,-8 Z"
              fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            <RimLight d="M-74,-34 q-8,-26 20,-34 q40,-12 88,-8" w={3} opacity={0.55} />
            {[[-40, -48], [-10, -56], [22, -52], [-28, -36], [8, -40]].map(([sx2, sy2], i) => (
              <circle key={i} cx={sx2} cy={sy2} r={3} fill={t.shade} opacity={0.5} />
            ))}
          </g>
          <g transform={`translate(-70,-52) rotate(${tailTwitch * 0.5})`}>
            <path d="M0,0 q-16,-2 -24,6 q6,9 20,7 Z" fill={t.base} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M-24,6 q-5,2 -4,7 q7,2 11,-3 Z" fill={INK} />
          </g>
          {/* folded Z-legs planted on the paws (pass 2: stroked bends, the
              pass-1 zero-offset quadratics vanished) */}
          {[-52, -24, 26, 54].map((lx, i) => (
            <g key={i}>
              <path d={`M${lx + (i < 2 ? 6 : -6)},-36 L${lx + (i < 2 ? -6 : 6)},-20 L${lx},-6`}
                fill="none" stroke={i % 2 ? t.core : t.base} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
              {paw(lx, 0)}
            </g>
          ))}
          {head(66, -66, 6)}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- MOUNTAIN GOAT
// NET-NEW 2026-07-20d (gap list). The cliff walker: shaggy WHITE coat with
// pantaloon fringe, chin BEARD, short black recurved horns (both sexes), black
// hooves on tiny ledges. Distinct from DallSheep: taller shoulder, square shag
// body, beard, black spike horns (not amber curls). `stance` 'stand' |
// 'climb' (fores up a 24-degree grade). Idles: beard sway, breath, ear flick.
export const MountainGoat: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  stance?: 'stand' | 'climb';
}> = ({x, y, scale = 1, f, facing = 1, stance = 'stand'}) => {
  const id = uid(`mgoat${x}${y}`);
  const t = tones('#f0ece0');            // chalk white
  const climb = stance === 'climb';
  const grade = climb ? -14 : 0;
  const breath = 1 + 0.012 * Math.sin(f / 15);
  const beardSway = 5 * Math.sin(f / 13);
  const earFlick = 4 * Math.sin(f / 21 + 2);
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale}) rotate(${grade})`}>
      <FormGradient id={id} t={t} />
      {!climb && <ContactShadow cx={0} cy={4} rx={92} ry={15} opacity={0.26} blur={10} />}
      {/* legs with shaggy pantaloons + black hooves */}
      {[-64, -34, 34, 62].map((lx, i) => (
        <g key={i}>
          <path d={`M${lx - 12},-92 q-4,18 -2,30 q8,6 24,0 q4,-14 0,-30 Z`} fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          <rect x={lx - 7} y={-64} width={15} height={56} rx={6} fill={i % 2 ? t.core : t.base} stroke={INK} strokeWidth={5} />
          <rect x={lx - 8} y={-12} width={17} height={12} rx={3} fill="#22201c" stroke={INK} strokeWidth={3.5} />
        </g>
      ))}
      {/* square shaggy body: scalloped belly fringe */}
      <g transform={`scale(1,${breath})`}>
        <path d="M-96,-88 q-8,-46 26,-58 q42,-16 88,-10 q38,6 48,34 q8,24 -2,44 q-30,10 -66,10 q-8,-8 -16,0 q-10,-8 -18,0 q-10,-8 -18,1 q-8,-8 -16,-1 q-8,-6 -16,-4 q-6,-8 -10,-16 Z"
          fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M58,-122 q10,28 0,44 q-20,7 -42,8 q34,-22 28,-54 Z" fill={t.shade} opacity={0.5} />
        <RimLight d="M-96,-88 q-8,-46 26,-58 q42,-16 88,-10" w={3.5} opacity={0.6} />
        {/* shag streaks */}
        {[[-70, -100], [-40, -116], [-8, -120], [22, -112], [-56, -76]].map(([wx, wy], i) => (
          <path key={i} d={`M${wx},${wy} q3,7 0,14`} fill="none" stroke={t.shade} strokeWidth={2.5} strokeLinecap="round" opacity={0.55} />
        ))}
      </g>
      {/* stub tail up */}
      <path d="M-94,-100 q-12,-6 -12,-18 q10,-2 16,8 Z" fill={t.core} stroke={INK} strokeWidth={4} />
      {/* neck + head: long face, black nose, BEARD, spike horns */}
      <g transform={`translate(74,-128) rotate(${climb ? -8 : 2})`}>
        <path d="M-26,6 q-4,-24 16,-32 q24,-8 38,4 q12,12 8,28 q-4,18 -28,18 q-26,0 -34,-18 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {/* long muzzle, black nose pad */}
        <path d="M28,-2 q16,4 20,16 q0,10 -12,11 q-14,1 -18,-9 q-2,-12 10,-18 Z" fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M44,14 q6,2 4,7 l-8,-2 Z" fill="#22201c" stroke={INK} strokeWidth={2.5} />
        <ellipse cx={8} cy={-8} rx={5.5} ry={5} fill="#c8a44a" stroke={INK} strokeWidth={2.5} />
        <circle cx={9} cy={-7} r={2.5} fill={INK} />
        {/* the BEARD, swaying */}
        <g transform={`translate(18,22) rotate(${beardSway})`}>
          <path d="M0,0 q-8,4 -8,18 q0,8 6,12 q8,-2 10,-12 q2,-12 -8,-18 Z" fill={t.core} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M-2,6 q-1,8 1,14 M4,6 q1,8 0,14" fill="none" stroke={t.shade} strokeWidth={2} opacity={0.6} />
        </g>
        {/* ear */}
        <g transform={`translate(-16,-18) rotate(${earFlick})`}>
          <path d="M0,0 q-16,-2 -22,-12 q10,-6 22,0 Z" fill={t.core} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
        {/* short BLACK recurved spike horns (both sexes) */}
        <path d="M-4,-26 q-4,-18 6,-30 q6,10 4,30 Z" fill="#2a2622" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M10,-28 q-2,-20 10,-32 q6,12 2,32 Z" fill="#3a342e" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      </g>
      {/* climb: a tiny cliff ledge under the hooves */}
      {climb && (
        <g>
          <path d="M-90,0 L96,0 L110,26 q-60,14 -140,10 q-50,-4 -84,-14 Z" fill="#6a7280" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-70,8 q30,8 70,6 M-20,18 q26,4 60,0" fill="none" stroke="#4c5460" strokeWidth={3} opacity={0.7} />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- BLACK BEAR
// NET-NEW 2026-07-20d (gap list). Deliberately DISTINCT from Grizzly: NO
// shoulder hump, straight roman face line, taller pointed ears, rangier build,
// glossy blue-black coat with a tan muzzle. `stance` 'all4' | 'stand';
// `sniff` 0..1 lifts the nose to test the air. Idles: nose wiggle, ear turn,
// weight shift.
export const BlackBear: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  stance?: 'all4' | 'stand'; sniff?: number;
}> = ({x, y, scale = 1, f, facing = 1, stance = 'all4', sniff = 0}) => {
  const id = uid(`bbear${x}${y}`);
  const t = tones('#33302f');            // glossy blue-black
  const sn = Math.max(0, Math.min(1, sniff));
  const all4 = stance === 'all4';
  const shift = 2 * Math.sin(f / 26);
  const noseWiggle = sn * 2.5 * Math.sin(f / 4);
  const earTurn = 5 * Math.sin(f / 19);
  const breath = 1 + 0.014 * Math.sin(f / 15);
  const head = (hx: number, hy: number, rot: number) => (
    <g transform={`translate(${hx},${hy}) rotate(${rot - sn * 22})`}>
      {/* TALL rounded ears (bigger than Grizzly's nubs), drawn FIRST and tucked
          into the skull so they attach (pass 1: separate circles read Mickey) */}
      {[[-12, -18, -8], [14, -20, 10]].map(([ex, ey, er], i) => (
        <g key={i} transform={`translate(${ex},${ey}) rotate(${(er as number) + earTurn})`}>
          <circle r={8.5} fill={t.base} stroke={INK} strokeWidth={4} />
          <circle r={3.8} cy={1} fill={t.shade} />
        </g>
      ))}
      {/* straight roman profile: flat forehead-to-nose line (the anti-Grizzly) */}
      <path d="M-26,6 q-4,-26 18,-32 q26,-8 44,2 q10,6 8,18 q-2,16 -26,18 q-30,2 -44,-6 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
      {/* tan muzzle straight off the brow */}
      <g transform={`translate(0,${noseWiggle * 0.4})`}>
        <path d="M30,-8 q18,2 24,12 q2,10 -10,12 q-16,2 -22,-8 q-2,-10 8,-16 Z" fill="#a8845c" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d={`M48,2 q7,2 5,8 l-9,-2 Z`} fill={INK} />
      </g>
      <ellipse cx={8} cy={-10} rx={4.5} ry={4} fill="#6a4a2e" stroke={INK} strokeWidth={2.5} />
      <circle cx={9} cy={-9} r={2.2} fill={INK} />
    </g>
  );
  return (
    <g transform={`translate(${x + (all4 ? shift : 0)},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={all4 ? 104 : 66} ry={16} opacity={0.3} blur={11} />
      {all4 ? (
        <g>
          {/* rangy legs */}
          {[-72, -40, 38, 68].map((lx, i) => (
            <g key={i}>
              <rect x={lx - 10} y={-84} width={20} height={80} rx={8} fill={i % 2 ? t.core : t.base} stroke={INK} strokeWidth={5.5} />
              <path d={`M${lx - 12},-6 q10,-6 24,0 l0,6 -24,0 Z`} fill={t.shade} stroke={INK} strokeWidth={4} />
            </g>
          ))}
          {/* level back, rump highest — NO hump */}
          <g transform={`scale(1,${breath})`}>
            <path d="M-96,-80 q-10,-44 26,-56 q44,-16 96,-10 q36,6 44,32 q6,22 -2,40 q-60,16 -132,6 q-26,-6 -32,-12 Z"
              fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            {/* glossy sheen band */}
            <path d="M-70,-124 q50,-14 96,-6" fill="none" stroke="#5c5654" strokeWidth={5} opacity={0.5} strokeLinecap="round" />
            <RimLight d="M-96,-80 q-10,-44 26,-56 q44,-16 96,-10" w={3.5} opacity={0.55} />
          </g>
          <path d="M-94,-88 q-12,0 -14,10 q8,6 16,0 Z" fill={t.core} stroke={INK} strokeWidth={4} />
          {head(84, -110, 4)}
        </g>
      ) : (
        <g>
          {/* standing: slim pear, forepaws hanging */}
          <g transform={`scale(1,${breath})`}>
            <path d="M-40,-4 q-22,-56 -12,-118 q8,-50 44,-58 q38,-8 54,28 q14,34 8,86 q-4,38 -14,62 Z"
              fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <RimLight d="M-52,-122 q8,-50 44,-58 q38,-8 54,28" w={3.5} opacity={0.55} />
            {/* small tan chest blaze (common on blacks); pass 1 also stacked a
                big shade overlay here that read as a hole in the belly */}
            <path d="M14,-140 q9,7 9,22 q-2,10 -11,12 q-5,-15 -5,-27 q2,-7 7,-7 Z" fill="#a8845c" opacity={0.85} stroke={INK} strokeWidth={3} />
          </g>
          {/* hanging forepaws: edge-lit so they read as limbs IN FRONT of the
              chest, not holes in it (pass-2 note: dark-on-dark showed voids) */}
          <g transform={`translate(42,-98) rotate(${10 + 3 * Math.sin(f / 12)})`}>
            <path d="M0,0 q16,10 14,34 q-2,10 -12,10 q-10,-2 -10,-14 q0,-20 8,-30 Z" fill="#454140" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d="M0,0 q16,10 14,34" fill="none" stroke="#6a6462" strokeWidth={3} opacity={0.9} strokeLinecap="round" />
          </g>
          <g transform={`translate(-30,-94) rotate(${-8 - 3 * Math.sin(f / 12)})`}>
            <path d="M0,0 q-12,12 -8,34 q2,10 12,8 q8,-2 8,-14 q-2,-18 -12,-28 Z" fill="#454140" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d="M0,0 q-12,12 -8,34" fill="none" stroke="#6a6462" strokeWidth={3} opacity={0.9} strokeLinecap="round" />
          </g>
          {/* planted hind feet */}
          <path d="M-34,0 q2,-10 16,-10 q12,0 12,10 Z" fill={t.shade} stroke={INK} strokeWidth={4.5} />
          <path d="M8,0 q2,-10 16,-10 q12,0 12,10 Z" fill={t.shade} stroke={INK} strokeWidth={4.5} />
          {head(18, -196, -6)}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- WALRUS
// NET-NEW 2026-07-20d (gap list). The hauled-out heavyweight: mountain of
// cinnamon blubber with skin folds, long white TUSKS, bristle mustache pad,
// tiny bloodshot eyes. `huff` 0..1 rears the chest up on the fore flippers
// with a visible breath puff. Idles: bulk breath, whisker shiver, rear-flipper
// flap.
export const Walrus: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; huff?: number;
}> = ({x, y, scale = 1, f, facing = 1, huff = 0}) => {
  const id = uid(`walrus${x}${y}`);
  const t = tones('#b87a5c');            // cinnamon hide
  const hf = Math.max(0, Math.min(1, huff));
  const breath = 1 + 0.02 * Math.sin(f / 13);
  const whisker = 1.5 * Math.sin(f / 6);
  const flap = 12 * Math.max(0, Math.sin(f / 22));
  const rear = hf * 16;                    // chest lift
  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <FormGradient id={id} t={t} />
      <ContactShadow cx={0} cy={4} rx={130} ry={18} opacity={0.3} blur={12} />
      {/* rear flipper fan, lazy flap */}
      <g transform={`translate(-118,-16) rotate(${flap})`}>
        <path d="M0,0 q-26,-14 -34,-34 q14,-8 28,2 q-2,-14 8,-22 q12,6 12,22 q14,-8 22,0 q-6,20 -36,32 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {/* body + head rear TOGETHER about the tail base (pass 2: the pass-1
          body path self-deformed with huff and the head floated free) */}
      <g transform={`rotate(${-hf * 9} -118 0)`}>
        <g transform={`scale(1,${breath})`}>
          {/* the blubber mound: high shoulder, tapered rear */}
          <path d="M-126,-2 q-12,-42 22,-64 q36,-24 84,-26 q46,-2 74,20 q20,16 22,38 q2,22 -10,34 q-70,14 -140,6 q-40,-6 -52,-8 Z"
            fill={`url(#${id})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {/* skin folds across the shoulder */}
          {[[-84, -30, 44], [-44, -52, 52], [2, -66, 48]].map(([fx2, fy2, fw], i) => (
            <path key={i} d={`M${fx2},${fy2} q${(fw as number) / 2},${10 + i * 2} ${fw},0`} fill="none" stroke={t.shade} strokeWidth={4} opacity={0.6} strokeLinecap="round" />
          ))}
          <RimLight d="M-104,-66 q36,-24 84,-26 q46,-2 74,20" w={3.5} opacity={0.5} />
        </g>
        {/* head: merged into the front of the mound */}
        <g transform={`translate(78,-56)`}>
          <path d="M-30,10 q-8,-30 16,-40 q26,-10 42,6 q12,12 8,28 q-6,20 -32,18 q-26,-2 -34,-12 Z" fill={`url(#${id})`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          {/* bloodshot little eye */}
          <ellipse cx={0} cy={-14} rx={4} ry={3.5} fill="#d8b09a" stroke={INK} strokeWidth={2.5} />
          <circle cx={1} cy={-13.5} r={1.8} fill={INK} />
          {/* the MUSTACHE pad: bristle dots, shivering */}
          <g transform={`translate(${whisker},0)`}>
            <path d="M14,-8 q18,2 22,14 q0,10 -12,12 q-18,2 -24,-10 q-2,-10 14,-16 Z" fill="#d8b09a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            {[[22, 0], [29, 4], [22, 8], [31, 10], [25, 13], [34, 5]].map(([bx, by], i) => (
              <circle key={i} cx={bx} cy={by} r={1.6} fill={INK} opacity={0.8} />
            ))}
          </g>
          {/* the TUSKS: long white sabers */}
          <path d="M14,16 q4,40 -4,72 q-7,-3 -8,-12 q-2,-32 3,-60 Z" fill="#f0ead8" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M28,16 q5,36 -1,64 q-7,-3 -8,-11 q-3,-27 0,-53 Z" fill="#e0d8c2" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
      </g>
      {/* fore flipper stays planted while the chest rears */}
      <path d="M30,-4 q2,-24 24,-28 q18,-2 22,14 q2,14 -14,18 q-20,4 -32,-4 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {/* huff: breath puff */}
      {hf > 0.4 && (
        <g opacity={(hf - 0.4) * 1.6}>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={140 + i * 16 + hf * 10} cy={-92 - rear * 2 - i * 12} r={7 + i * 4} fill="#eef2f4" opacity={0.7 - i * 0.18} />
          ))}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- BELUGA
// NET-NEW 2026-07-20d (gap list, bestiary complete). The white whale: bulbous
// MELON forehead, no dorsal fin (just a ridge), permanent upcurved smile.
// `mode` 'cruise' (waterline at y=0, gentle undulation + optional `blow` mist)
// | 'spy' (vertical spyhop, head high). Idles: melon wobble, fluke beat,
// smile-eye squint.
export const Beluga: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1;
  mode?: 'cruise' | 'spy'; blow?: number; swim?: number;
}> = ({x, y, scale = 1, f, facing = 1, mode = 'cruise', blow = 0, swim = 1}) => {
  const id = uid(`beluga${x}${y}`);
  const t = tones('#e8ecec');            // white whale
  const bl = Math.max(0, Math.min(1, blow));
  const cruise = mode === 'cruise';
  // 2026-07-21c UPGRADE (panel: the hero read as a frozen plain sprite lagging the props).
  // A visible carangiform swim + breath + a travelling back-glint + countershade + blink.
  const sw = Math.max(0, Math.min(1, swim));
  const undulate = (cruise ? 5.5 : 3) * sw * Math.sin(f / 13);
  const bodyArc = 5 * sw * Math.sin(f / 13 - 0.5);
  const flukeBeat = (16 * sw) * Math.sin(f / 13 - 1.4);
  const pedBend = 6 * sw * Math.sin(f / 13 - 1.9);
  const flipper = 30 + 10 * sw * Math.sin(f / 13 - 0.8);
  const melonWobble = 1 + 0.06 * Math.sin(f / 9);
  const breath = 1 + 0.03 * sw * Math.sin(f / 22);
  const bob = cruise ? 3 * sw * Math.sin(f / 18) : 0;
  const glintX = -70 + ((f * 2.2) % 200);
  const blink = (f % 150) < 6;
  const BODY_D = "M-118,-24 q-6,-30 30,-40 q48,-16 96,-10 q40,6 52,26 q8,16 0,30 q-52,20 -120,12 q-46,-6 -58,-18 Z";
  const body = (
    <g transform={`skewY(${bodyArc})`}>
      <path d={BODY_D} fill={`url(#${id})`} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
      <clipPath id={`${id}_cl`}><path d={BODY_D} /></clipPath>
      <g clipPath={`url(#${id}_cl)`}>
        <ellipse cx={-20} cy={26} rx={130} ry={26} fill={t.shade} opacity={0.4} />
        <ellipse cx={glintX} cy={-30} rx={26} ry={9} fill="#ffffff" opacity={0.28} style={{mixBlendMode: 'screen'}} />
        <ellipse cx={glintX - 60} cy={-24} rx={16} ry={6} fill="#ffffff" opacity={0.18} style={{mixBlendMode: 'screen'}} />
      </g>
      <path d="M-58,-62 q40,-10 84,-6" fill="none" stroke={t.shade} strokeWidth={3} opacity={0.6} strokeLinecap="round" />
      <RimLight d="M-118,-24 q-6,-30 30,-40 q48,-16 96,-10" w={4} opacity={0.7} />
      <path d={`M${glintX - 18},-44 q18,-6 36,0`} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.5} strokeLinecap="round" style={{mixBlendMode: 'screen'}} />
      <path d={`M6,-8 q10,16 2,${flipper} q-14,2 -18,-10 q-2,-12 16,-18 Z`} fill={t.core} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
      <g transform={`translate(-112,-30) rotate(${pedBend})`}>
        <g transform={`rotate(${flukeBeat})`}>
          <path d="M0,0 q-22,-2 -34,-16 q10,-10 26,-4 q-4,-12 6,-18 q10,6 10,20 q14,-4 22,4 q-8,12 -30,14 Z" fill={t.core} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        </g>
      </g>
      <g transform={`translate(30,-40)`}>
        <g transform={`scale(1,${melonWobble})`}>
          <path d="M-18,-14 q4,-18 24,-16 q16,2 18,16 Z" fill={t.base} stroke={INK} strokeWidth={4} strokeLinejoin="round" opacity={0.9} />
          <path d="M-6,-24 q10,-4 18,2" fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.5} strokeLinecap="round" style={{mixBlendMode: 'screen'}} />
        </g>
        <path d="M8,22 q16,6 30,-2" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        {blink
          ? <path d="M2,4 q4,2 8,0" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
          : <circle cx={6} cy={4} r={3.4} fill={INK} />}
        {!blink && <path d="M2,-1 q4,-3 8,-1" fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />}
      </g>
    </g>
  );
  return (
    <g transform={`translate(${x},${y + bob}) scale(${scale * facing},${scale * breath})`}>
      <FormGradient id={id} t={t} />
      {cruise ? (
        <g transform={`rotate(${undulate * 0.6})`}>
          {body}
          {bl > 0.05 && (
            <g opacity={bl}>
              {[0, 1, 2].map((i) => (
                <ellipse key={i} cx={44 + (i - 1) * 10} cy={-78 - i * 14 - bl * 8} rx={6 + i * 5} ry={4 + i * 3} fill="#eef5f8" opacity={0.75 - i * 0.2} />
              ))}
            </g>
          )}
        </g>
      ) : (
        <g>
          <ellipse cx={0} cy={2} rx={64} ry={12} fill="none" stroke="#cfe6f0" strokeWidth={5} opacity={0.8} />
          <ellipse cx={0} cy={2} rx={88 + 6 * Math.sin(f / 9)} ry={16} fill="none" stroke="#cfe6f0" strokeWidth={3} opacity={0.4} />
          <g transform="rotate(-82 0 0) translate(30,16)">{body}</g>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- GROUNDFISH (rockfish + pollock)
// NET-NEW 2026-10-02 ("Who Counted"). Two North Pacific groundfish on the fishcraft engine, one
// component, `kind` selects the anatomy:
//   rockfish  deep-bodied, big-eyed, a spiny dorsal with a notch before the soft rays, orange-red
//             back fading to a rose-pink belly, dusky saddles. Species-neutral on purpose: the
//             film's 144-year-old fish is "a rockfish" in the record, never a named species.
//   pollock   walleye pollock: slender, THREE separate dorsal fins and two anal fins (the gadid
//             tell), olive-brown back, mottled shoulder, silver flank, big walleye.
// `xray` 0..1 washes the head to a cool translucent blue and reveals the sagittal otolith sitting
// behind the eye (drawn with lib/otolith's outline, so the stone that pops out matches the one
// inside). Convention as the rest of the bestiary: belly near y=0, faces right, pass the frame.
export const Groundfish: React.FC<{
  x: number; y: number; scale?: number; f: number; facing?: 1 | -1; kind?: 'rockfish' | 'pollock';
  swim?: number; caustics?: boolean; xray?: number; stoneOut?: number;
}> = ({x, y, scale = 1, f, facing = 1, kind = 'rockfish', swim = 1, caustics = true, xray = 0, stoneOut = 0}) => {
  const R = kind === 'rockfish';
  const id = uid(`gf${kind}${x}${y}${swim}${caustics ? 'c' : ''}`);
  const LEN = R ? 230 : 250;
  const NOSE = 120;
  const sp = makeSpine(f, {len: LEN, nose: NOSE, T: R ? 0.7 : 0.55, swim, ampBL: R ? 0.06 : 0.08});
  const dTop = R
    ? (u: number) => Math.max(10, 8 + 46 * Math.sin(Math.PI * Math.min(1, u * 1.08)))
    : (u: number) => Math.max(8, 5 + 28 * Math.sin(Math.PI * Math.min(1, u * 1.05)));
  const dBot = R
    ? (u: number) => Math.max(9, 6 + 38 * Math.sin(Math.PI * Math.min(1, u * 1.05)))
    : (u: number) => Math.max(7, 4 + 24 * Math.sin(Math.PI * Math.min(1, u * 1.02)));
  const skin: FishSkin = R
    ? {back: '#8a2a1c', shoulder: '#c2452a', flank: '#e26a3e', preBelly: '#ef9a76', belly: '#f6c6b0',
       irid1: '#ffb36a', irid2: '#e26a3e', irid3: '#c25a8a', scaleEdge: '#4a1208', sheenGain: 0.3, scaleAmp: 0.5}
    : {back: '#4a4a2c', shoulder: '#7b7a52', flank: '#c9ccc2', preBelly: '#e6e8e2', belly: '#f6f7f3',
       irid1: '#c9b46a', irid2: '#8fb0a8', irid3: '#b09ac2', scaleEdge: '#1c1c10', sheenGain: 0.7, scaleAmp: 0.45};
  const finC = R ? '#d4552e' : '#8a8760';
  const finD = R ? '#7a2414' : '#4c4a30';
  const tailB = {X: sp.sx(1), Y: sp.sway(1)};
  const xr = Math.max(0, Math.min(1, xray));
  const eye = {x: NOSE - (R ? 30 : 24), y: R ? -12 : -6};
  // the sagittal otolith sits behind and below the eye
  const stone = {x: eye.x - 34, y: eye.y + 14};
  return (
    <g transform={`translate(${x},${y + sp.bobY}) scale(${scale * facing},${scale}) rotate(${sp.yaw + sp.roll * 0.4} ${NOSE - LEN * 0.35} 0)`}>
      {/* caudal */}
      <g transform={`translate(${tailB.X},${tailB.Y}) rotate(${sp.tailAngle})`}>
        <path d={R ? 'M2,0 q-20,-30 -46,-36 q6,18 4,36 q2,18 -4,36 q26,-6 46,-36 Z' : 'M2,0 q-22,-26 -48,-32 q8,14 6,32 q2,18 -6,32 q26,-6 48,-32 Z'}
          fill={finC} stroke={FINK} strokeWidth={5.5} strokeLinejoin="round" />
        {[-24, -10, 10, 24].map((ry, i) => <path key={i} d={`M0,${ry * 0.2} L-40,${ry}`} stroke={finD} strokeWidth={2} opacity={0.5} />)}
      </g>
      {/* pelvic + anal fins */}
      <FinMembrane x={sp.sx(0.32)} y={sp.sway(0.32) + dBot(0.32) - 4} rot={14 + sp.slope(0.32)} f={f}
        length={30} depth={R ? 30 : 18} color={finC} dark={finD} rays={R ? 5 : 3} phase={0.5} />
      {R ? (
        <FinMembrane x={sp.sx(0.66)} y={sp.sway(0.66) + dBot(0.66) - 3} rot={24 + sp.slope(0.66)} f={f}
          length={46} depth={30} color={finC} dark={finD} rays={6} phase={1.3} />
      ) : (
        <>
          <FinMembrane x={sp.sx(0.5)} y={sp.sway(0.5) + dBot(0.5) - 2} rot={10 + sp.slope(0.5)} f={f}
            length={58} depth={14} color={finC} dark={finD} rays={7} phase={1.1} sweep={0.3} />
          <FinMembrane x={sp.sx(0.76)} y={sp.sway(0.76) + dBot(0.76) - 2} rot={16 + sp.slope(0.76)} f={f}
            length={40} depth={12} color={finC} dark={finD} rays={5} phase={1.7} sweep={0.3} />
        </>
      )}
      <FishSurface uid={id} sp={sp} dTop={dTop} dBot={dBot} skin={skin} caustics={caustics} outlineW={6.5}>
        {R
          ? [0.3, 0.5, 0.7].map((u, i) => (
              <path key={i} d={`M${sp.sx(u) + 14},${sp.sway(u) - dTop(u) + 4} q-10,${dTop(u) * 0.6} -2,${dTop(u) * 0.9}`}
                fill="none" stroke="#5a1408" strokeWidth={14} opacity={0.28} strokeLinecap="round" />
            ))
          : Array.from({length: 18}, (_, i) => {
              const u = 0.2 + (i % 9) * 0.07;
              return <circle key={i} cx={sp.sx(u) + (i > 8 ? 4 : 0)} cy={sp.sway(u) - dTop(u) * (i > 8 ? 0.35 : 0.62)} r={3.2}
                fill="#2c2c18" opacity={0.32} />;
            })}
        <path d={smoothPath(Array.from({length: 13}, (_, i) => {
          const u = 0.12 + i / 14; return [sp.sx(u), sp.sway(u) - dTop(u) * (R ? 0.3 : 0.2)] as [number, number];
        }))} fill="none" stroke={skin.back} strokeWidth={1.6} opacity={0.4} />
      </FishSurface>
      {/* dorsal fins */}
      {R ? (
        <g>
          {/* spiny dorsal: 12 spines with membrane, notch, then soft rays */}
          <path d={(() => {
            const pts: string[] = [];
            for (let i = 0; i <= 12; i++) {
              const u = 0.22 + i * 0.03;
              const bx = sp.sx(u), by = sp.sway(u) - dTop(u) + 4;
              const sh = 30 + 10 * Math.sin((i / 12) * Math.PI);
              pts.push(`${bx},${by}`, `${bx - 3},${by - sh}`, `${bx - 8},${by - sh * 0.62}`);
            }
            return `M${pts.join(' L')} L${sp.sx(0.58)},${sp.sway(0.58) - dTop(0.58) + 4} Z`;
          })()} fill={finC} stroke={FINK} strokeWidth={4} strokeLinejoin="round" />
          <path d={`M${sp.sx(0.6)},${sp.sway(0.6) - dTop(0.6) + 4} q-6,-34 -40,-30 q-6,16 -6,${dTop(0.74) * 0.4}`}
            fill={finC} stroke={FINK} strokeWidth={4} strokeLinejoin="round" />
        </g>
      ) : (
        [[0.28, 32, 24], [0.48, 40, 22], [0.68, 34, 18]].map(([u, w, hgt], i) => (
          <path key={i} d={`M${sp.sx(u)},${sp.sway(u) - dTop(u) + 3} q${-w * 0.2},${-hgt} ${-w * 0.7},${-hgt * 0.9} q${-w * 0.2},${hgt * 0.4} ${-w * 0.3},${hgt * 0.9} Z`}
            fill={finC} stroke={FINK} strokeWidth={4} strokeLinejoin="round" />
        ))
      )}
      {/* head: x-ray wash, CLIPPED TO THE HEAD (2026-10-02): an unclipped ellipse ran past the head
          outline and read as a fishbowl helmet. The wash now fills only the head's own silhouette. */}
      {xr > 0.01 && (() => {
        const top: string[] = [], bot: string[] = [];
        for (let i = 0; i <= 12; i++) {
          const u = (i / 12) * 0.34;
          top.push(`${sp.sx(u)},${sp.sway(u) - dTop(u)}`);
          bot.push(`${sp.sx(u)},${sp.sway(u) + dBot(u)}`);
        }
        const headD = 'M' + top.join(' L') + ' L' + bot.reverse().join(' L') + ' Z';
        return (
          <g opacity={xr}>
            <defs><clipPath id={`${id}hx`}><path d={headD} /></clipPath></defs>
            <g clipPath={`url(#${id}hx)`}>
              <g transform={`translate(0,${sp.sway(0.08)})`}>
                <ellipse cx={NOSE - 46} cy={2} rx={70} ry={R ? 52 : 36} fill="#9fdcf0" opacity={0.55} style={{mixBlendMode: 'screen'} as any} />
                <path d={`M${NOSE - 98},${-30} q30,-14 70,-4`} fill="none" stroke="#E6FAFF" strokeWidth={3} opacity={0.6} />
                <path d={`M${NOSE - 90},${30} q30,10 62,-4`} fill="none" stroke="#E6FAFF" strokeWidth={3} opacity={0.6} />
              </g>
            </g>
          </g>
        );
      })()}
      <g transform={`translate(0,${sp.sway(0.08)})`}>
        <path d={`M${NOSE - 70},${-dTop(0.2) * 0.9} q40,-6 70,10 q10,8 8,18 q-4,10 -14,14 q-30,14 -64,8`}
          fill="none" stroke={FINK} strokeWidth={5.5} strokeLinecap="round" opacity={0.85} />
        <path d={`M${NOSE + 6},${R ? 8 : 4} q-20,8 -40,6`} fill="none" stroke={FINK} strokeWidth={4} strokeLinecap="round" />
        <path d={`M${NOSE - 66},${-dTop(0.24) + 10} q14,26 2,48`} fill="none" stroke={FINK} strokeWidth={3.5} opacity={0.55} />

        {xr > 0.01 && stoneOut < 0.99 && (
          <g transform={`translate(${stone.x},${stone.y}) scale(0.1)`} opacity={xr * (1 - stoneOut)}>
            <ellipse cx={0} cy={0} rx={260} ry={190} fill="#BFF4FF" opacity={0.5} />
            <path d="M-160,10 C-160,-80 -60,-98 30,-98 C120,-98 196,-50 196,10 C180,60 100,84 18,84 C-80,84 -160,70 -160,10 Z"
              fill="#E8F8FF" stroke={FINK} strokeWidth={24} />
          </g>
        )}
        <circle cx={eye.x} cy={eye.y} r={R ? 15 : 13} fill={R ? '#f2c25c' : '#d8d2a0'} stroke={FINK} strokeWidth={3.5} />
        <circle cx={eye.x + 1} cy={eye.y} r={R ? 9 : 8} fill={FINK} />
        <circle cx={eye.x - 3} cy={eye.y - 4} r={3} fill="#fff" opacity={0.9} />
        {R && <path d={`M${eye.x - 20},${eye.y - 18} l6,-8 l6,8 M${eye.x - 6},${eye.y - 20} l6,-9 l6,9`} fill="none" stroke={FINK} strokeWidth={3} />}
        {!R && <path d={`M${NOSE + 2},${10} q-8,6 -12,14`} fill="none" stroke={FINK} strokeWidth={2.5} />}
      </g>
      {/* pectoral fin BEHIND the gill cover, not under the eye */}
      <FinMembrane x={sp.sx(0.37)} y={sp.sway(0.37) + 10} rot={30 + sp.pecAngle} f={f}
        length={R ? 40 : 30} depth={R ? 34 : 22} color={finC} dark={finD} rays={R ? 6 : 4} phase={0.2} />
    </g>
  );
};

/**
 * TopPolarBear, NET-NEW 2026-12-30 ("Every Bear in a Box"). A polar bear seen from straight above, the
 * satellite's own view: a cream oval body with a warm shade side, a round head with two small ears and a
 * dark nose, four paw ovals and a short tail. Origin is the body centre, heading 0 = head up (north).
 * `headLift` 0..1 rolls the head up toward the camera (the head grows and the face shows two eyes),
 * `peek` -1..1 leans the head sideways, `breathe` scales the ribcage idle, `shrug` lifts the shoulders,
 * `shadow` lays the long low-sun shadow down-right.
 */
export const TopPolarBear: React.FC<{
  x: number; y: number; f: number; scale?: number; heading?: number; headLift?: number; peek?: number;
  breathe?: number; shrug?: number; shadow?: number; seed?: number;
  /** 2026-12-31: 0..1 folds the ears down and back (a shrug's ears), 0 = off */
  earDrop?: number;
}> = ({x, y, f, scale = 1, heading = 0, headLift = 0, peek = 0, breathe = 1, shrug = 0, shadow = 1, seed = 0, earDrop = 0}) => {
  const id = uid(`tpb${seed}${Math.round(x)}${Math.round(y)}`);
  const fur = tones('#F3EAD3');
  const br = 1 + 0.025 * breathe * Math.sin(f / 22 + seed);
  const hl = Math.max(0, Math.min(1, headLift));
  const hx = peek * 16, hy = -62 - 6 * hl;
  const hr = 25 * (1 + 0.28 * hl);
  return (
    <g transform={`translate(${x} ${y}) rotate(${heading}) scale(${scale})`}>
      <FormGradient id={id} t={fur} />
      {shadow > 0 && (
        <g transform="translate(26 22) skewX(-18)" opacity={0.32 * shadow}>
          <ellipse cx={0} cy={6} rx={36} ry={56} fill="#1E2A20" />
          <circle cx={hx * 0.8} cy={hy + 6} r={22} fill="#1E2A20" />
        </g>
      )}
      {/* paws */}
      {[[-30, -30], [30, -30], [-28, 34], [28, 34]].map(([px, py], i) => (
        <ellipse key={i} cx={px} cy={py + (i < 2 ? -shrug * 4 : 0)} rx={11} ry={15} fill={fur.shade} stroke={INK} strokeWidth={3} />
      ))}
      {/* tail */}
      <ellipse cx={0} cy={56} rx={7} ry={6} fill={fur.shade} stroke={INK} strokeWidth={2.5} />
      {/* body */}
      <g transform={`scale(${br} ${1 + (br - 1) * 0.5})`}>
        <ellipse cx={0} cy={4} rx={34 + shrug * 3} ry={52} fill={`url(#${id})`} stroke={INK} strokeWidth={4} />
        <path d="M14,-36 Q30,4 14,46" fill="none" stroke={fur.shade} strokeWidth={8} opacity={0.6} />
        <path d="M-18,-30 Q-26,2 -16,34" fill="none" stroke="#FFFCF2" strokeWidth={4} opacity={0.6} />
      </g>
      {/* head */}
      <g transform={`translate(${hx} ${hy})`}>
        {[-1, 1].map((s) => <circle key={s} cx={s * hr * (0.62 + 0.14 * earDrop)} cy={-hr * (0.55 - 0.45 * earDrop)} r={hr * 0.26 * (1 - 0.25 * earDrop)} fill={fur.shade} stroke={INK} strokeWidth={3} />)}
        <ellipse cx={0} cy={0} rx={hr * 0.88} ry={hr} fill={`url(#${id})`} stroke={INK} strokeWidth={4} />
        <ellipse cx={0} cy={-hr * 0.62 + hl * hr * 0.55} rx={hr * 0.32} ry={hr * 0.24} fill={fur.shade} opacity={0.8} />
        <circle cx={0} cy={-hr * 0.82 + hl * hr * 0.6} r={hr * 0.17} fill={INK} />
        {hl > 0.25 && [-1, 1].map((s) => (
          <ellipse key={s} cx={s * hr * 0.34} cy={-hr * 0.15 + hl * 4} rx={hr * 0.1} ry={hr * 0.1 * (0.4 + 0.6 * hl)} fill={INK} opacity={Math.min(1, (hl - 0.25) * 3)} />
        ))}
      </g>
    </g>
  );
};
