// =============================================================================
// objectAct: A CHARACTERIZED OBJECT ACTS ON ITS BEAT (engine advance, machine pass 2026-12-08)
//
// WHY THIS EXISTS. Motion was the lowest axis on 33 of 42 judge cards from 11-25 to 12-08, and the
// hero is where it shows most. On 12-08 ("Two Piers") judge 2 measured the SafeMark strip at 5.5
// percent and called the hero "a rigid tilting sprite", and judge 3 asked for a reaction to the 4
// to 3. The faced objects on the shelf (SafeMark, Petrel, SeismicStation, the props with a face) all
// carry an idle (bob, rock, a timed blink) and a cue pulse that lifts and dips, but none of them
// ACTS: nothing anticipates, nothing turns to look at what just happened, nothing leans in and
// settles, the eyes never widen. figureIdle (11-09) gave held PEOPLE a performance on the beat;
// this is the same idea for an object hero, as a pure function any faced asset can read.
//
// One cue is one acting beat, timed so the board's evidence strip (8 frames centred on the beat)
// sees it travel in ONE direction, which is what held_beat_check and the held_plan BOOKEND remedy
// ask for (frame 1 against frame 8):
//   cue-14 .. cue-5   ANTICIPATION  sinks, squashes and leans a little AWAY from the cue
//   cue-5  .. cue+5   COMMIT        monotonic: rises, stretches, leans INTO the cue, the eyes turn
//                                   to it and widen, the brows lift
//   cue+5  .. cue+34  SETTLE        one overshoot and a slow arrival at a held lean of 4 degrees
//                                   toward the cue, the eyes stay on it, a double blink at +16
//   cue+40 .. cue+70  RELEASE       back to rest, the eyes drift home
// Between cues: a seeded blink every 2.3 to 3.6 s and slow eye saccades, so a held hero never
// freezes. Deterministic, no Math.random; gain 0 returns rest exactly (a held-breath beat).
// =============================================================================

export interface ObjectActOptions {
  /** -1..1 per cue: which side the cue is on (where the object looks and leans); default +1 */
  toward?: number[];
  seed?: number;
  /** 0 returns rest, 1 the full performance */
  gain?: number;
}

export interface ObjectAct {
  /** degrees to add to the object's tilt, positive leans toward +x */
  lean: number;
  /** px (at scale 1) to add to the object's y, negative is up */
  lift: number;
  /** scale about the object's base line */
  sx: number;
  sy: number;
  /** 0..1, how far the eyes have turned to lookDir */
  lookMix: number;
  /** -1..1, the side the eyes turn to */
  lookDir: number;
  /** -0.3..0.3 small idle eye saccade to add after the mix */
  saccade: number;
  /** 0..1 eyes widen (a lid or cover multiplies by 1 - wide) */
  wide: number;
  /** degrees of brow lift (negative raises a brow drawn as a tilted bar) */
  brow: number;
  blink: boolean;
  /** 0..1 how far into the current acting beat (0 between beats) */
  perform: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (u: number) => {
  const t = clamp01(u);
  return t * t * (3 - 2 * t);
};

function h01(a: number, b: number): number {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** one overshoot and a slow arrival, 0 -> 1 over u in 0..1, peak about 1.16 */
function overshoot(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 1 - Math.exp(-4.6 * u) * Math.cos(6.2 * u);
}

export const ACT_LEAD = 14;
export const ACT_COMMIT = 5;
export const ACT_TAIL = 70;

export const REST: ObjectAct = {
  lean: 0, lift: 0, sx: 1, sy: 1, lookMix: 0, lookDir: 0, saccade: 0, wide: 0, brow: 0, blink: false, perform: 0,
};

export function objectAct(f: number, cues: number[] = [], opts: ObjectActOptions = {}): ObjectAct {
  const gain = opts.gain ?? 1;
  const seed = opts.seed ?? 0;
  if (gain <= 0) return {...REST};
  // the cue whose window holds f, preferring the latest one that has started
  let ci = -1;
  for (let i = 0; i < cues.length; i++) {
    const t = f - cues[i];
    if (t >= -ACT_LEAD && t < ACT_TAIL) ci = i;
  }
  // idle between beats: blink on a seeded 70..108 frame schedule, a slow saccade
  const period = 70 + Math.floor(h01(seed, 3) * 38);
  const ph = (f + Math.floor(h01(seed, 7) * period)) % period;
  let blink = ph < 3;
  const sacStep = Math.floor((f + seed * 13) / 46);
  const saccade = 0.25 * (h01(seed, sacStep) * 2 - 1);
  if (ci < 0) return {...REST, saccade: saccade * gain, blink};

  const t = f - cues[ci];
  const dir = Math.sign(opts.toward?.[ci] ?? 1) || 1;
  let lean = 0, lift = 0, sx = 1, sy = 1, lookMix = 0, wide = 0, brow = 0;
  if (t < -ACT_COMMIT) {
    // ANTICIPATION: sink, squash, lean a little away
    const k = smooth((t + ACT_LEAD) / (ACT_LEAD - ACT_COMMIT));
    lean = -3 * dir * k;
    lift = 7 * k;
    sx = 1 + 0.035 * k;
    sy = 1 - 0.05 * k;
    lookMix = 0.25 * k;
  } else if (t < ACT_COMMIT) {
    // COMMIT: one direction across the whole strip window
    const k = (t + ACT_COMMIT) / (2 * ACT_COMMIT);
    const e = smooth(k);
    lean = (-3 + 15 * e) * dir;
    lift = 7 - 25 * e;
    sx = 1.035 - 0.075 * e;
    sy = 0.95 + 0.11 * e;
    lookMix = 0.25 + 0.75 * e;
    wide = e;
    brow = -8 * e;
  } else if (t < 40) {
    // SETTLE: one overshoot on the way to a held lean toward the cue
    const u = (t - ACT_COMMIT) / 35;
    const o = overshoot(u);
    lean = dir * (12 + (4 - 12) * o);
    lift = -18 + 18 * o;
    sx = 0.96 + 0.04 * o;
    sy = 1.06 - 0.06 * o;
    lookMix = 1;
    wide = 1 - 0.7 * smooth(u);
    brow = -8 + 6 * smooth(u);
    if ((t >= 16 && t < 19) || (t >= 23 && t < 25)) blink = true;
  } else {
    // RELEASE: back to rest, the eyes drift home last
    const u = smooth((t - 40) / (ACT_TAIL - 40));
    lean = dir * 4 * (1 - u);
    lookMix = 1 - u;
    wide = 0.3 * (1 - u);
    brow = -2 * (1 - u);
  }
  const perform = t < 40 ? clamp01((t + ACT_LEAD) / (40 + ACT_LEAD)) : 0;
  return {
    lean: lean * gain,
    lift: lift * gain,
    sx: 1 + (sx - 1) * gain,
    sy: 1 + (sy - 1) * gain,
    lookMix: clamp01(lookMix * gain),
    lookDir: dir,
    saccade: saccade * gain * (1 - lookMix),
    wide: clamp01(wide * gain),
    brow: brow * gain,
    blink,
    perform,
  };
}
