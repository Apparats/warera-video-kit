import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { C, H, W } from "./theme";
import { font } from "./font";

// ---------- helpers ----------
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const lerp = (f: number, a: number[], b: number[]) => interpolate(f, a, b, clamp);
export const sp = (f: number, delay = 0, damping = 200, stiffness = 100) =>
  spring({ frame: f - delay, fps: 30, config: { damping, stiffness } });

export const COUNTRY: Record<string, string> = {
  CL: "#D52B1E",
  AR: "#74ACDF",
  UY: "#3E6FC9",
  VE: "#F4C430",
  BR: "#169B62",
  ES: "#C60B1E",
  PL: "#DC143C",
  RO: "#2A55C9",
  PT: "#0A8A4A",
  CO: "#FCD116",
  LY: "#239E46",
  SE: "#FECC02",
  NZ: "#1E3A8A",
  NL: "#FF7A1A",
  MX: "#2E9E5B",
  US: "#2F5BD3",
};

export const mix = (a: string, b: string, t: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * Math.max(0, Math.min(1, t))));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); // returns hex so it can be mixed again
};

// ---------- text ----------
export const Hi: React.FC<{ c: string; children: React.ReactNode }> = ({ c, children }) => (
  <span style={{ color: c, textShadow: `0 0 30px ${c}66, 0 4px 18px #000c` }}>{children}</span>
);

export const R: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ color: C.red, textShadow: `0 0 30px ${C.redMid}` }}>{children}</span>
);

export const Caption: React.FC<{
  f: number;
  delay?: number;
  out?: number; // frame where it fades out
  top?: number;
  size?: number;
  children: React.ReactNode;
}> = ({ f, delay = 0, out, top = 200, size = 64, children }) => {
  const s = sp(f, delay);
  const o = out === undefined ? 1 : lerp(f, [out, out + 8], [1, 0]);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: font,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.18,
        color: C.text,
        textShadow: "0 4px 22px #000d, 0 0 4px #000a",
        opacity: s * o,
        transform: `translateY(${(1 - s) * 40}px)`,
      }}
    >
      {children}
    </div>
  );
};

// ---------- banderas (simplified) ----------
export const Flag: React.FC<{ code: string; w?: number; style?: React.CSSProperties }> = ({
  code,
  w = 150,
  style,
}) => {
  const h = (w * 2) / 3;
  const body = (() => {
    switch (code) {
      case "CL":
        return (
          <>
            <rect width={30} height={10} fill="#fff" />
            <rect y={10} width={30} height={10} fill="#D52B1E" />
            <rect width={10} height={10} fill="#0039A6" />
            <circle cx={5} cy={5} r={2} fill="#fff" />
          </>
        );
      case "NL":
        return (
          <>
            <rect width={30} height={6.67} fill="#AE1C28" />
            <rect y={6.67} width={30} height={6.67} fill="#fff" />
            <rect y={13.33} width={30} height={6.67} fill="#21468B" />
          </>
        );
      case "MX":
        return (
          <>
            <rect width={10} height={20} fill="#006847" />
            <rect x={10} width={10} height={20} fill="#fff" />
            <rect x={20} width={10} height={20} fill="#CE1126" />
            <circle cx={15} cy={10} r={2.4} fill="#8B5A2B" />
          </>
        );
      case "US":
        return (
          <>
            {[0, 2, 4, 6, 8, 10, 12].map((i) => (
              <rect key={i} y={(i * 20) / 13} width={30} height={20 / 13} fill="#B22234" />
            ))}
            <rect width={13} height={10.77} fill="#3C3B6E" />
          </>
        );
      case "AR":
        return (
          <>
            <rect width={30} height={20} fill="#74ACDF" />
            <rect y={6.67} width={30} height={6.67} fill="#fff" />
            <circle cx={15} cy={10} r={2.2} fill="#F6B40E" />
          </>
        );
      case "UY":
        return (
          <>
            <rect width={30} height={20} fill="#fff" />
            {[1, 3, 5, 7].map((i) => (
              <rect key={i} y={i * 2.22} width={30} height={2.22} fill="#0038A8" />
            ))}
            <rect width={11} height={11.1} fill="#fff" />
            <circle cx={5.5} cy={5.5} r={2.8} fill="#FCD116" />
          </>
        );
      case "VE":
        return (
          <>
            <rect width={30} height={6.67} fill="#FFCC00" />
            <rect y={6.67} width={30} height={6.67} fill="#00247D" />
            <rect y={13.33} width={30} height={6.67} fill="#CF142B" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = Math.PI * (1.15 + (i / 7) * 0.7);
              return <circle key={i} cx={15 + Math.cos(a) * 5} cy={13 + Math.sin(a) * 5} r={0.6} fill="#fff" />;
            })}
          </>
        );
      case "BR":
        return (
          <>
            <rect width={30} height={20} fill="#009B3A" />
            <polygon points="15,2 28,10 15,18 2,10" fill="#FEDF00" />
            <circle cx={15} cy={10} r={4.2} fill="#002776" />
          </>
        );
      case "ES":
        return (
          <>
            <rect width={30} height={20} fill="#AA151B" />
            <rect y={5} width={30} height={10} fill="#F1BF00" />
          </>
        );
      case "PL":
        return (
          <>
            <rect width={30} height={10} fill="#fff" />
            <rect y={10} width={30} height={10} fill="#DC143C" />
          </>
        );
      case "RO":
        return (
          <>
            <rect width={10} height={20} fill="#002B7F" />
            <rect x={10} width={10} height={20} fill="#FCD116" />
            <rect x={20} width={10} height={20} fill="#CE1126" />
          </>
        );
      case "PT":
        return (
          <>
            <rect width={30} height={20} fill="#DA291C" />
            <rect width={12} height={20} fill="#046A38" />
            <circle cx={12} cy={10} r={3.6} fill="#FFE900" stroke="#c9a800" strokeWidth={0.5} />
          </>
        );
      case "CO":
        return (
          <>
            <rect width={30} height={10} fill="#FCD116" />
            <rect y={10} width={30} height={5} fill="#003893" />
            <rect y={15} width={30} height={5} fill="#CE1126" />
          </>
        );
      case "LY":
        return (
          <>
            <rect width={30} height={5} fill="#E70013" />
            <rect y={5} width={30} height={10} fill="#000" />
            <rect y={15} width={30} height={5} fill="#239E46" />
            <circle cx={14.2} cy={10} r={2.6} fill="#fff" />
            <circle cx={15} cy={10} r={2.1} fill="#000" />
          </>
        );
      case "SE":
        return (
          <>
            <rect width={30} height={20} fill="#006AA7" />
            <rect x={9} width={4} height={20} fill="#FECC02" />
            <rect y={8} width={30} height={4} fill="#FECC02" />
          </>
        );
      case "NZ":
        return (
          <>
            <rect width={30} height={20} fill="#012169" />
            {[[22, 5], [19, 10], [25, 9], [22, 15]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={1.2} fill="#C8102E" stroke="#fff" strokeWidth={0.4} />
            ))}
            <rect width={13} height={8} fill="#012169" />
            <path d="M0 0L13 8M13 0L0 8" stroke="#fff" strokeWidth={1.6} />
            <path d="M6.5 0V8M0 4H13" stroke="#fff" strokeWidth={2.4} />
            <path d="M6.5 0V8M0 4H13" stroke="#C8102E" strokeWidth={1.2} />
          </>
        );
      default:
        return <rect width={30} height={20} fill="#888" />;
    }
  })();
  return (
    <svg width={w} height={h} viewBox="0 0 30 20" style={{ borderRadius: w * 0.04, boxShadow: "0 8px 24px #0008", ...style }}>
      {body}
    </svg>
  );
};

// ---------- cartoon soldier ----------
export type Pose = "stand" | "walk" | "shoot" | "cheer" | "vote" | "think" | "shake";
export type Mood = "neutral" | "angry" | "happy" | "worried";

const SKIN = "#E9B98F";
const SKIN_D = "#C99570";
const UNIFORM = "#5A6442";
const UNIFORM_D = "#3F4730";
const PANTS = "#434A35";
const BOOT = "#1E1E1A";

// Rifle pointing to +x, grip at the origin.
const Rifle: React.FC<{ transform?: string }> = ({ transform }) => (
  <g transform={transform}>
    <rect x={-26} y={-6} width={30} height={13} rx={4} fill="#7A5432" stroke="#3b2814" strokeWidth={2} />
    <path d="M2 -8 L74 -8 L74 2 L104 2 L104 6 L74 6 L70 8 L22 8 L16 20 L4 20 L8 8 L2 8 Z" fill="#2C2C28" stroke="#111" strokeWidth={2} />
    <rect x={30} y={7} width={10} height={20} rx={2} fill="#2C2C28" stroke="#111" strokeWidth={2} transform="rotate(14 35 7)" />
    <rect x={36} y={-14} width={20} height={6} rx={2} fill="#3a3a34" />
  </g>
);

const Arm: React.FC<{ hx: number; hy: number; back?: boolean }> = ({ hx, hy, back }) => {
  const sx = back ? -12 : 10;
  const sy = -160;
  // elbow pushed out/down so the arm is not a stick
  const ex = (sx + hx) / 2 - 6;
  const ey = (sy + hy) / 2 + 10;
  const col = back ? UNIFORM_D : UNIFORM;
  return (
    <g>
      <path d={`M${sx} ${sy} Q${ex} ${ey} ${hx} ${hy}`} fill="none" stroke={col} strokeWidth={17} strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={9} fill={SKIN} stroke={SKIN_D} strokeWidth={2} />
    </g>
  );
};

const Face: React.FC<{ mood: Mood; f: number }> = ({ mood, f }) => {
  const blink = f % 90 > 86 ? 0.2 : 1;
  const brow =
    mood === "angry"
      ? ["M4 -210 L14 -205", "M17 -205 L27 -210"]
      : mood === "worried"
        ? ["M4 -205 L14 -209", "M17 -209 L27 -205"]
        : ["M4 -208 L14 -208", "M17 -208 L27 -208"];
  const mouth =
    mood === "happy"
      ? "M8 -187 Q16 -178 24 -187"
      : mood === "angry"
        ? "M9 -181 Q16 -188 23 -181"
        : mood === "worried"
          ? "M11 -183 Q16 -187 21 -183"
          : "M10 -184 L22 -184";
  return (
    <g>
      <ellipse cx={10} cy={-199} rx={3.6} ry={3.6 * blink} fill="#1c1c1c" />
      <ellipse cx={22} cy={-199} rx={3.6} ry={3.6 * blink} fill="#1c1c1c" />
      {brow.map((d) => (
        <path key={d} d={d} stroke="#3a2a1c" strokeWidth={3.5} strokeLinecap="round" />
      ))}
      <path d="M26 -197 Q32 -192 26 -190" fill="none" stroke={SKIN_D} strokeWidth={2.5} />
      <path d={mouth} fill={mood === "happy" ? "#7a2e2e" : "none"} stroke="#5a2a20" strokeWidth={3} strokeLinecap="round" />
      {mood === "worried" && <path d="M-6 -214 q4 8 0 12 q-4 -4 0 -12" fill="#9fd3ff" />}
    </g>
  );
};

export const Soldier: React.FC<{
  x: number;
  y: number; // feet
  s?: number;
  color: string; // helmet and insignia colour (country)
  pose?: Pose;
  mood?: Mood;
  f?: number;
  flip?: boolean;
  rot?: number;
  rifle?: boolean;
  whiteFlag?: boolean;
  cap?: boolean; // officer cap instead of helmet
  opacity?: number;
}> = ({ x, y, s = 1, color, pose = "stand", mood = "neutral", f = 0, flip, rot = 0, rifle = true, whiteFlag, cap, opacity = 1 }) => {
  const walk = pose === "walk" ? Math.sin(f * 0.45) : 0;
  const bob = pose === "walk" ? Math.abs(walk) * -5 : pose === "cheer" ? Math.abs(Math.sin(f * 0.5)) * -14 : 0;

  const leg = (dir: number) => {
    const a = (dir * walk * 26 * Math.PI) / 180;
    const hx = dir * 8;
    const fx = hx + Math.sin(a) * 92;
    const fy = -96 + Math.cos(a) * 92;
    return (
      <g key={dir}>
        <line x1={hx} y1={-96} x2={fx} y2={fy - 6} stroke={dir > 0 ? PANTS : "#373d2c"} strokeWidth={21} strokeLinecap="round" />
        <rect x={fx - 10} y={fy - 14} width={32} height={15} rx={6} fill={BOOT} />
      </g>
    );
  };

  // hands [back, front]
  let back: [number, number] = [-22 - walk * 18, -104];
  let front: [number, number] = [22 + walk * 18, -104];
  if (pose === "shoot") {
    back = [36, -142];
    front = [66, -148];
  } else if (pose === "cheer") {
    const w = Math.sin(f * 0.5) * 8;
    back = [-40, -238 + w];
    front = [40, -238 - w];
  } else if (pose === "vote") {
    front = [30, -250];
  } else if (pose === "shake") {
    front = [62, -128];
  } else if (pose === "think") {
    front = [24, -178];
    back = [-6, -128];
  }
  if (whiteFlag) front = [30, -132];

  const slung = rifle && !whiteFlag && pose !== "shoot";
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`} opacity={opacity}>
      <ellipse cx={0} cy={3} rx={48} ry={9} fill="#0008" />
      <g transform={`translate(0 ${bob})`}>
        {slung && <Rifle transform="translate(-6 -118) rotate(-62)" />}
        <rect x={-42} y={-168} width={24} height={62} rx={8} fill={UNIFORM_D} stroke="#2c3222" strokeWidth={2} />
        {leg(-1)}
        {leg(1)}
        <Arm hx={back[0]} hy={back[1]} back />
        <path d="M-25 -170 Q0 -178 25 -170 L28 -100 Q0 -93 -28 -100 Z" fill={UNIFORM} stroke={UNIFORM_D} strokeWidth={3} />
        <rect x={-20} y={-150} width={15} height={14} rx={3} fill={UNIFORM_D} />
        <rect x={6} y={-150} width={15} height={14} rx={3} fill={UNIFORM_D} />
        <rect x={8} y={-166} width={14} height={9} rx={2} fill={color} stroke="#0005" strokeWidth={1.5} />
        <rect x={-29} y={-110} width={58} height={11} rx={3} fill="#2B2A1E" />
        <rect x={-6} y={-109} width={12} height={9} rx={2} fill="#B59A4A" />
        <rect x={-7} y={-180} width={14} height={12} fill={SKIN} />
        <circle cx={0} cy={-198} r={26} fill={SKIN} stroke={SKIN_D} strokeWidth={2} />
        <circle cx={-13} cy={-195} r={6} fill={SKIN} stroke={SKIN_D} strokeWidth={2} />
        <Face mood={mood} f={f} />
        {cap ? (
          <g>
            <path d="M-30 -212 Q-34 -238 0 -240 Q36 -240 32 -212 Z" fill={UNIFORM} stroke={UNIFORM_D} strokeWidth={3} />
            <rect x={-30} y={-216} width={62} height={10} rx={3} fill={color} />
            <path d="M-4 -208 Q22 -212 44 -202 L40 -198 Q18 -204 -4 -202 Z" fill="#15150f" />
            <circle cx={4} cy={-226} r={6} fill="#E8B931" stroke="#A57A12" strokeWidth={2} />
          </g>
        ) : (
          <g>
            <path d="M-31 -201 Q-30 -236 0 -236 Q30 -236 31 -201 Z" fill={color} stroke="#0007" strokeWidth={3} />
            <path d="M-20 -228 Q0 -234 20 -228" stroke="#ffffff40" strokeWidth={4} fill="none" strokeLinecap="round" />
            <rect x={-35} y={-205} width={72} height={8} rx={4} fill={color} />
            <rect x={-35} y={-205} width={72} height={8} rx={4} fill="#0005" />
            <path d="M-24 -199 Q-16 -178 3 -174" stroke="#2a2a2a" strokeWidth={3} fill="none" />
          </g>
        )}
        {pose === "shoot" && rifle && <Rifle transform="translate(16 -150)" />}
        {whiteFlag && (
          <g>
            <line x1={30} y1={-80} x2={30} y2={-280} stroke="#9a8a70" strokeWidth={7} strokeLinecap="round" />
            <path
              d={`M30 -278 Q72 ${-270 + Math.sin(f * 0.3) * 9} 120 -276 L120 -222 Q72 ${-216 + Math.sin(f * 0.3 + 1) * 9} 30 -222 Z`}
              fill="#fff"
              stroke="#ccc"
              strokeWidth={2}
            />
          </g>
        )}
        <Arm hx={front[0]} hy={front[1]} />
      </g>
    </g>
  );
};

// ---------- tank ----------
export const Tank: React.FC<{
  x: number;
  y: number;
  s?: number;
  color: string;
  flip?: boolean;
  fire?: number; // 0..1, 1 = just fired
  f?: number;
  moving?: boolean;
}> = ({ x, y, s = 1, color, flip, fire = 0, f = 0, moving }) => {
  const dark = mix(color, "#000000", 0.4);
  const light = mix(color, "#ffffff", 0.25);
  const rumble = moving ? Math.sin(f * 1.7) * 1.5 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={4} rx={160} ry={13} fill="#0008" />
      {moving &&
        [0, 1, 2].map((k) => {
          const t = ((f + k * 10) % 30) / 30;
          return <circle key={k} cx={-150 - t * 60} cy={-80 - t * 70} r={10 + t * 26} fill="#7a8a8a" opacity={(1 - t) * 0.45} />;
        })}
      <rect x={-142} y={-58} width={284} height={58} rx={29} fill="#1E2526" stroke="#0E1213" strokeWidth={4} />
      <rect x={-136} y={-52} width={272} height={46} rx={23} fill="none" stroke="#3A4446" strokeWidth={8} strokeDasharray="10 8" strokeDashoffset={moving ? -f * 6 : 0} />
      {[-104, -58, -12, 34, 80, 118].map((wx, i) => (
        <g key={wx} transform={`rotate(${moving ? f * 14 : 0} ${wx} -29)`}>
          <circle cx={wx} cy={-29} r={i === 5 ? 13 : 17} fill="#4A5556" stroke="#222" strokeWidth={3} />
          <circle cx={wx} cy={-29} r={6} fill="#2A3233" />
          <circle cx={wx + 9} cy={-29} r={2.5} fill="#222" />
        </g>
      ))}
      <g transform={`translate(0 ${rumble})`}>
        <path d="M-138 -58 L132 -58 L152 -84 L120 -114 L-118 -114 L-142 -88 Z" fill={color} stroke={dark} strokeWidth={4} />
        <path d="M-118 -114 L120 -114 L128 -105 L-126 -105 Z" fill={light} />
        <path d="M-60 -100 L-20 -100 L-30 -80 L-70 -80 Z M30 -96 L70 -96 L62 -74 L22 -74 Z" fill={dark} opacity={0.35} />
        {[-110, -80, -50, -20, 10, 40, 70, 100].map((rx) => (
          <circle key={rx} cx={rx} cy={-66} r={3.5} fill={dark} />
        ))}
        <g transform={`translate(${-fire * 24} 0)`}>
          <rect x={58} y={-147} width={150} height={17} rx={4} fill={dark} stroke="#111" strokeWidth={2} />
          <rect x={200} y={-152} width={26} height={27} rx={4} fill="#262626" />
        </g>
        <path d="M-62 -114 L-52 -150 Q-42 -164 -18 -164 L44 -164 Q64 -162 70 -142 L74 -114 Z" fill={color} stroke={dark} strokeWidth={4} />
        <path d="M-48 -152 Q-38 -160 -18 -160 L40 -160" stroke={light} strokeWidth={5} fill="none" strokeLinecap="round" />
        <ellipse cx={-8} cy={-166} rx={24} ry={7} fill={dark} />
        <line x1={-40} y1={-158} x2={-56 + Math.sin(f * 0.25) * 5} y2={-250} stroke="#222" strokeWidth={3} />
        <path d={`M${-56 + Math.sin(f * 0.25) * 5} -250 l-26 8 l26 8 Z`} fill={color} stroke={dark} strokeWidth={2} />
        <circle cx={10} cy={-136} r={13} fill="#ffffff22" stroke={dark} strokeWidth={3} />
        <path d="M10 -145 L13 -138 L20 -138 L14 -133 L16 -126 L10 -130 L4 -126 L6 -133 L0 -138 L7 -138 Z" fill="#fff" opacity={0.85} />
      </g>
      {fire > 0.3 && (
        <g opacity={fire} transform={`translate(${-fire * 24} 0)`}>
          <circle cx={246} cy={-138} r={30 * fire + 10} fill="#9aa" opacity={0.35} />
          <polygon points="226,-138 272,-170 258,-142 300,-138 258,-134 272,-106" fill="#F5A524" />
          <polygon points="226,-138 254,-152 248,-138 254,-124" fill="#FFF3C4" />
        </g>
      )}
    </g>
  );
};

// ---------- backdrop ----------
export const Backdrop: React.FC<{ f: number; ground: number; embers?: boolean }> = ({ f, ground, embers = true }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    <path
      d={`M0 ${ground} L0 ${ground - 170} L120 ${ground - 260} L240 ${ground - 190} L380 ${ground - 320} L520 ${ground - 210} L660 ${ground - 290} L800 ${ground - 180} L940 ${ground - 270} L1080 ${ground - 200} L1080 ${ground} Z`}
      fill="#122021"
    />
    <path
      d={`M0 ${ground} L0 ${ground - 90} Q200 ${ground - 160} 400 ${ground - 100} T800 ${ground - 110} T1080 ${ground - 80} L1080 ${ground} Z`}
      fill="#16282A"
    />
    {[160, 640, 960].map((sx, k) =>
      [0, 1, 2, 3, 4].map((i) => {
        const t = ((f * 0.6 + i * 24 + k * 13) % 120) / 120;
        return <circle key={`${k}-${i}`} cx={sx + Math.sin(t * 6 + k) * 30 + t * 60} cy={ground - 140 - t * 520} r={20 + t * 70} fill="#2a3a3c" opacity={(1 - t) * 0.5} />;
      }),
    )}
    {embers &&
      Array.from({ length: 26 }, (_, i) => {
        const t = ((f * (0.5 + (i % 5) * 0.12) + i * 37) % 200) / 200;
        const ex = (i * 173) % 1080 + Math.sin(t * 8 + i) * 25;
        return <circle key={i} cx={ex} cy={ground + 40 - t * 1200} r={2 + (i % 3)} fill="#F5A524" opacity={(1 - t) * (0.5 + 0.5 * Math.sin(f * 0.4 + i))} />;
      })}
  </svg>
);

// ---------- effects ----------
export const Boom: React.FC<{ x: number; y: number; f: number; start: number; size?: number }> = ({ x, y, f, start, size = 1 }) => {
  const t = f - start;
  if (t < 0 || t > 30) return null;
  const p = t / 30;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <circle r={30 + p * 110} fill="#555" opacity={(1 - p) * 0.5} />
      <circle r={20 + p * 90} fill="#DC5D5F" opacity={1 - p} />
      <circle r={10 + p * 60} fill="#F5A524" opacity={1 - p} />
      <circle r={5 + p * 25} fill="#FFF3C4" opacity={1 - p * 1.4} />
    </g>
  );
};

export const Fire: React.FC<{ x: number; y: number; f: number; start: number; s?: number }> = ({ x, y, f, start, s = 1 }) => {
  const g = sp(f, start, 12);
  if (g <= 0.01) return null;
  const w = Math.sin(f * 0.6 + x) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * g})`}>
      <path d={`M0 0 C-30 -10 -25 -45 ${-5 + w} -75 C5 -50 30 -40 0 0 Z`} fill="#DC5D5F" />
      <path d={`M0 0 C-16 -8 -12 -30 ${w} -48 C6 -30 16 -22 0 0 Z`} fill="#F5A524" />
    </g>
  );
};

export const Coin: React.FC<{ x: number; y: number; s?: number; spin?: number }> = ({ x, y, s = 1, spin = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s * Math.abs(Math.cos(spin)) * 0.8 + s * 0.2} ${s})`}>
    <circle r={26} fill="#E8B931" stroke="#A57A12" strokeWidth={5} />
    <circle r={19} fill="none" stroke="#C99A1F" strokeWidth={2} />
    <ellipse cx={-9} cy={-11} rx={8} ry={4} fill="#FFF3C4" opacity={0.7} transform="rotate(-35 -9 -11)" />
    <text y={11} textAnchor="middle" fontSize={32} fontWeight={700} fill="#A57A12" fontFamily={font}>
      $
    </text>
  </g>
);

export const Stamp: React.FC<{ f: number; delay: number; text: string; x?: number; y?: number; rot?: number; size?: number; color?: string }> = ({
  f,
  delay,
  text,
  x = 540,
  y = 960,
  rot = -12,
  size = 120,
  color = C.red,
}) => {
  if (f < delay) return null;
  const s = sp(f, delay, 12, 220);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${3 - 2 * s})`,
        opacity: Math.min(1, s * 1.5),
        border: `10px solid ${color}`,
        color,
        padding: "10px 40px",
        fontFamily: font,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 8,
        borderRadius: 16,
        background: "#0D1416cc",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

// Camera shake that decays by itself.
export const shakeAt = (f: number, at: number, amp = 20, len = 12) =>
  f >= at && f < at + len ? Math.sin(f * 2.7) * amp * (1 - (f - at) / len) : 0;

// ---------- shared stage ----------
export const Stage: React.FC<{ children: React.ReactNode; f: number; shake?: number; ground?: number; embers?: boolean; bg?: string }> = ({
  children,
  f,
  shake = 0,
  ground,
  embers,
  bg = C.bg,
}) => (
  <AbsoluteFill style={{ backgroundColor: bg, fontFamily: font, overflow: "hidden" }}>
    <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
      {ground !== undefined && (
        <>
          <Backdrop f={f} ground={ground} embers={embers} />
          <div
            style={{
              position: "absolute",
              top: ground,
              left: 0,
              right: 0,
              bottom: 0,
              background: `repeating-linear-gradient(90deg, #0000 0 60px, #ffffff05 60px 62px), linear-gradient(#1F2E2B, ${C.bg})`,
              borderTop: `4px solid #2E4440`,
            }}
          />
        </>
      )}
      {children}
    </AbsoluteFill>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, #000000b0)", pointerEvents: "none" }} />
  </AbsoluteFill>
);

export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
    {children}
  </svg>
);

export const fade = (f: number, a: number, b: number) => lerp(f, [a, b], [1, 0]);

