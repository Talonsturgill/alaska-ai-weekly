import {Easing, interpolate} from 'remotion';

/**
 * PLATE SEQUENCES — plates that share one spot on screen, one after another, never on top of each other.
 *
 * WHY THIS EXISTS (machine pass 2026-12-07; queue plateseq-entrance-around, 12-06 and 12-07).
 * Episodes hand-write a run of plates at one y as
 *   {f > tA && <Plate y={1250} text="A" p={ease(f, tA, 6) * (1 - clamp01((f - tB) / 6))} />}
 *   {f > tB && <Plate y={1250} text="B" p={ease(f, tB, 6)} />}
 * and the arithmetic is redone per plate, per film. On 12-07 seat 1 flagged type on type at 33.08 s:
 * plate A's retire fade started AT tB, so for six frames A was fading out under B fading in, at the same
 * y. The fix that day was to retire six frames early, by hand, plate by plate. On 12-06 label_footprint
 * and held_beat_check each cost three source-only rounds on the same class (plates stacked in time,
 * entrances easing FROM the beat so the 8-frame strip window centred on the beat saw half a move).
 *
 * `plateSeq(f, starts, i)` is plate i's opacity in a sequence that lands each plate on its start and
 * RETIRES IT COMPLETELY a gap before the next one begins to land, compressing both fades when a hold is
 * short, so no frame ever carries two plates of one sequence. plate_overlap_check reads two plates whose
 * `p` is `plateSeq(f, SAME, i)` and `plateSeq(f, SAME, j)` as sequenced, so no plate-overlap-ok comment
 * is needed. `around: true` centres each entrance on its beat (`entranceAround`).
 *
 *   const T = [b(15), b(16), b(17)], O = {end: b(18)};   // the SAME starts and opts on every plate
 *   <Plate y={1250} text="PUBLIC DASHBOARD · PROMISED" p={plateSeq(f, T, 0, O)} />
 *   <Plate y={1250} text="THE MEMO · DECEMBER 1ST" p={plateSeq(f, T, 1, O)} />
 *   <Plate y={1250} text="WHERE · HOW MANY" p={plateSeq(f, T, 2, O)} />
 *
 * Pure functions of the frame, deterministic under parallel render. Look-dev: PlateSeqLook.
 */

const EZ = Easing.inOut(Easing.cubic);

/** An entrance CENTRED on the beat, half before and half after, so a strip window centred on the beat
 *  (build_evidence, held_beat_check) sees the whole move instead of its first half. */
export const entranceAround = (f: number, beat: number, d = 6): number =>
  interpolate(f, [beat - d / 2, beat + d / 2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EZ});

export type PlateSeqOpts = {
  /** frames to land (default 6) */
  inDur?: number;
  /** frames to retire (default 5) */
  outDur?: number;
  /** empty frames between one plate gone and the next beginning to land (default 1) */
  gap?: number;
  /** centre each entrance on its start (entranceAround) instead of starting it there */
  around?: boolean;
  /** the frame the LAST plate must be gone by; omitted, it holds */
  end?: number;
};

export type PlateSeqWindow = {inStart: number; inEnd: number; outStart: number; outEnd: number};

/** Each plate's [land, full, retire, gone] frames. Throws on starts out of order, which is a board error. */
export function plateSeqWindows(starts: number[], o: PlateSeqOpts = {}): PlateSeqWindow[] {
  const inDur = o.inDur ?? 6, outDur = o.outDur ?? 5, gap = o.gap ?? 1;
  const land = (t: number) => (o.around ? t - inDur / 2 : t);
  for (let i = 1; i < starts.length; i++) {
    if (!(starts[i] > starts[i - 1])) throw new Error(`plateSeq: starts must ascend, got ${starts[i - 1]} then ${starts[i]}`);
  }
  return starts.map((t, i) => {
    const a = land(t);
    const gone = i + 1 < starts.length ? land(starts[i + 1]) - gap : (o.end ?? Infinity);
    if (!Number.isFinite(gone)) return {inStart: a, inEnd: a + inDur, outStart: Infinity, outEnd: Infinity};
    // a short hold compresses both fades in proportion, keeping two frames at full where it can
    const room = gone - a;
    const k = room >= inDur + outDur + 2 ? 1 : Math.max(0, room - 2) / (inDur + outDur);
    const ind = Math.max(1, inDur * k), outd = Math.max(1, outDur * k);
    return {inStart: a, inEnd: a + ind, outStart: Math.max(a + ind, gone - outd), outEnd: Math.max(a + ind, gone)};
  });
}

const ramp = (f: number, a: number, b: number) => (f <= a ? 0 : f >= b ? 1 : EZ((f - a) / (b - a)));

/** Plate i's opacity (0..1) in the sequence `starts`. */
export function plateSeq(f: number, starts: number[], i: number, o: PlateSeqOpts = {}): number {
  const w = plateSeqWindows(starts, o)[i];
  if (!w) return 0;
  const vin = ramp(f, w.inStart, w.inEnd);
  if (!Number.isFinite(w.outEnd)) return vin;
  if (f >= w.outEnd) return 0;
  return vin * (1 - ramp(f, w.outStart, w.outEnd));
}
