// Map half of the "briefing" example: how Andorra took half of Spain. One continuous shot over the game's real 3D map.
// Dates, owners and score come from public/globe/data.json (public snapshot, Dec 22, 2026).
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile } from "remotion";
import { useCurrentFrame } from "remotion";
import { Cam, heading, Globe, GameIcon, tone, useGlobe, type Arc, type Lift, type Pin, type Ring, type Tag, type Target } from "../Globe";
import { coord, Glitch, Screen, Typed, Hud } from "../Briefing";
import { lerp, sp } from "../kit";
import type { Cue } from "../Sfx";

const PINK = "#FF5FA8", GOLD = "#FFC857";

// ---------- timeline (frames) ----------
export const T = { fronts: 100, dive: 225, conquest: 312, recon: 622, battle: 747, end: 882, total: 1000 };
const AD = "ad-andorra";
// real order (last ownership change); `from` = where the animated attack starts (our choice, not game data)
const STEPS = [
  { code: "es-catalonia-aragon", from: AD, name: "Catalonia" },
  { code: "es-north", from: "es-catalonia-aragon", name: "Northern Spain" },
  { code: "es-balearic-islands", from: "es-catalonia-aragon", name: "Balearic Islands" },
  { code: "es-galicia", from: "es-north", name: "Galicia" },
  { code: "pt-center", from: "es-galicia", name: "Central Portugal" },
  { code: "pt-madeira", from: "pt-center", name: "Madeira" },
  { code: "es-castilla-la-mancha", from: "es-catalonia-aragon", name: "Castilla-La Mancha" },
  { code: "fr-south-east", from: "es-catalonia-aragon", name: "Southeastern France" },
].map((s, i) => ({ ...s, hit: T.conquest + 24 + i * 36 }));

// Satellite camera: hard jumps between held shots. [jump frame, duration, lng, lat, zoom, pitch, bearing]
const SHOTS = [
  [0, 1, -60, 14, 1.3, 0, -12],
  [10, 80, -8, 20, 1.42, 0, -4],
  [T.fronts + 10, 105, 58, 24, 1.52, 0, 4],
  [T.dive, 20, 5, 44, 3.3, 0, 0],
  [T.dive + 32, 18, 1.5, 42.2, 5.9, 38, -12],
  [T.conquest + 10, 16, 0.2, 41.4, 5.25, 44, -8],
  [STEPS[1].hit - 22, 16, -1.8, 41.2, 5.0, 46, -2],
  [STEPS[4].hit - 22, 16, -6.6, 39.6, 4.75, 44, 8],
  [STEPS[5].hit - 24, 18, -10.5, 37.0, 4.6, 42, 14],
  [STEPS[6].hit - 24, 18, -1.6, 41.0, 4.85, 48, -4],
  [T.recon, 20, -4.7, 41.75, 6.35, 0, 0],
  [T.battle, 18, -3.4, 41.5, 5.75, 58, 28],
  [T.end, 34, 6, 32, 1.45, 0, 0],
];
const snap = Easing.inOut(Easing.poly(4));
const camera = (f: number): Cam => {
  const v = SHOTS[0].slice(2);
  for (const [at, dur, ...to] of SHOTS) {
    const p = interpolate(f, [at, at + dur], [0, 1], { easing: dur > 60 ? Easing.inOut(Easing.sin) : snap, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    to.forEach((x, i) => (v[i] += (x - v[i]) * p));
  }
  // slow drift so held shots breathe
  return { center: [v[0], v[1]], zoom: v[2] + 0.05 * Math.sin(f / 38), pitch: v[3], bearing: v[4] + 4 * Math.sin(f / 60) };
};
const CUTS = [2, T.dive, T.dive + 34, STEPS[4].hit - 20, STEPS[6].hit - 22, T.recon + 2, T.battle + 2, T.end + 4];

// Real cities in Castile & León for the recon shot (geography, not game data)
const CITIES: [string, [number, number], number, number][] = [
  ["LEÓN", [-5.567, 42.599], -110, -150],
  ["BURGOS", [-3.704, 42.344], 70, -170],
  ["VALLADOLID", [-4.728, 41.652], 90, 130],
  ["SALAMANCA", [-5.664, 40.97], -90, 170],
];

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", timeZone: "UTC" }) + " – " + iso.slice(11, 16) + " UTC";
const millions = (n: number) => Math.round(n / 1e6).toLocaleString("en-US", { useGrouping: "always" } as never);

// ---------- text ----------
export const Title: React.FC<{ f: number; at: number; out?: number; y: number; size?: number; children: React.ReactNode }> = ({ f, at, out = 1e6, y, size = 120, children }) => {
  if (f < at || f > out + 8) return null;
  const s = sp(f, at, 16, 160), o = lerp(f, [out, out + 8], [1, 0]);
  return (
    <div style={{ position: "absolute", top: y, left: 50, right: 50, textAlign: "center", fontFamily: heading, fontWeight: 800, fontSize: size, lineHeight: 0.98, color: "#fff", textTransform: "uppercase", letterSpacing: 1, textShadow: "0 6px 30px #000, 0 0 8px #000c", opacity: Math.min(1, s) * o, transform: `translateY(${(1 - s) * 50}px) scale(${0.9 + 0.1 * s})` }}>
      {children}
    </div>
  );
};
export const Hl: React.FC<{ c?: string; children: React.ReactNode }> = ({ c = PINK, children }) => <span style={{ color: c }}>{children}</span>;

export const MapFilm: React.FC = () => {
  const f = useCurrentFrame();
  const d = useGlobe();
  if (!d) return null;
  const R = d.data.regions, pos = (c: string) => R[c].pos;
  const wars = d.data.battles.filter((b) => b.type === "war" && b.att.region && b.def.region);
  const spain = wars.find((b) => b.att.country === "ad" && b.def.country === "es")!;
  const inSpain = Object.values(R).filter((r) => r.initial === "es");
  const taken = inSpain.filter((r) => r.owner === "ad").length;

  const owners = Object.fromEntries(STEPS.map((s) => [s.code, R[s.code].initial]));
  const flat = lerp(f, [T.end, T.end + 45], [1, 0]); // lower the empire a little when zooming out
  const height = 14 + 10 * flat;

  const lifts: Lift[] = [], arcs: Arc[] = [], rings: Ring[] = [], pins: Pin[] = [], tags: Tag[] = [];
  if (f >= T.dive) lifts.push({ code: AD, color: PINK, h: 40 * sp(f, T.dive + 45, 13), glow: 1 });
  for (const s of STEPS) {
    if (f >= s.hit - 16 && f < T.recon) arcs.push({ from: pos(s.from), to: pos(s.code), p: lerp(f, [s.hit - 16, s.hit], [0, 1]), color: PINK, width: 6, h0: height, h1: f < s.hit ? 0 : height, alpha: lerp(f, [T.recon - 12, T.recon], [1, 0]) });
    if (f < s.hit) continue;
    const up = sp(f, s.hit, 12, 130);
    lifts.push({ code: s.code, color: f < s.hit + 3 ? "#FFFFFF" : PINK, h: height * up, glow: lerp(f, [s.hit, s.hit + 30], [1, 0.7]) });
    rings.push({ at: pos(s.code), p: lerp(f, [s.hit, s.hit + 26], [0, 1]), color: "#FFD0E6", km: 420 });
    tags.push({ at: pos(s.code), text: s.name.toUpperCase(), size: 40, color: "#fff", h: height, alpha: lerp(f, [s.hit + 4, s.hit + 10, T.recon - 15, T.recon - 5], [0, 1, 1, 0]) });
  }
  if (f >= STEPS[0].hit) tags.push({ at: pos(AD), text: "ANDORRA", size: 58, color: PINK, h: 55, alpha: lerp(f, [STEPS[0].hit, STEPS[0].hit + 6, STEPS[1].hit, STEPS[1].hit + 10], [0, 1, 1, 0]) });

  // open fronts worldwide
  wars.forEach((b, i) => {
    const mine = b === spain;
    for (const [t0, t1] of [[T.fronts + 8 + i * 5, T.dive + 40], [T.end + 20, T.total + 99]]) {
      if (f < t0 || f > t1) continue;
      const a = mine ? 1 : lerp(f, [t1 - 25, t1], [1, 0]);
      const color = b.att.country === "ad" ? PINK : tone(d, b.att.country, -250);
      arcs.push({ from: pos(b.att.region!), to: pos(b.def.region!), p: lerp(f, [t0, t0 + 14], [0, 1]), color, width: 4, shells: 1, alpha: a });
      rings.push({ at: pos(b.def.region!), p: ((f - t0 - 14) % 40) / 40, color: "#FF6B5E", km: 500 });
      pins.push({ at: pos(b.def.region!), icon: "battle-lg", size: 66 * sp(f, t0 + 12, 12) * a, h: 60 });
    }
  });

  // recon shot: targets on the ground
  const targets: Target[] = [];
  if (f >= T.dive + 40 && f < STEPS[0].hit) targets.push({ at: pos(AD), p: lerp(f, [T.dive + 48, T.dive + 80], [0, 1]), color: PINK, lines: ["ANDORRA", coord(pos(AD))], dx: 120, dy: -230, size: 110 });
  if (f >= T.recon + 14 && f < T.battle + 6) {
    lifts.push({ code: spain.def.region!, color: GOLD, h: 0, glow: lerp(f, [T.recon + 14, T.recon + 24], [0, 0.9]) });
    CITIES.forEach(([n, at, dx, dy], i) => targets.push({ at, p: lerp(f, [T.recon + 22 + i * 12, T.recon + 50 + i * 12], [0, 1]), color: GOLD, lines: [n, coord(at), "HELD BY: SPAIN"], dx, dy, alpha: lerp(f, [T.battle - 4, T.battle + 4], [1, 0]) }));
  }

  // battle for Castile & León
  const B = f >= T.battle + 6 && f < T.end + 12;
  if (B) {
    const target = spain.def.region!, h = 7 * sp(f, T.battle + 6, 14);
    lifts.push({ code: target, color: Math.sin(f * 0.45) > 0 ? tone(d, "es", -150) : tone(d, "es", 25), h, glow: 0.9 });
    arcs.push({ from: pos(spain.att.region!), to: pos(target), p: lerp(f, [T.battle, T.battle + 16], [0, 1]), color: PINK, width: 8, shells: 4, h0: height, h1: h });
    arcs.push({ from: pos("es-castilla-la-mancha"), to: pos(target), p: lerp(f, [T.battle + 10, T.battle + 24], [0, 1]), color: PINK, width: 8, shells: 3, h0: height, h1: h });
    for (let i = 0; i < 3; i++) rings.push({ at: [pos(target)[0] + (i - 1) * 0.9, pos(target)[1] + (i % 2) * 0.6], p: ((f - T.battle + i * 7) % 21) / 21, color: "#FFB43B", km: 130, h });
    pins.push({ at: pos(target), icon: "battle-lg", size: 130 * sp(f, T.battle + 14, 11) * (1 + 0.06 * Math.sin(f * 0.5)), h: h + 45 });
  }

  const step = [...STEPS].reverse().find((s) => f >= s.hit);
  const dmg = [spain.att.damages, spain.def.damages], share = dmg[0] / (dmg[0] + dmg[1]);
  const cam = camera(f);
  const glitch = CUTS.some((c) => f >= c - 1 && f < c + 4) ? Math.sin(f * 9.1) : 0;
  const bar = sp(f, T.battle + 20, 18);

  return (
    <AbsoluteFill style={{ background: "#020409", overflow: "hidden", transform: glitch ? `translateX(${glitch * 26}px) skewX(${glitch * 2.5}deg)` : undefined }}>
      <AbsoluteFill>
        <Globe d={d} cam={cam} mute={0.5} grid={0.16 * lerp(f, [20, 60], [0, 1])} targets={targets} owners={owners} lifts={lifts} arcs={arcs} rings={rings} pins={pins} tags={tags}
          reveal={lerp(f, [4, 55], [0, 1])} labels={lerp(f, [T.fronts - 40, T.fronts, T.dive + 4, T.dive + 12], [0, 1, 1, 0])} />
      </AbsoluteFill>
      <Screen f={f} />
      <AbsoluteFill style={{ background: "linear-gradient(#020409c0, transparent 26%, transparent 66%, #020409c0)" }} />
      <Hud f={f} center={cam.center} zoom={cam.zoom} />

      {/* 1. hook */}
      <Title f={f} at={6} out={T.fronts - 8} y={230} size={150}>How <Hl>Andorra</Hl></Title>
      <Title f={f} at={30} out={T.fronts - 8} y={385} size={140}>took<br /><Hl c={GOLD}>half of Spain</Hl></Title>

      {/* 2. WarEra + fronts */}
      {f >= T.fronts && f < T.dive + 4 && (
        <div style={{ position: "absolute", top: 230, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: heading, opacity: lerp(f, [T.fronts, T.fronts + 8, T.dive - 6, T.dive + 2], [0, 1, 1, 0]) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Img src={staticFile("warera-logo.svg")} style={{ width: 130 }} />
            <span style={{ color: "#fff", fontWeight: 800, fontSize: 130, letterSpacing: 6 }}>WARERA</span>
          </div>
          <span style={{ color: "#BBD6E8", fontWeight: 700, fontSize: 52 }}>browser strategy game</span>
        </div>
      )}
      <Title f={f} at={T.fronts + 25} out={T.dive - 8} y={1500} size={96}>Right now:<br /><Hl c="#FF6B5E">{Math.round(lerp(f, [T.fronts + 25, T.fronts + 25 + wars.length * 4], [0, wars.length]))} invasions</Hl></Title>

      {/* 3. conquests */}
      <Typed f={f} at={T.dive + 52} out={STEPS[0].hit - 16} lines={[{ t: "One single region", big: true, c: PINK }, { t: "Andorra, Pyrenees" }, { t: "Objective: expand" }]} />
      {STEPS.map((s, i) => (
        <Typed key={s.code} f={f} at={s.hit - 14} out={(STEPS[i + 1]?.hit ?? T.recon + 14) - 20} cps={2.6}
          lines={[{ t: s.name, big: true }, { t: fmtDate(R[s.code].since!), c: GOLD }, { t: coord(pos(s.code)), c: "#BFE8D2" }]} />
      ))}
      {step && f < T.recon && <Title f={f} at={STEPS[0].hit} y={220} size={92}><Hl>{STEPS.indexOf(step) + 1}</Hl> {STEPS.indexOf(step) ? "regions captured" : "region captured"}</Title>}
      <Typed f={f} at={T.recon + 16} out={T.battle - 6} y={1430} lines={[{ t: "Castile & León", big: true, c: GOLD }, { t: "Next objective" }, { t: "Defended by: Spain" }]} />

      {/* 4. live battle */}
      <Title f={f} at={T.battle + 4} out={T.end} y={215} size={74}>Live battle</Title>
      <Title f={f} at={T.battle + 12} out={T.end} y={290} size={130}><Hl c={GOLD}>Castile & León</Hl></Title>
      {f > T.battle + 20 && f < T.end + 8 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 1400, fontFamily: heading, fontWeight: 800, color: "#fff", background: "#0D1315ee", border: "3px solid #365358", borderRadius: 24, padding: "26px 34px 30px", opacity: Math.min(1, bar) * lerp(f, [T.end, T.end + 8], [1, 0]), transform: `translateY(${(1 - bar) * 90}px)` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 62 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 14 }}><GameIcon d={d} name="flag-ad" size={76} />ANDORRA</span>
            <span style={{ fontSize: 96, lineHeight: 1 }}>{spain.att.won}–{spain.def.won}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 14 }}>SPAIN<GameIcon d={d} name="flag-es" size={76} /></span>
          </div>
          <div style={{ display: "flex", height: 30, borderRadius: 15, overflow: "hidden", margin: "16px 0 12px" }}>
            <div style={{ width: `${100 * (0.5 + (share - 0.5) * bar)}%`, background: PINK }} />
            <div style={{ flex: 1, background: GOLD, borderLeft: "5px solid #fff" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 44, color: "#BBD6E8" }}>
            <span>{millions(dmg[0] * lerp(f, [T.battle + 20, T.battle + 60], [0, 1]))} M</span><span>damage</span><span>{millions(dmg[1] * lerp(f, [T.battle + 20, T.battle + 60], [0, 1]))} M</span>
          </div>
        </div>
      )}
      <Title f={f} at={T.battle + 66} out={T.end} y={430} size={70}>next round winner <Hl>takes it all</Hl></Title>

      {/* 5. final */}
      <Title f={f} at={T.end + 28} y={230} size={104}><Hl c={GOLD}>{taken} of {inSpain.length}</Hl> regions<br />of Spain are now theirs</Title>
      <Title f={f} at={T.end + 66} y={1480} size={128}>Who can stop<br /><Hl>Andorra</Hl>?</Title>
      <Glitch f={f} at={CUTS} />
    </AbsoluteFill>
  );
};

export const BRIEFING_MAP_SCENES = [{ C: MapFilm, frames: T.total }];
export const BRIEFING_MAP_CUES: Cue[][] = [
  [
    [0, "riser", 0.5], [30, "impact", 0.8], [T.fronts - 4, "whoosh", 0.7],
    ...Array.from({ length: 12 }, (_, i): Cue => [T.fronts + 20 + i * 5, "pop", 0.4]),
    [T.dive - 6, "whoosh", 1], [T.dive + 45, "impact", 0.8],
    ...STEPS.flatMap((s, i): Cue[] => [[s.hit - 14, "whoosh", 0.35], [s.hit, i % 2 ? "explosion2" : "explosion", 0.7], [s.hit, "impact", 0.6]]),
    ...CUTS.map((c): Cue => [c, "hiss", 0.4]), [T.recon, "whoosh", 0.8], [T.battle - 4, "riser", 0.4],
    ...[...STEPS.map((s) => s.hit - 12), T.dive + 54, T.recon + 18].flatMap((t) => [0, 3, 6, 9, 12, 15].map((k): Cue => [t + k, "tick", 0.3])),
    ...CITIES.map((_, i): Cue => [T.recon + 24 + i * 12, "pop", 0.5]),
    ...[16, 30, 44, 60, 76, 92, 108].map((t, i): Cue => [T.battle + t, i % 2 ? "cannon" : "explosion", 0.5]),
    ...[22, 50, 80, 104].map((t): Cue => [T.battle + t, "rifle", 0.3]),
    [T.end, "whoosh", 1], [T.end + 66, "impact", 1],
  ],
  [[0, "impact", 0.7]],
];
