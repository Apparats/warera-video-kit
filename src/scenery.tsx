import React from "react";
import { AbsoluteFill } from "remotion";
import { H, W } from "./theme";

const abs: React.CSSProperties = { position: "absolute", inset: 0 };

// ---------- sky ----------
export const Sky: React.FC<{
  stops: string[];
  sun?: { x: number; y: number; r: number; color: string };
  stars?: boolean;
  f?: number;
}> = ({ stops, sun, stars, f = 0 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${stops.join(",")})` }}>
    <svg width={W} height={H} style={abs}>
      {stars &&
        Array.from({ length: 70 }, (_, i) => (
          <circle key={i} cx={(i * 197) % W} cy={(i * 331) % 1000} r={1 + (i % 3)} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(f * 0.05 + i))} />
        ))}
      {sun && (
        <>
          <circle cx={sun.x} cy={sun.y} r={sun.r * 2.6} fill={sun.color} opacity={0.12} />
          <circle cx={sun.x} cy={sun.y} r={sun.r * 1.6} fill={sun.color} opacity={0.2} />
          <circle cx={sun.x} cy={sun.y} r={sun.r} fill={sun.color} />
        </>
      )}
    </svg>
  </AbsoluteFill>
);

// ---------- snowy mountain range ----------
const PEAKS: [number, number][] = [
  [-60, 420],
  [150, 560],
  [330, 470],
  [520, 650],
  [720, 500],
  [900, 590],
  [1120, 450],
];
export const Andes: React.FC<{ base: number; color: string; snow?: string; h?: number; shift?: number }> = ({
  base,
  color,
  snow = "#F4F7FB",
  h = 1,
  shift = 0,
}) => (
  <svg width={W} height={H} style={abs}>
    {PEAKS.map(([x, ph], i) => {
      const hh = ph * h;
      const w = hh * 0.9;
      const X = x + shift;
      const top = base - hh;
      return (
        <g key={i}>
          <path d={`M${X - w} ${base} L${X} ${top} L${X + w} ${base} Z`} fill={color} />
          <path d={`M${X} ${top} L${X + w} ${base} L${X + w * 0.15} ${base} Z`} fill="#00000026" />
          <path
            d={`M${X - w * 0.3} ${top + hh * 0.3} L${X} ${top} L${X + w * 0.3} ${top + hh * 0.3} L${X + w * 0.14} ${top + hh * 0.24} L${X + 2} ${top + hh * 0.33} L${X - w * 0.13} ${top + hh * 0.23} Z`}
            fill={snow}
          />
        </g>
      );
    })}
  </svg>
);

// ---------- city skyline ----------
const hash = (i: number, k: number) => ((i * 9301 + k * 49297) % 233280) / 233280;

export const Skyline: React.FC<{
  base: number;
  color: string;
  windows: string;
  seed?: number;
  obelisk?: boolean; // adds an obelisk landmark
  tower?: boolean; // adds a tall glass tower landmark
}> = ({ base, color, windows, seed = 1, obelisk, tower }) => (
  <svg width={W} height={H} style={abs}>
    {Array.from({ length: 15 }, (_, i) => {
      const w = 64 + hash(i, seed) * 40;
      const h = 160 + hash(i, seed + 7) * 280;
      const x = i * 76 - 30;
      return (
        <g key={i}>
          <rect x={x} y={base - h} width={w} height={h} fill={color} />
          <rect x={x} y={base - h} width={w} height={6} fill="#ffffff14" />
          {Array.from({ length: Math.floor(h / 34) }, (_, r) =>
            [0, 1, 2].map((c) =>
              hash(i * 31 + r, c + seed) > 0.55 ? (
                <rect key={`${r}-${c}`} x={x + 10 + c * (w / 3.2)} y={base - h + 16 + r * 34} width={12} height={16} fill={windows} opacity={0.85} />
              ) : null,
            ),
          )}
        </g>
      );
    })}
    {tower && (
      <g>
        <path d={`M760 ${base} L760 ${base - 720} Q805 ${base - 790} 850 ${base - 720} L850 ${base} Z`} fill="#4F7CA8" />
        <path d={`M805 ${base} L805 ${base - 760} Q830 ${base - 770} 850 ${base - 720} L850 ${base} Z`} fill="#3A5F86" />
        {Array.from({ length: 20 }, (_, r) => (
          <line key={r} x1={760} x2={850} y1={base - 30 - r * 34} y2={base - 30 - r * 34} stroke="#9CC3E6" strokeWidth={2} opacity={0.5} />
        ))}
      </g>
    )}
    {obelisk && (
      <g>
        <path d={`M516 ${base} L526 ${base - 600} L554 ${base - 600} L564 ${base} Z`} fill="#EDE7DA" />
        <path d={`M540 ${base} L540 ${base - 600} L554 ${base - 600} L564 ${base} Z`} fill="#C9C0AE" />
        <path d={`M526 ${base - 600} L540 ${base - 640} L554 ${base - 600} Z`} fill="#EDE7DA" />
        <rect x={536} y={base - 560} width={8} height={10} fill="#3a3a3a" />
      </g>
    )}
  </svg>
);

export const OBELISK_TOP = 640; // height above the base

// ---------- government palace (pink) ----------
export const Palace: React.FC<{ base: number; x?: number }> = ({ base, x = 540 }) => {
  const w = 760;
  const h = 260;
  const L = x - w / 2;
  return (
    <svg width={W} height={H} style={abs}>
      <rect x={L} y={base - h} width={w} height={h} fill="#E59AA3" />
      <rect x={L} y={base - h} width={w} height={16} fill="#C87C86" />
      <rect x={L - 10} y={base - h - 14} width={w + 20} height={16} fill="#F2B8BF" />
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i}>
          <path d={`M${L + 30 + i * 66} ${base - 20} L${L + 30 + i * 66} ${base - 120} Q${L + 52 + i * 66} ${base - 150} ${L + 74 + i * 66} ${base - 120} L${L + 74 + i * 66} ${base - 20} Z`} fill="#8E4A55" />
          <rect x={L + 38 + i * 66} y={base - 225} width={28} height={50} rx={4} fill="#8E4A55" />
        </g>
      ))}
      <rect x={x - 90} y={base - h - 120} width={180} height={140} fill="#E59AA3" />
      <path d={`M${x - 100} ${base - h - 120} L${x} ${base - h - 180} L${x + 100} ${base - h - 120} Z`} fill="#F2B8BF" />
      <path d={`M${x - 40} ${base - h - 10} L${x - 40} ${base - h - 80} Q${x} ${base - h - 120} ${x + 40} ${base - h - 80} L${x + 40} ${base - h - 10} Z`} fill="#8E4A55" />
      <line x1={x} y1={base - h - 180} x2={x} y2={base - h - 300} stroke="#ddd" strokeWidth={5} />
      <rect x={x} y={base - h - 300} width={70} height={46} fill="#74ACDF" />
      <rect x={x} y={base - h - 285} width={70} height={16} fill="#fff" />
      <rect x={L} y={base - 20} width={w} height={20} fill="#B9707B" />
    </svg>
  );
};

// ---------- fireworks ----------
export const Fireworks: React.FC<{ f: number; bursts: [number, number, number, string][] }> = ({ f, bursts }) => (
  <svg width={W} height={H} style={abs}>
    {bursts.map(([start, x, y, color], b) => {
      const t = f - start;
      if (t < -18 || t > 40) return null;
      if (t < 0) {
        // rising trail
        const p = (t + 18) / 18;
        return <circle key={b} cx={x} cy={y + (1 - p) * 500} r={5} fill={color} />;
      }
      const p = t / 40;
      const R = 40 + Math.sqrt(p) * 190;
      return (
        <g key={b} opacity={1 - p}>
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const ex = x + Math.cos(a) * R;
            const ey = y + Math.sin(a) * R + p * p * 60;
            return (
              <g key={i}>
                <line x1={x + Math.cos(a) * R * 0.6} y1={y + Math.sin(a) * R * 0.6} x2={ex} y2={ey} stroke={color} strokeWidth={4} strokeLinecap="round" />
                <circle cx={ex} cy={ey} r={6} fill="#fff" />
              </g>
            );
          })}
        </g>
      );
    })}
  </svg>
);

// ---------- war room ----------
export const WarRoom: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#3B2418, #5C3A26 55%, #2A1A12)" }}>
    <svg width={W} height={H} style={abs}>
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={i * 96} y={0} width={4} height={1300} fill="#00000022" />
      ))}
      <rect x={190} y={420} width={700} height={470} rx={10} fill="#6B4A2E" />
      <rect x={210} y={440} width={660} height={430} fill="#D9C9A3" />
      <path d="M430 480 Q470 470 480 520 Q520 560 500 640 Q480 720 450 800 Q430 840 420 790 Q400 700 410 600 Q400 520 430 480 Z" fill="#9DB48A" />
      <path d="M560 500 Q640 520 650 600 Q640 680 600 720 Q560 700 560 620 Z" fill="#B7C59A" />
      {[0, 1, 2].map((i) => (
        <line key={i} x1={300 + i * 180} y1={470} x2={340 + i * 160} y2={840} stroke="#8a6d4a" strokeWidth={2} strokeDasharray="8 8" />
      ))}
      <circle cx={455} cy={700} r={10} fill="#D52B1E" />
      <circle cx={605} cy={640} r={10} fill="#74ACDF" />
      <line x1={540} y1={0} x2={540} y2={300} stroke="#1a1a1a" strokeWidth={5} />
      <path d={`M470 300 L610 300 L580 250 L500 250 Z`} fill="#2F4A3A" />
      <path d={`M470 300 L610 300 L1000 1500 L80 1500 Z`} fill="#FFD98A" opacity={0.1 + Math.sin(f * 0.2) * 0.01} />
      <ellipse cx={540} cy={304} rx={50} ry={10} fill="#FFE7A8" />
      <path d="M60 1420 L1020 1420 L1080 1560 L0 1560 Z" fill="#5A3320" />
      <path d="M60 1420 L1020 1420 L1030 1440 L50 1440 Z" fill="#7A4A2E" />
      <rect x={0} y={1560} width={1080} height={360} fill="#24160F" />
    </svg>
  </AbsoluteFill>
);

// ---------- ship ----------
export const Ship: React.FC<{ x: number; y: number; s?: number; color: string; rot?: number }> = ({ x, y, s = 1, color, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-40 0 L40 0 L28 16 L-30 16 Z" fill="#2B2B2B" />
    <rect x={-20} y={-14} width={34} height={14} fill="#DDD" />
    <rect x={-4} y={-28} width={8} height={14} fill={color} />
    <path d="M-50 20 Q0 26 50 20" stroke="#ffffff66" strokeWidth={3} fill="none" />
  </g>
);

export const Heart: React.FC<{ x: number; y: number; s?: number; color?: string; opacity?: number }> = ({ x, y, s = 1, color = "#FF6B8B", opacity = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 10 C-20 -6 -30 -22 -14 -30 C-6 -34 0 -28 0 -22 C0 -28 6 -34 14 -30 C30 -22 20 -6 0 10 Z"
    fill={color}
    opacity={opacity}
  />
);
