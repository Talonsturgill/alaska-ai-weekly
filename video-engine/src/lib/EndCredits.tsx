import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {INK} from './lighting';

/**
 * END CREDITS — the attribution the owner used to paste by hand, burned into the film.
 *
 * WHY THIS EXISTS (2026-08-09, owner's request).
 * ----------------------------------------------------------------------------------
 * Every Dispatch owes three things to somebody: the music is CC BY 4.0 and the licence
 * requires attribution wherever the work is distributed, the claims are only checkable if
 * the sources travel with them, and the channel wants people to be able to find it. All
 * three were being pasted into a LinkedIn first comment by hand, every single time, which
 * meant they existed on exactly one of the surfaces the video reaches. A file posted to
 * TikTok, embedded on the site, or sent to anyone carried none of it.
 *
 * A judge raised the missing music credit as a HARD BLOCKER on 2026-08-09 and was right.
 * The fix that day was a one-line strap. This is the general version: credits ride in the
 * picture, so they cannot be forgotten and cannot be separated from the film.
 *
 * IT IS DATA, NOT COPY. Everything on this card comes from `episode_props.json.credits`,
 * which `build_scenes.py` derives from `out/dispatch/music_credit.json` and
 * `out/dispatch/sources.json`. Nothing here is typed per run, so it cannot drift from the
 * record the way a hand-pasted comment can, and `scripts/credits_check.py` fails the run if
 * the rendered strings stop matching those files.
 *
 * The card is deliberately plain: high contrast, nothing moving that has to be READ. It is
 * the one moment in a Dispatch that is not trying to hold attention, it is trying to be
 * legible on a phone and screenshot-able.
 *
 * AMENDED 2026-08-13 (round 7). That paragraph used to say "static ... no motion", and it was
 * a design decision the film could not actually afford: content_sag_check fails
 * 123.50s..134.50s continuous at a 0.0 percent floor, which is eleven seconds of frozen JPEG
 * across the entire tail of the film, and the panel separately kept marking the end card as
 * dead. So there is now exactly one moving thing, a slow bloom on the ground plane, under
 * every glyph. The original intent is preserved as written: nothing a reader has to parse
 * moves, contrast is untouched, and any single frame still screenshots clean.
 */

export type CreditsData = {
  /** the verbatim licence string, straight from music_credit.json */
  music: string;
  /** short source labels, derived from sources.json (never hand-typed) */
  sources: string[];
  /** where to send people */
  site: string;
  /** Optional type ceilings carried IN THE DATA (2026-11-13 machine pass). build_scenes.py writes
   *  them for every new film, so a fresh episode gets phone-legible credits without remembering a
   *  prop; an episode whose data lacks them renders at the historical 22 / 32. */
  srcMax?: number;
  musicMax?: number;
};

const MONO = 'JetBrains Mono, ui-monospace, Menlo, monospace';
const BONE = '#E8E2D4';
const DIM = '#9C9080';

/** Mono advance is exact, so a string's width is arithmetic and never a guess. */
const monoW = (s: string, size: number, track = 0) =>
  s.length * size * 0.602 + track * Math.max(0, s.length - 1);

/** Largest size at which `s` fits `maxW`, so a long source line shrinks instead of clipping. */
const fitSize = (s: string, maxW: number, ideal: number, floor = 13, track = 0) =>
  Math.max(floor, Math.min(ideal,
    (maxW - track * Math.max(0, s.length - 1)) / (s.length * 0.602 + 0.001)));

/** Opacity of the text band laid over a live backdrop. credits_check.row_contrast fails a row whose
 *  background median reaches 30/255; 0.97 of #100D0B over pure white is 23, so no backdrop can lift it. */
export const BACKDROP_BAND = 0.97;

// srcMax / musicMax: optional ceilings for the source and licence lines. Defaults are the historical 22 / 32, so every
// episode that does not pass them renders exactly as before. Both stay fitted to MAXW, so a larger ceiling can never overflow.
// backdrop (machine pass 2026-12-06, queue static-credits-dead-tail): the 12-03 and 12-05 panels named
// the end card a static dead tail, identical stills one second apart for 10 to 12 s, a fifth of an
// under-a-minute film, because the one moving thing (the bloom) moves about six grey levels. An
// episode may now pass its LAST SHOT, still running, as `backdrop`. It plays under a dark scrim, and
// every credit row sits on a near-opaque band (BACKDROP_BAND), so the rows credits_check reads keep
// their near-black ground while the frame above and below them stays alive. Keep the shot's own
// clock running by offsetting it into the credits:
//   <EndCredits data={credits} durationInFrames={credits.frames}
//     backdrop={<Sequence from={-last.dur}><Shot n={..} from={last.from} dur={last.dur} .. /></Sequence>} />
// Omitted, the card renders exactly as before, so no shipped episode changes.
export const EndCredits: React.FC<{data: CreditsData; durationInFrames: number; paperDesk?: boolean; srcMax?: number; musicMax?: number;
  backdrop?: React.ReactNode; backdropDim?: number; bloom?: boolean; markFill?: string}> = ({
  data, durationInFrames, paperDesk = false, srcMax: srcMaxProp, musicMax: musicMaxProp,
  backdrop, backdropDim = 0.55, bloom = true, markFill = '#8C7A45',
}) => {
  // CREDITS TYPE TOO SMALL AT PHONE SIZE (2026-11-13, all three judges; also 10-31 and 11-12).
  // Sources were capped at 22px, about 5px tall in a 270px-wide feed thumbnail. A prop wins, then
  // the data's ceiling, then the historical default, so no shipped episode re-renders differently.
  const srcMax = srcMaxProp ?? data.srcMax ?? 22;
  const musicMax = musicMaxProp ?? data.musicMax ?? 32;
  const f = useCurrentFrame();
  // TWO FADES, because the mark is a SIGN-OFF and not a header (owner, 2026-08-09).
  // The body (site, sources, licence) clears first and the mark holds alone, then fades out
  // last, so the film ends on the logo the way a sign-off should. One fade for everything
  // would have the brand disappear in the middle of a wall of type.
  const bodyOut = durationInFrames - 46;
  const body = interpolate(f, [0, 9, bodyOut - 12, bodyOut],
    [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const mark = interpolate(f, [0, 9, durationInFrames - 16, durationInFrames],
    [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // once the body is gone the mark eases to optical centre and settles, so the last frames
  // are the logo alone rather than a logo sitting where a paragraph used to be
  const rise = interpolate(f, [bodyOut - 12, bodyOut + 16], [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const W = 1080;
  const SAFE = 72;              // 6.7 percent, comfortably outside every platform's chrome
  const MAXW = W - SAFE * 2;

  const siteLine = `VISIT US AT ${data.site.toUpperCase()}`;
  const siteSize = fitSize(siteLine, MAXW, 40, 13, 1.4);
  // A LICENCE CONDITION SET IN 19px IS NOT "UNMISSABLE" (2026-08-13, round 7). The comment
  // below this block says the credit is drawn last and unmissable, and then it fit a 74
  // character string to one line, which caps it at 19px in DIM -- the smallest, faintest type
  // in the whole film, on the one line CC BY 4.0 actually obliges us to make readable. Split
  // at the licence clause it doubles, because each half fits on its own line.
  const musicRaw = data.music.toUpperCase();
  const mSplit = musicRaw.lastIndexOf(', LICENSED');
  const musicLines = mSplit > 0
    ? [musicRaw.slice(0, mSplit), musicRaw.slice(mSplit + 2)]
    : [musicRaw];
  const musicSize = musicLines.reduce((acc, l) => Math.min(acc, fitSize(l, MAXW, musicMax, 13, 0.6)), musicMax);

  // sources are laid one per line, each shrunk to fit rather than truncated: a source you
  // cannot read is the same as a source you did not cite
  const srcSize = data.sources.reduce(
    (acc, s) => Math.min(acc, fitSize(s.toUpperCase(), MAXW, srcMax, 13, 0.8)), srcMax);

  // 620, not 470: at 470 the block sat in the upper half and left a third of a 1920 frame
  // empty under it, which is the single most repeated composition note this film has had.
  const top = 620;
  const srcTop = top + 250;
  const lineH = srcSize * 1.9;
  // the first source sits one line under the SOURCES label; 44 at the historical 22px, and it
  // grows with the type so a larger source line never crowds the label (credits_check mirrors it)
  const srcGap = 22 + srcSize;

  // the mark eases to TRUE frame centre, derived rather than offset, so moving the block
  // above never drags the sign-off off-centre with it
  const markY = top + rise * (940 - top);

  // the band a live backdrop never shows through: from above the sign-off plate (it starts at
  // `top`, 46 px above its centre) to below the last licence line, full width, because
  // credits_check measures each row from x 36 to 1044
  const musicLastY = srcTop + srcGap + 52 + data.sources.length * lineH + (musicLines.length - 1) * (musicSize * 1.5);
  const bandTop = Math.min(top - 46 - 34, top + 120 - siteSize * 1.15 - 36);
  const bandBottom = musicLastY + musicSize * 0.4 + 36;

  return (
    <AbsoluteFill>
      {backdrop ? <AbsoluteFill>{backdrop}</AbsoluteFill> : null}
      <svg width={W} height={1920} viewBox={`0 0 ${W} 1920`} style={{position: 'absolute', left: 0, top: 0}}>
        {/* the ground, so the credits never inherit whatever the last shot left on screen; over a
            live backdrop it is a scrim, and the rows get their own near-opaque band */}
        <rect x={0} y={0} width={W} height={1920} fill="#100D0B" opacity={backdrop ? backdropDim : 1} />
        {backdrop ? <rect x={0} y={bandTop} width={W} height={bandBottom - bandTop} fill="#100D0B"
                          opacity={BACKDROP_BAND * body} /> : null}

        {/* ELEVEN SECONDS OF ABSOLUTE STILLNESS (2026-08-13, round 7). content_sag_check fails
            123.50s..134.50s continuous at a 0.0 percent floor: once the block finishes easing
            in, this card is a frozen JPEG for the whole tail of the film, which is where a
            viewer decides whether to follow. The room the film just left is lit by a hunting
            generator, so the credits are lit by the same bus: one slow bloom crossing the
            ground, under everything, changing nothing that has to be read. */}
        {/* bloom={false} (Ep1227, panel r1): over a live backdrop that already moves, the bloom read as a grey ellipse */}
        {bloom && <ellipse cx={W / 2 + Math.sin(f / 74) * 300} cy={640 + Math.cos(f / 96) * 260}
                 rx={640} ry={430} fill="#3A2F22"
                 opacity={0.16 + 0.06 * Math.sin(f / 41)} />}

        {/* September 12 keeps its opened notebook on the desk through the credits.
            Only the loose paper corners and bookmark move; every attribution stays
            fixed and unobstructed. The notebook retires with the source body. */}
        {paperDesk && <g opacity={body}>
          <ellipse cx={540} cy={1757} rx={365} ry={23} fill="black" opacity={.45}/>
          <path d="M189 1418Q363 1395 540 1420Q719 1395 891 1418V1729Q718 1704 540 1731Q365 1704 189 1729Z" fill="#ED9575" stroke="#25213D" strokeWidth={7}/>
          <path d="M201 1410Q365 1390 540 1417Q715 1390 878 1410V1717Q715 1698 540 1720Q365 1698 201 1717Z" fill="#E8E2D4" stroke="#776CB6" strokeWidth={4}/>
          <path d="M540 1417V1720" stroke="#776CB6" strokeWidth={9}/>
          <path d={`M201 1410L${289+32*Math.sin(f/27)+9*Math.sin(f/61)} ${1404+24*Math.sin(f/27)+7*Math.sin(f/61)}Q${269+24*Math.sin(f/27)+7*Math.sin(f/61)} ${1461+12*Math.sin(f/43)} 201 1507Z`} fill="#B6A9D3" stroke="#776CB6" strokeWidth={5}/>
          <path d={`M878 1717L${790+32*Math.sin(f/34+1)+9*Math.sin(f/71)} ${1709+26*Math.sin(f/34+1)+8*Math.sin(f/71)}Q${816+22*Math.sin(f/34+1)+8*Math.sin(f/71)} ${1659+13*Math.sin(f/47)} 878 1622Z`} fill="#B6A9D3" stroke="#776CB6" strokeWidth={5}/>
          <path d={`M508 1470H550Q${568+17*Math.sin(f/31)+6*Math.sin(f/79)} 1552 ${545+23*Math.sin(f/39)} 1636L${522+23*Math.sin(f/39)} 1619L${500+23*Math.sin(f/39)} 1636Q${525+17*Math.sin(f/31)} 1549 508 1470Z`} fill="#ED9575" stroke="#776CB6" strokeWidth={4}/>
          <path d="M234 1555H428M234 1591H404M638 1498H832M638 1534H805" fill="none" stroke="#776CB6" strokeWidth={5} opacity={.35}/>
        </g>}

        {/* THE SIGN-OFF. Drawn last in the file so it is on top, and it outlives the body. */}
        <g transform={`translate(${W / 2},${markY})`} opacity={mark}>
          <rect x={-monoW('ALASKA.AI', 46, 2) / 2 - 28} y={-46} rx={5}
                width={monoW('ALASKA.AI', 46, 2) + 56} height={86}
                fill={markFill} stroke={INK} strokeWidth={5} />
          <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontSize={46}
                fontWeight={700} fill="#241F13" letterSpacing={2}>ALASKA.AI</text>
        </g>

        <g opacity={body}>
        <text x={W / 2} y={top + 120} textAnchor="middle" fontFamily={MONO} fontSize={siteSize}
              fontWeight={700} fill={BONE} letterSpacing={1.4}>{siteLine}</text>

        {/* sources, so the film's claims travel with the file that makes them */}
        <text x={W / 2} y={srcTop} textAnchor="middle" fontFamily={MONO} fontSize={srcSize * 0.86}
              fontWeight={700} fill={DIM} letterSpacing={2.4}>SOURCES</text>
        {data.sources.map((s, i) => (
          <text key={i} x={W / 2} y={srcTop + srcGap + i * lineH} textAnchor="middle"
                fontFamily={MONO} fontSize={srcSize} fontWeight={700} fill={BONE}
                letterSpacing={0.8}>{s.toUpperCase()}</text>
        ))}

        {/* the licence condition, last and unmissable */}
        {musicLines.map((l, i) => (
          <text key={i} x={W / 2} y={srcTop + srcGap + 52 + data.sources.length * lineH + i * (musicSize * 1.5)}
                textAnchor="middle" fontFamily={MONO} fontSize={musicSize} fontWeight={700}
                fill={BONE} letterSpacing={0.6}>{l}</text>
        ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
