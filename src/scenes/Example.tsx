// Example video: a made-up story that shows every shared piece in use.
// Copy this file to start your own story (see README, "New story checklist").
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { WorldMap } from "../WorldMap";
import { Boom, Caption, COUNTRY, Flag, Hi, lerp, R, shakeAt, Soldier, sp, Stage, Stamp, Svg, Tank } from "../kit";
import { Sky, Skyline } from "../scenery";
import { range, type Cue } from "../Sfx";

const A = COUNTRY.PL; // defender
const B = COUNTRY.RO; // attacker
const EUROPE: [number, number][] = [
  [-10, 36],
  [40, 36],
  [40, 62],
  [-10, 62],
];

// ---------- 1. Hook: names the game + a headline that raises a question (4 s) ----------
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const logo = sp(f, 0, 14);
  return (
    <Stage f={f} bg="#120E24">
      <Sky stops={["#120E24 0%", "#3B1E5A 55%", "#B5475B 100%"]} stars f={f} />
      <div style={{ position: "absolute", top: 640, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: logo }}>
        <Img src={staticFile("warera-logo.svg")} style={{ width: 200, height: 200, transform: `scale(${logo})` }} />
        <div style={{ color: C.light, fontSize: 34, letterSpacing: 2 }}>WarEra · browser strategy game</div>
      </div>
      <Caption f={f} delay={10} top={230} size={70}>
        How a tiny country held its capital…
      </Caption>
      <Caption f={f} delay={60} top={1150} size={90}>
        <R>for 48 hours.</R>
      </Caption>
    </Stage>
  );
};

// ---------- 2. Context: the map shows who is who (4 s) ----------
const Context: React.FC = () => {
  const f = useCurrentFrame();
  const p = lerp(f, [20, 70], [0, 1]);
  return (
    <AbsoluteFill style={{ background: "#0E2230" }}>
      <div style={{ position: "absolute", top: 420 }}>
        <WorldMap box={EUROPE} h={1100} fill={(n) => (n === "Poland" ? A : n === "Romania" ? (p > 0.5 ? B : C.land) : undefined)} />
      </div>
      <Caption f={f} top={180} size={60}>
        In WarEra, <Hi c={B}>Romania</Hi> declared war…
      </Caption>
      <div style={{ position: "absolute", bottom: 260, width: "100%", display: "flex", justifyContent: "center", gap: 80, opacity: sp(f, 40) }}>
        <Flag code="RO" w={180} />
        <div style={{ color: C.text, fontSize: 80, alignSelf: "center" }}>⚔</div>
        <Flag code="PL" w={180} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- 3. Battle: characters + action, not just maps (5 s) ----------
const Battle: React.FC = () => {
  const f = useCurrentFrame();
  const ground = 1500;
  return (
    <Stage f={f} ground={ground} shake={shakeAt(f, 60) + shakeAt(f, 100)}>
      <Skyline base={ground} color="#1B2A33" windows="#FFD38A55" seed={5} />
      <Svg>
        <Tank x={lerp(f, [0, 60], [-200, 220])} y={ground} color={B} moving={f < 60} fire={lerp(f, [60, 72], [1, 0])} f={f} />
        {[680, 800, 920].map((x, i) => (
          <Soldier key={x} x={x} y={ground + 10} color={A} pose="shoot" mood="angry" f={f + i * 5} flip />
        ))}
      </Svg>
      <Boom x={700} y={ground - 60} f={f} start={62} />
      <Boom x={350} y={ground - 80} f={f} start={102} size={1.3} />
      <Caption f={f} top={220} size={64}>
        Every attack <R>failed</R>.
      </Caption>
    </Stage>
  );
};

// ---------- 4. Cliffhanger stamp (3 s) ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Stage f={f} bg="#1A0F14">
      <Caption f={f} top={500} size={70}>
        But the real war…
      </Caption>
      <Stamp f={f} delay={30} text="TO BE CONTINUED" size={84} />
    </Stage>
  );
};

export const EXAMPLE_SCENES = [
  { C: Hook, frames: 120 },
  { C: Context, frames: 120 },
  { C: Battle, frames: 150 },
  { C: End, frames: 90 },
];

// One array per scene, same order as EXAMPLE_SCENES, plus one for the outro.
export const EXAMPLE_CUES: Cue[][] = [
  [[0, "riser", 0.4], [60, "impact", 1]],
  [[20, "whoosh", 0.5], ...range(40, 60, 10).map((t): Cue => [t, "pop", 0.4])],
  [[0, "engine", 0.4], [60, "cannon", 0.6], [62, "explosion", 0.7], ...range(70, 140, 8).map((t): Cue => [t, "rifle", 0.3]), [102, "explosion2", 0.7]],
  [[30, "impact", 1]],
  [[0, "impact", 0.8]],
];
