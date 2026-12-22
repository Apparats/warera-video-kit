// "Mission briefing" overlay (military satellite): HUD, typed text and glitch cuts.
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { heading } from "./Globe";
import { font as mono } from "./font";
import { lerp } from "./kit";

const HUD = "#BFE8D2";
export const coord = ([lng, lat]: [number, number]) =>
  `${Math.abs(lat).toFixed(3)}°${lat < 0 ? "S" : "N"}  ${Math.abs(lng).toFixed(3)}°${lng < 0 ? "W" : "E"}`;

// HUD frame: corners, real camera coordinates and approximate altitude.
export const Hud: React.FC<{ f: number; center: [number, number]; zoom: number; alpha?: number; label?: string; right?: string }> = ({ f, center, zoom, alpha = 1, label = "SATELLITE", right }) => {
  const small: React.CSSProperties = { position: "absolute", fontFamily: mono, fontSize: 23, color: HUD, whiteSpace: "pre", textShadow: "0 0 8px #000" };
  const seg = Math.floor(f / 30);
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      {[0, 90, 180, 270].map((r) => {
        const right = r === 90 || r === 180, bottom = r >= 180;
        return <div key={r} style={{ position: "absolute", [right ? "right" : "left"]: 34, [bottom ? "bottom" : "top"]: 110, width: 56, height: 56, [right ? "borderRight" : "borderLeft"]: `3px solid ${HUD}`, [bottom ? "borderBottom" : "borderTop"]: `3px solid ${HUD}`, opacity: 0.8 }} />;
      })}
      <div style={{ ...small, left: 56, top: 128 }}>
        <span style={{ color: "#FF5A4E", opacity: f % 30 < 18 ? 1 : 0.2 }}>●</span> {label}  00:{String(seg).padStart(2, "0")}:{String(Math.floor(((f % 30) * 100) / 30)).padStart(2, "0")}
      </div>
      <div style={{ ...small, right: 56, top: 128, textAlign: "right" }}>{coord(center)}{"\n"}{right ?? `ALT ${Math.round(40000 / 2 ** zoom).toLocaleString("en-US")} km`}</div>
      <div style={{ position: "absolute", left: 34, top: 700, bottom: 700, width: 14, opacity: 0.5, background: `repeating-linear-gradient(${HUD} 0 2px, transparent 2px 26px)`, backgroundPositionY: center[1] * 40 }} />
      <div style={{ position: "absolute", right: 34, top: 700, bottom: 700, width: 14, opacity: 0.5, background: `repeating-linear-gradient(${HUD} 0 2px, transparent 2px 26px)`, backgroundPositionY: center[0] * 40 }} />
    </AbsoluteFill>
  );
};

// Scanlines, vignette, grain and a sweeping band.
export const Screen: React.FC<{ f: number; soft?: boolean }> = ({ f, soft }) => (
  <>
    <AbsoluteFill style={{ background: "repeating-linear-gradient(#0000 0 3px, #0004 3px 5px)", opacity: soft ? 0.35 : 1 }} />
    <AbsoluteFill style={{ background: `linear-gradient(transparent, ${HUD}12, transparent)`, height: 340, top: ((f * 9) % 2500) - 400 }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, transparent 48%, #010404d9 100%)" }} />
    <Snow f={f} alpha={soft ? 0.03 : 0.07} />
  </>
);

const Snow: React.FC<{ f: number; alpha: number }> = ({ f, alpha }) => (
  <svg width="100%" height="100%" style={{ position: "absolute", opacity: alpha }}>
    <filter id="snow"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves={1} seed={f % 97} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3 0 0 0 -1.3" /></filter>
    <rect width="100%" height="100%" filter="url(#snow)" />
  </svg>
);

// Glitch on camera cuts. `at` = cut frames.
export const Glitch: React.FC<{ f: number; at: number[] }> = ({ f, at }) => {
  const c = at.find((t) => f >= t - 2 && f < t + 6);
  if (c === undefined) return null;
  const k = 1 - Math.abs(f - c) / 6;
  return (
    <>
      <Snow f={f} alpha={0.55 * k} />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ position: "absolute", left: 0, right: 0, top: random(`g${f}-${i}`) * 1900, height: 8 + random(`h${f}-${i}`) * 70, background: i % 2 ? "#9FF5D044" : "#FF5A4E33", backdropFilter: "invert(0.6) hue-rotate(90deg)", opacity: k }} />
      ))}
    </>
  );
};

// Typed block, bottom left, like a mission's place-and-time captions.
export const Typed: React.FC<{ f: number; at: number; out: number; y?: number; lines: { t: string; c?: string; big?: boolean }[]; cps?: number }> = ({ f, at, out, y = 1400, lines, cps = 1.6 }) => {
  if (f < at || f > out + 6) return null;
  let left = Math.floor((f - at) * cps);
  return (
    <div style={{ position: "absolute", left: 70, right: 60, top: y, opacity: lerp(f, [out, out + 6], [1, 0]), textShadow: "0 0 14px #000, 0 3px 10px #000" }}>
      {lines.map(({ t, c = "#fff", big }, i) => {
        const n = Math.max(0, Math.min(t.length, left)), typing = left > 0 && left <= t.length;
        left -= t.length;
        return (
          <div key={i} style={{ fontFamily: big ? heading : mono, fontWeight: big ? 800 : 700, fontSize: big ? 112 : 40, lineHeight: big ? 1.02 : 1.35, color: c, textTransform: "uppercase", whiteSpace: "pre-wrap" }}>
            {t.slice(0, n)}{typing && <span style={{ background: HUD }}>&nbsp;</span>}<span style={{ opacity: 0 }}>{t.slice(n)}</span>
          </div>
        );
      })}
    </div>
  );
};
