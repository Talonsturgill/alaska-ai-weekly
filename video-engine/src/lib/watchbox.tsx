import React from 'react';

// WATCHBOX, NET-NEW 2026-12-26 (hero foil of "Still in the Box"). A sealed matte charcoal product box with a pewter foil
// band, a strip of tape over the lid seam, two dot eyes and two stub arms. It stands for a PRODUCT that has been described
// but not chosen: it is always sealed (no `open` param by design, only `lidStrain` 0..8 px of the lid pushing at the tape).
// Origin is the contact point (bottom centre). Moods eager/curious/sheepish/deflated/quiet/proud. `tiptoe` lifts it off its
// shadow, `deflate` sags the sides and tape, `salute` raises the right stub arm to the lid, `peek` 0..1 hides the box behind a
// panel edge below `peekY` (the caller clips), `look` -1..1 moves the pupils, `bump` a sideways squash, `eyes` 0..1 a cued blink.
export const WB = {w: 220, h: 250, lid: 46, charcoal: '#2B3033', charcoalL: '#3D4448', charcoalD: '#1C2023', pewter: '#A7ADB0',
  pewterL: '#D3D7D8', tape: '#C9B98F', tapeD: '#9F9068', ink: '#14201E', eye: '#F4F1E6'};

export type WatchBoxMood = 'eager' | 'curious' | 'sheepish' | 'deflated' | 'quiet' | 'proud';

export const WatchBox: React.FC<{
  x: number; y: number; f: number; scale?: number; mood?: WatchBoxMood; look?: number; lidStrain?: number; tiptoe?: number;
  deflate?: number; salute?: number; bump?: number; sq?: number; shadow?: boolean; ph?: number; id?: string; eyes?: number;
}> = ({x, y, f, scale = 1, mood = 'eager', look = 0, lidStrain = 0, tiptoe = 0, deflate = 0, salute = 0, bump = 0, sq = 0,
  shadow = true, ph = 0, id = 'wb', eyes = 1}) => {
  const {w, h, lid} = WB;
  const breath = 1 + 0.014 * Math.sin(f / 19 + ph);
  const sway = 1.2 * Math.sin(f / 37 + ph) + bump * 6;
  const lift = tiptoe * 26 + (mood === 'eager' ? 3 * Math.abs(Math.sin(f / 9 + ph)) : 0);
  const sy = breath * (1 - 0.08 * deflate) * (1 - sq * 0.12);
  const sx = (1 + 0.05 * deflate) * (1 + sq * 0.1) * (1 + Math.abs(bump) * 0.04);
  const blink = Math.sin(f / 47 + ph * 3) > 0.976 ? 0.15 : Math.max(0.15, Math.min(1, eyes));
  const eyeH = 26 * blink * (mood === 'sheepish' ? 0.7 : mood === 'deflated' ? 0.55 : mood === 'quiet' ? 0.85 : 1);
  const lidUp = Math.max(0, Math.min(8, lidStrain)) * (0.7 + 0.3 * Math.sin(f / 3.1));
  const gid = `${id}${Math.round(x)}`;
  const px = look * 8, py = mood === 'deflated' ? 6 : mood === 'sheepish' ? 4 : mood === 'curious' ? -3 : 0;
  const brow = mood === 'deflated' ? 8 : mood === 'sheepish' ? 5 : mood === 'curious' ? -6 : mood === 'proud' ? -3 : 0;
  const armR = -30 - salute * 118, armL = 24 + (mood === 'eager' ? 14 * Math.sin(f / 7 + ph) : 0) + deflate * 18;
  const sag = deflate * 12;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {shadow && <ellipse cx={0} cy={4} rx={w * 0.56 * (1 - tiptoe * 0.25)} ry={14 * (1 - tiptoe * 0.3)} fill="#000" opacity={0.3 - tiptoe * 0.12} />}
      <g transform={`translate(0 ${-lift}) rotate(${sway}) scale(${sx} ${sy})`}>
        <defs>
          <linearGradient id={`${gid}b`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={WB.charcoalD} /><stop offset="0.3" stopColor={WB.charcoal} /><stop offset="0.8" stopColor={WB.charcoalL} /><stop offset="1" stopColor={WB.charcoal} />
          </linearGradient>
          <linearGradient id={`${gid}p`} x1="0" x2="1"><stop offset="0" stopColor={WB.pewter} /><stop offset="0.55" stopColor={WB.pewterL} /><stop offset="1" stopColor={WB.pewter} /></linearGradient>
        </defs>
        {/* stub arms behind the body */}
        <g transform={`translate(${-w / 2 + 6} ${-h * 0.45}) rotate(${armL})`}>
          <path d="M0,0 Q-30,20 -34,58" stroke={WB.ink} strokeWidth={22} strokeLinecap="round" fill="none" />
          <path d="M0,0 Q-30,20 -34,58" stroke={WB.charcoalL} strokeWidth={14} strokeLinecap="round" fill="none" />
        </g>
        {salute <= 0.01 && <g transform={`translate(${w / 2 - 6} ${-h * 0.45}) rotate(${armR})`}>
          <path d="M0,0 Q30,20 34,58" stroke={WB.ink} strokeWidth={22} strokeLinecap="round" fill="none" />
          <path d="M0,0 Q30,20 34,58" stroke={WB.charcoalL} strokeWidth={14} strokeLinecap="round" fill="none" />
        </g>}
        {/* body */}
        <path d={`M${-w / 2},0 L${-w / 2 - sag},${-h + lid} L${w / 2 + sag},${-h + lid} L${w / 2},0 Z`} fill={`url(#${gid}b)`} stroke={WB.ink} strokeWidth={5} strokeLinejoin="round" />
        <rect x={-w / 2 + 10} y={-h + lid + 10} width={16} height={h - lid - 24} rx={6} fill="#fff" opacity={0.06} />
        <path d={`M${-w / 2 + 4},-10 L${w / 2 - 4},-10`} stroke="#000" strokeWidth={8} opacity={0.18} />
        {/* pewter foil band with an embossed watch glyph (no words, no brand) */}
        <rect x={-w / 2 - sag * 0.5} y={-h * 0.36} width={w + sag} height={34} fill={`url(#${gid}p)`} stroke={WB.ink} strokeWidth={3} />
        <g transform={`translate(${w * 0.3} ${-h * 0.36 + 17})`}>
          <rect x={-7} y={-15} width={14} height={30} rx={4} fill="none" stroke={WB.charcoal} strokeWidth={2.5} opacity={0.7} />
          <circle r={9} fill={WB.pewterL} stroke={WB.charcoal} strokeWidth={2.5} opacity={0.9} />
        </g>
        {/* lid, straining at the tape */}
        <g transform={`translate(0 ${-lidUp})`}>
          <rect x={-w / 2 - 8} y={-h} width={w + 16} height={lid} rx={6} fill={WB.charcoalL} stroke={WB.ink} strokeWidth={5} />
          <rect x={-w / 2 - 2} y={-h + 6} width={w + 4} height={8} rx={3} fill="#fff" opacity={0.08} />
        </g>
        {/* tape over the seam, stretched by the lid */}
        <path d={`M-18,${-h - 6 - lidUp} L18,${-h - 6 - lidUp} L18 ${-h + lid + 24 + sag} L-18 ${-h + lid + 24 + sag} Z`} fill={WB.tape} stroke={WB.tapeD} strokeWidth={2.5} opacity={0.95} />
        <path d={`M-18,${-h + lid + 24 + sag} l6,5 l6,-5 l6,5 l6,-5 l6,5 l6,-5`} fill="none" stroke={WB.tapeD} strokeWidth={2} />
        {/* face */}
        <g transform={`translate(${-w * 0.02} ${-h * 0.62})`}>
          {[-38, 38].map((ex, i) => (
            <g key={i}>
              <ellipse cx={ex} cy={0} rx={17} ry={Math.max(3, eyeH * 0.62)} fill={WB.eye} stroke={WB.ink} strokeWidth={3} />
              {blink > 0.5 && <circle cx={ex + px} cy={py + 2} r={7.5} fill={WB.ink} />}
              {blink > 0.5 && <circle cx={ex + px + 3} cy={py - 2} r={2.4} fill="#fff" />}
              <path d={`M${ex - 16},${-24 + (i === 0 ? brow : -brow * 0.2)} L${ex + 16},${-24 + (i === 0 ? -brow * 0.2 : brow)}`} stroke={WB.ink} strokeWidth={4} strokeLinecap="round" opacity={mood === 'eager' ? 0 : 1} />
            </g>
          ))}
          <path d={mood === 'deflated' ? 'M-14,36 Q0,28 14,36' : mood === 'proud' || mood === 'eager' ? 'M-16,30 Q0,44 16,30' : mood === 'sheepish' ? 'M-12,34 Q2,30 12,36' : 'M-10,34 L10,34'}
            stroke={WB.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
        {/* the salute: the right stub arm comes round IN FRONT of the body and up to the lid edge */}
        {salute > 0.01 && <g transform={`translate(${w / 2 - 10} ${-h * 0.45}) rotate(${armR}) scale(${1 + 0.85 * salute})`}>
          <path d="M0,0 Q30,20 34,58" stroke={WB.ink} strokeWidth={22 / (1 + 0.85 * salute)} strokeLinecap="round" fill="none" />
          <path d="M0,0 Q30,20 34,58" stroke={WB.charcoalL} strokeWidth={14 / (1 + 0.85 * salute)} strokeLinecap="round" fill="none" />
        </g>}
      </g>
    </g>
  );
};
