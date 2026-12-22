// "Briefing" style example: "How Andorra took half of Spain". Combat shots (engine: src/Battlefield.tsx) intercut with BriefingMap.tsx.
// Figures: public/globe/battle.json (tools/globe-battle.mjs). The combat itself is a re-enactment, not game data.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Glitch, Screen, Typed, Hud } from "../Briefing";
import { trees, flag, Battlefield, house, ease, explosion, smokeColumn, church, mat, place, soldier, onGround, tank, terrain, tracers, V, type Mark, type Shot } from "../Battlefield";
import { DIR, heading, countryName, tone, useGlobe } from "../Globe";
import { mix, sp } from "../kit";
import type { Cue } from "../Sfx";
import { BRIEFING_MAP_CUES, Hl, MapFilm, T, Title } from "./BriefingMap";

const PINK = "#FF5FA8", GOLD = "#FFC857", PLACE: [number, number] = [-4.728, 41.652];
type Side = { points: number; damages: number; hits: number };
type Battle = { fetchedAt: string; rounds: { n: number; start: string; end: string | null; att: Side; def: Side }[]; attackers: Record<string, number>; defenders: Record<string, number>; weapons: Record<string, number>; weaponSample: number };

let cache: Promise<Battle> | null = null;
const useBattle = () => {
  const [b, set] = useState<Battle | null>(null);
  const [h] = useState(() => delayRender("battle.json"));
  useEffect(() => {
    (cache ??= fetch(staticFile(`${DIR}/battle.json`)).then((r) => r.json())).then((v) => {
      set(v);
      continueRender(h);
    }, cancelRender);
  }, [h]);
  return b;
};
const num = (n: number) => Math.round(n).toLocaleString("en-US", { useGrouping: "always" } as never);
const M = (n: number) => num(n / 1e6);
const hhmm = (iso: string) => iso.slice(11, 16);
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, x) => a + x, 0);
const total = (r: Battle["rounds"][0]) => r.att.damages + r.def.damages;

// ---------- 1 and 4: thermal view from a gunship ----------
const thermal = (mode: "hook" | "round"): (() => Shot) => () => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#15181a");
  scene.fog = new THREE.Fog("#1b1e20", 150, 330);
  scene.add(new THREE.HemisphereLight("#a8b2b8", "#2a2c2c", 1.5));
  const sun = new THREE.DirectionalLight("#cfd8dc", 1.6);
  sun.position.set(-60, 90, 30);
  scene.add(sun, terrain(0x8a9294));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(260, 7, 130, 1).rotateX(-Math.PI / 2), mat("#59605f"));
  const rp = road.geometry.attributes.position;
  for (let i = 0; i < rp.count; i++) rp.setY(i, onGround(rp.getX(i), rp.getZ(i) + 4).y + 0.12);
  road.position.z = 4;
  scene.add(road);
  const ig = church("#a5adb0", "#6b7375");
  ig.position.copy(onGround(26, -20, -0.5));
  scene.add(ig);
  ([[14, -8], [30, 16], [44, -6], [46, 14], [18, 19], [38, -34], [58, 4], [60, -20], [8, -26], [28, 32]] as const).forEach(([x, z], i) => {
    const c = house("t" + i, "#a0a8ab", "#687073", i % 4 === 1);
    c.position.copy(onGround(x, z, -0.4));
    c.rotation.y = i * 0.7;
    scene.add(c);
  });
  scene.add(trees(Array.from({ length: 170 }, (_, i): [number, number] => [random("ax" + i) * 220 - 130, (i % 2 ? 1 : -1) * (14 + random("az" + i) * 80)]).filter(([x]) => x < 2 || x > 66), "#2c3233"));
  // attackers on the road (left → right), defenders in the village
  const tanks = Array.from({ length: 5 }, () => tank("#aab2b5", 0.13));
  const def = [[24, 6], [36, 9], [34, -4]].map(([x, z]) => {
    const q = tank("#aab2b5", 0.13);
    place(q, x, z, Math.PI);
    scene.add(q);
    return q;
  });
  const inf = Array.from({ length: 26 }, () => soldier("#fff", "#fff", 0.9));
  scene.add(...tanks, ...inf);
  const X = mode === "hook" ? 0 : 9;
  const booms = (mode === "hook" ? [[24, 6, 0.55, 2.6], [15, -7, 1.5, 1.8], [36, 9, 2.4, 2.6], [31, 15, 3.1, 2]] : [[12, 9, 0.5, 1.6], [34, -4, 1.3, 2.8], [44, -6, 2.1, 2.2], [20, 2, 2.9, 1.8], [30, 16, 3.5, 2.8]])
    .map(([x, z, t0, s]) => explosion(scene, onGround(x, z, 0.5), t0, s, "#8b9194"));
  const fire = tanks.slice(0, 3).map((_, i) => tracers(scene, onGround(-10 + i * 4 + X, -2 + i * 7, 2), onGround(30 + i * 5, i * 6 - 5, 2), 0.2 + i * 0.4, 9, "#ffffff", 9, 110));
  const camera = new THREE.PerspectiveCamera(mode === "hook" ? 42 : 38, 1, 1, 600);
  camera.setViewOffset(1080, 1920, 0, mode === "hook" ? -230 : -40, 1080, 1920); // pushes the action down: the headline goes on top
  return { scene, camera, update: (t) => {
    const a = (mode === "hook" ? 0.9 : 2.1) + t * 0.05;
    camera.position.set(12 + Math.cos(a) * 88, 82, Math.sin(a) * 88);
    camera.lookAt(13 + t * 0.6, 0, 3);
    tanks.forEach((q, i) => {
      place(q, X - 4 - i * 9.5 + t * 2.4, 4 + (i % 2 ? 2 : -2), 0);
      q.tower.rotation.y = 0.15 * Math.sin(i + t * 0.4);
    });
    def.forEach((q, i) => (q.tower.rotation.y = 0.2 * Math.sin(t * 0.5 + i * 2)));
    inf.forEach((s, i) => {
      const x = X - 16 + random("ix" + i) * 24 + t * 3.1, z = (i % 2 ? 1 : -1) * (6 + random("iz" + i) * 13);
      s.position.copy(onGround(x, z));
      s.run(t * 9 + i * 1.7);
    });
    booms.forEach((b) => b(t));
    fire.forEach((b) => b(t));
    const k = ease(0.2, 0.7, t);
    return [
      { at: tanks[0].position.clone().add(V(0, 1.4, 0)), color: PINK, text: "ANDORRA", size: 120, alpha: k },
      { at: def[2].position.clone().add(V(0, 1.4, 0)), color: GOLD, text: "SPAIN", size: 120, alpha: k * (mode === "hook" ? 1 : 1 - ease(1.3, 1.6, t)) },
    ] satisfies Mark[];
  } };
};

// ---------- 5: the front line at dusk ----------
const sky = (stops: [number, string][]) => {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 512;
  const g = c.getContext("2d")!, gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([p, k]) => gr.addColorStop(p, k));
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 512);
  const x = new THREE.CanvasTexture(c);
  x.colorSpace = THREE.SRGBColorSpace;
  return x;
};
const frontLine = (): Shot => {
  const scene = new THREE.Scene();
  scene.background = sky([[0, "#1b2340"], [0.3, "#5a3a52"], [0.47, "#d2643a"], [0.56, "#ffb45e"], [1, "#6b3a2a"]]);
  scene.fog = new THREE.Fog("#b5623f", 26, 165);
  scene.add(new THREE.HemisphereLight("#a596c8", "#6a4636", 2.8));
  const sun = new THREE.DirectionalLight("#ffb070", 4.2);
  sun.position.set(70, 26, -38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 220 });
  sun.shadow.bias = -0.0006;
  scene.add(sun, terrain(0x6a5138));
  ([[52, -16], [60, 6], [50, 20], [74, -6], [78, 18], [70, -30]] as const).forEach(([x, z], i) => {
    const c = house("f" + i, "#8a7763", "#5a3326", i !== 3);
    c.position.copy(onGround(x, z, -0.4));
    c.rotation.y = i;
    scene.add(c);
  });
  const ig = church("#8d7a66", "#5a3528");
  ig.position.copy(onGround(82, 2, -0.5));
  ig.rotation.y = 1.4;
  scene.add(ig);
  scene.add(trees(Array.from({ length: 80 }, (_, i): [number, number] => [20 + random("fx" + i) * 110, (i % 2 ? 1 : -1) * (30 + random("fz" + i) * 45)]), "#2f3320"));
  // sandbags in the foreground
  const bag = new THREE.CapsuleGeometry(0.2, 0.42, 4, 8).rotateX(Math.PI / 2), bags = new THREE.InstancedMesh(bag, mat("#8b7550"), 90), o = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const row = Math.floor(i / 30), z = (i % 30) * 0.78 - 11.5 + row * 0.35;
    o.position.copy(onGround(1.2 + Math.sin(z * 0.5) * 0.4, z, 0.16 + row * 0.3));
    o.rotation.set(0, random("b" + i) * 0.3, 0);
    o.updateMatrix();
    bags.setMatrixAt(i, o.matrix);
  }
  bags.castShadow = bags.receiveShadow = true;
  scene.add(bags);
  const line = [-6.2, -3.9, -1.7, 1.3, 3.6, 6.4].map((z, i) => {
    const s = soldier("#5b5a3c", i % 2 ? "#a83e6c" : "#8f3560");
    s.position.copy(onGround(0.2, z));
    s.kneel();
    s.rotation.y = 0.05 * Math.sin(i * 3);
    scene.add(s);
    return s;
  });
  const mine = [[9, -9], [4, 11], [15, 4]].map(([x, z]) => ({ x, z, q: tank("#7c4a5c") }));
  const foes = [[58, -10], [54, 2], [62, 13], [66, -3]].map(([x, z]) => ({ x, z, q: tank("#8a7a3a") }));
  scene.add(...mine.map((m) => m.q), ...foes.map((m) => m.q));
  const run = Array.from({ length: 12 }, (_, i) => {
    const s = soldier("#55533a", "#8f3560");
    scene.add(s);
    return { s, x: 6 + random("rx" + i) * 14, z: random("rz" + i) * 30 - 15 };
  });
  const fx = [
    smokeColumn(scene, onGround(64, -20), 1.7), smokeColumn(scene, onGround(74, 20), 2.1), smokeColumn(scene, onGround(47, 9), 1),
    ...([[26, -5, 0.4, 1.7], [33, 8, 1.2, 2.2], [19, 9.5, 2, 1.3], [40, -9, 2.6, 2.6], [24, 1, 3.5, 1.9], [54, 2, 4.2, 3], [30, -12, 4.9, 2]] as const).map(([x, z, t0, s]) => explosion(scene, onGround(x, z, 0.4), t0, s)),
    ...line.map((s, i) => tracers(scene, s.position.clone().add(V(1.1, 0.93, 0)), onGround(58, i * 6 - 16, 2), 0.1 + i * 0.15, 9, "#ff8fc0", 7)),
    ...foes.map((q, i) => tracers(scene, onGround(q.x - 4, q.z, 2), onGround(4, i * 5 - 9, 1.4), 0.3 + i * 0.2, 9, "#ffd24d", 6)),
  ];
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 500);
  return { scene, camera, update: (t) => {
    camera.position.set(-8.4 + t * 0.35, onGround(-8, 0).y + 3.5 + t * 0.12, 3.4 - t * 0.4);
    camera.lookAt(30, -3.2, -0.5);
    mine.forEach(({ x, z, q }, i) => {
      place(q, x + t * 1.7, z, 0);
      q.gun.position.x = -0.5 * Math.exp(-(((t + i * 0.7) % 2.1) * 6));
    });
    foes.forEach(({ x, z, q }) => place(q, x - t * 1.3, z, Math.PI));
    run.forEach(({ s, x, z }, i) => {
      s.position.copy(onGround(x + t * 3.4, z));
      s.run(t * 9.5 + i);
    });
    fx.forEach((f) => f(t));
  } };
};

// ---------- 6: armory (hologram) ----------
const weapon = (kind: "rifle" | "sniper" | "tank") => {
  const g = new THREE.Group(), color = "#8FF5CE";
  const holo = (geo: THREE.BufferGeometry, o: THREE.Object3D = g, edge = 25) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#1f7a63", transparent: true, opacity: 0.2, depthWrite: false }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edge), new THREE.LineBasicMaterial({ color })));
    o.add(m);
  };
  if (kind === "tank") {
    const t = tank("#fff");
    t.updateMatrixWorld(true);
    t.traverse((q) => {
      if (q instanceof THREE.Mesh) holo(q.geometry.clone().applyMatrix4(q.matrixWorld).translate(0, -1.4, 0));
    });
    g.scale.setScalar(0.36);
    return g;
  }
  const box = (x: number, y: number, w: number, h: number, d: number, r = 0) => holo(new THREE.BoxGeometry(w, h, d).rotateZ(r).translate(x, y, 0));
  const tube = (x: number, y: number, r: number, l: number) => holo(new THREE.CylinderGeometry(r, r, l, 14).rotateZ(Math.PI / 2).translate(x, y, 0));
  const long = kind === "sniper";
  box(0, 0, 1, 0.24, 0.13);
  box(-0.95, -0.06, 0.95, 0.24, 0.1, 0.07);
  box(-1.42, -0.13, 0.1, 0.42, 0.12);
  box(-0.28, -0.32, 0.17, 0.42, 0.1, -0.3);
  box(0.95, 0.02, 0.95, 0.17, 0.15);
  tube(long ? 2 : 1.75, 0.05, 0.035, long ? 1.8 : 1);
  tube(long ? 2.95 : 2.2, 0.05, 0.06, 0.26);
  if (long) {
    tube(0.1, 0.32, 0.075, 0.95);
    tube(0.6, 0.32, 0.12, 0.22);
    tube(-0.4, 0.32, 0.1, 0.2);
    box(0.1, 0.2, 0.08, 0.14, 0.06);
    box(1.35, -0.3, 0.05, 0.62, 0.05, 0.25);
    box(0.2, -0.22, 0.24, 0.22, 0.09);
  } else {
    box(0.28, -0.4, 0.23, 0.62, 0.09, 0.22);
    box(0.05, 0.22, 0.34, 0.15, 0.09);
    box(1.5, 0.2, 0.05, 0.2, 0.05);
  }
  g.scale.setScalar(0.78);
  return g;
};
const armory = (): Shot => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#04100e");
  const items = (["rifle", "tank", "sniper"] as const).map((k, i) => {
    const g = weapon(k);
    g.position.y = [1.95, -0.2, -1.95][i];
    scene.add(g);
    const grid = new THREE.GridHelper(3.6, 12, "#2c7a66", "#123d34");
    grid.position.y = g.position.y - 0.72;
    scene.add(grid);
    return { g, grid };
  });
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  return { scene, camera, update: (t) => {
    camera.position.set(0.5, 1.3, 13.4 - t * 0.12);
    camera.lookAt(0, -0.15, 0);
    items.forEach(({ g, grid }, i) => {
      const k = ease(i * 0.7, i * 0.7 + 0.6, t);
      g.visible = grid.visible = k > 0;
      g.rotation.y = -0.6 + t * 0.32 + (1 - k) * 2;
      grid.rotation.y = g.rotation.y;
      g.scale.setScalar((i === 1 ? 0.31 : 0.74) * (0.6 + 0.4 * k));
    });
  } };
};

// ---------- 7: the column. Each tank = 20 M damage on Andorra's side ----------
const PER_TANK = 20e6;
const column = (b: Battle, d: NonNullable<ReturnType<typeof useGlobe>>) => (): Shot => {
  const scene = new THREE.Scene();
  scene.background = sky([[0, "#6f93b5"], [0.45, "#c9d6da"], [0.55, "#e8dcc0"], [1, "#a89468"]]);
  const fog = (scene.fog = new THREE.Fog("#cfd0c2", 26, 34)); // hides the allies until the reveal
  scene.add(new THREE.HemisphereLight("#dfeaf2", "#7a6a48", 1.7));
  const sun = new THREE.DirectionalLight("#fff0d2", 3.4);
  sun.position.set(28, 60, 42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, far: 260 });
  sun.shadow.bias = -0.0008;
  sun.target.position.set(-60, 0, 0);
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), mat("#a08d62"));
  ground.receiveShadow = true;
  scene.add(ground);
  const tex = (code: string) => {
    const s = d.sheet["flag-" + code], c = document.createElement("canvas");
    c.width = 168;
    c.height = 112;
    // the icon is square with transparent top and bottom: crop the central 3:2 band
    if (s) c.getContext("2d")!.drawImage(d.sprite, s.x + s.width * 0.1, s.y + s.height * 0.23, s.width * 0.8, s.height * 0.54, 0, 0, 168, 112);
    const x = new THREE.CanvasTexture(c);
    x.colorSpace = THREE.SRGBColorSpace;
    return x;
  };
  const flags: ReturnType<typeof flag>[] = [], marks: { at: THREE.Vector3; text: string; sub: string; color: string }[] = [];
  let row = 0;
  const PER_ROW = 10, ROW_GAP = 9, LEFT = 14; // tanks per row, row spacing, left shift (names go on the right)
  const block = (code: string, dmg: number, label?: string) => {
    const n = Math.max(1, Math.round(dmg / PER_TANK)), t = code === "ad" ? null : tex(code), own = tex(code === "ad" ? "ad" : code), rows = Math.ceil(n / PER_ROW);
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / PER_ROW), inRow = Math.min(PER_ROW, n - r * PER_ROW);
      const q = tank(code === "ad" ? "#d8508e" : mix(label ? "#8a8a80" : tone(d, code, -150), "#6b6a50", 0.45));
      q.position.set(-(row + r) * ROW_GAP, 0, LEFT +  ((i % PER_ROW) - (inRow - 1) / 2) * 5.6);
      scene.add(q);
      if (label) continue;
      const f = flag(t ?? own, 3.6);
      f.position.set(-1.9, 5.6, 0.8);
      q.add(f);
      flags.push(f);
    }
    marks.push({ at: V(-(row + (rows - 1) / 2) * ROW_GAP, 5, LEFT), text: label ?? countryName(code, d.data.countries[code]?.name ?? code).toUpperCase(), sub: `${M(dmg)} M`, color: code === "ad" ? PINK : "#fff" });
    row += rows + (code === "ad" ? 1.2 : 0.35);
  };
  block("ad", b.attackers.ad);
  const allies = Object.entries(b.attackers).filter(([c]) => c !== "ad").sort((x, y) => y[1] - x[1]);
  for (const [c, v] of allies.slice(0, 5)) block(c, v);
  const rest = allies.slice(5);
  block("", rest.reduce((a, [, v]) => a + v, 0), `${rest.length} OTHER COUNTRIES`);
  const mid = (-(row - 1) * ROW_GAP) / 2;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 700);
  return { scene, camera, update: (t) => {
    const k = ease(2, 5.4, t); // Andorra's tanks first; then the camera rises and reveals who is behind
    const L = (a: number, z: number) => a + (z - a) * k;
    camera.position.set(L(21, mid + 115) - t * 0.25, L(3.4, 285), L(7 + LEFT, 0));
    camera.lookAt(L(-3, mid + 14), L(3.4, 0), L(LEFT, 0));
    camera.fov = L(48, 58);
    fog.near = 26 + 600 * ease(1.9, 3.6, t);
    fog.far = 34 + 1500 * ease(1.9, 3.6, t);
    flags.forEach((f, i) => f.wave(t + i * 0.3));
    return marks.map((m, i) => ({ ...m, at: m.at.clone().setZ(L(LEFT, -40)), size: 0, alpha: i === 0 ? ease(0.3, 0.7, t) : ease(4 + i * 0.18, 4.4 + i * 0.18, t) }));
  } };
};

// ---------- 8: night vision ----------
const nightStreet = (): Shot => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#20262a");
  scene.fog = new THREE.Fog("#20262a", 14, 85);
  scene.add(new THREE.HemisphereLight("#aebbc0", "#22282a", 0.75));
  const ir = new THREE.SpotLight("#fff", 60, 70, 0.5, 0.9, 1.1);
  scene.add(ir, ir.target, terrain(0x5a6062));
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const c = house(`n${side}${i}`, "#8d9496", "#4c5254", (i + side) % 3 === 0);
      c.position.copy(onGround(8 + i * 11, side * 9.5, -0.4));
      scene.add(c);
    }
  const squad = [[3.4, -1.7], [5.6, 1.5], [8, -2.1], [10.2, 1.2], [13, -0.8]].map(([x, z]) => {
    const s = soldier("#8d9698", "#a9b2b4", 0.03);
    scene.add(s);
    return { s, x, z };
  });
  const tk = tank("#9aa3a5");
  scene.add(tk);
  const fx = [
    smokeColumn(scene, onGround(44, -5), 1.1, "#4a5052"),
    ...([[34, 4, 1.1, 1.6], [28, -4.5, 2.4, 1.3], [40, 2, 3.4, 2.4]] as const).map(([x, z, t0, s]) => explosion(scene, onGround(x, z, 0.4), t0, s, "#596062")),
    tracers(scene, onGround(47, 3, 2.2), onGround(5, -3.4, 1.7), 0.1, 9, "#ffffff", 9, 80), tracers(scene, onGround(50, -3, 3.5), onGround(8, 3.6, 2.2), 0.5, 9, "#ffffff", 8, 80),
  ];
  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 300);
  return { scene, camera, update: (t) => {
    const x = -1.6 + t * 1.9;
    camera.position.copy(onGround(x, 0.3, 1.85));
    camera.lookAt(x + 20, camera.position.y - 0.4, -0.2);
    ir.position.copy(camera.position);
    ir.target.position.set(x + 20, 0.5, 0);
    squad.forEach(({ s, x: x0, z }, i) => {
      s.position.copy(onGround(x0 + t * 2.15, z));
      s.run(t * 7.2 + i * 2.1);
    });
    place(tk, 24 + t * 1.6, 0.4, 0);
    fx.forEach((f) => f(t));
  } };
};

// ---------- assembly ----------
const Score: React.FC<{ f: number; at: number; y: number; r: Battle["rounds"][0]; unit: string }> = ({ f, at, y, r, unit }) => {
  const s = sp(f, at, 30), a = r.att.points, d = r.def.points;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, opacity: Math.min(1, s), fontFamily: heading, fontWeight: 800, color: "#fff", textShadow: "0 3px 12px #000" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 56 }}>
        <span style={{ color: PINK }}>ANDORRA <span style={{ fontSize: 110, lineHeight: 0.9 }}>{Math.round(a * s)}</span></span>
        <span style={{ fontSize: 40, paddingBottom: 10 }}>{unit}</span>
        <span style={{ color: GOLD }}><span style={{ fontSize: 110, lineHeight: 0.9 }}>{Math.round(d * s)}</span> SPAIN</span>
      </div>
      <div style={{ display: "flex", gap: 6, height: 22, marginTop: 10 }}>
        <div style={{ width: `${50 + ((100 * a) / (a + d) - 50) * s}%`, background: PINK }} />
        <div style={{ flex: 1, background: GOLD }} />
      </div>
    </div>
  );
};
// shared overlay: HUD, grain and a short glitch on entry
const Overlay: React.FC<{ f: number; label: string; children: React.ReactNode; soft?: boolean }> = ({ f, label, children, soft }) => (
  <>
    <Screen f={f} soft={soft} />
    <AbsoluteFill style={{ background: "linear-gradient(#020409c8, transparent 30%, transparent 64%, #020409d0)" }} />
    <Hud f={f} center={PLACE} zoom={0} label={label} right="CASTILE & LEÓN" />
    {children}
    <Glitch f={f} at={[0]} />
  </>
);

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Battlefield t={f / 30} make={thermal("hook")} look="thermal" />
      <Overlay f={f} label="THERMAL CAMERA">
        <Title f={f} at={4} y={230} size={150}>How <Hl>Andorra</Hl></Title>
        <Title f={f} at={26} y={385} size={140}>took<br /><Hl c={GOLD}>half of Spain</Hl></Title>
      </Overlay>
    </AbsoluteFill>
  );
};
const Round1: React.FC = () => {
  const f = useCurrentFrame(), b = useBattle();
  return (
    <AbsoluteFill>
      <Battlefield t={f / 30} make={thermal("round")} look="thermal" />
      {b && (
        <Overlay f={f} label="THERMAL CAMERA">
          <Title f={f} at={4} y={230} size={150}>Round 1</Title>
          <Title f={f} at={16} y={385} size={92}><Hl>Andorra</Hl> wins</Title>
          <Score f={f} at={22} y={1310} r={b.rounds[0]} unit="POINTS" />
          <Typed f={f} at={34} out={999} y={1510} cps={2} lines={[{ t: `${hhmm(b.rounds[0].start)} – ${hhmm(b.rounds[0].end!)} UTC`, c: "#BFE8D2" }, { t: `Total damage: ${M(total(b.rounds[0]))} million` }]} />
        </Overlay>
      )}
    </AbsoluteFill>
  );
};
const Round2: React.FC = () => {
  const f = useCurrentFrame(), b = useBattle();
  return (
    <AbsoluteFill>
      <Battlefield t={f / 30} make={frontLine} look="cinema" exposure={1.7} />
      {b && (
        <Overlay f={f} label="FRONT LINE" soft>
          <Title f={f} at={4} y={230} size={150}>Round 2</Title>
          <Title f={f} at={16} out={84} y={385} size={92}><Hl c={GOLD}>Spain</Hl> strikes back</Title>
          <Title f={f} at={94} y={385} size={104}><Hl c="#FF6B5E">{Math.round(total(b.rounds[1]) / total(b.rounds[0]))}x</Hl> more damage</Title>
          <Score f={f} at={22} y={1310} r={b.rounds[1]} unit="POINTS" />
          <Typed f={f} at={34} out={999} y={1510} cps={2} lines={[{ t: `${num(b.rounds[1].att.hits + b.rounds[1].def.hits)} hits`, c: "#BFE8D2" }, { t: `Total damage: ${M(total(b.rounds[1]))} million` }]} />
        </Overlay>
      )}
    </AbsoluteFill>
  );
};
const Armory: React.FC = () => {
  const f = useCurrentFrame(), b = useBattle();
  const rows: [string, string, number][] = [["rifle", "Rifle", 640], ["tank", "Tank", 1165], ["sniper", "Sniper", 1540]];
  return (
    <AbsoluteFill>
      <Battlefield t={f / 30} make={armory} look="cinema" />
      {b && (
        <Overlay f={f} label="ARMORY">
          <Title f={f} at={4} y={215} size={116}>Weapons of the front</Title>
          {rows.map(([code, name, y], i) => {
            const p = b.weapons[code] / b.weaponSample, s = sp(f, 8 + i * 21, 30);
            return (
              <div key={code} style={{ position: "absolute", top: y, textTransform: "uppercase", left: 70, right: 70, opacity: Math.min(1, s), fontFamily: heading, fontWeight: 800, color: "#fff", fontSize: 64, display: "flex", alignItems: "center", gap: 26, textShadow: "0 3px 12px #000" }}>
                <span style={{ width: 330 }}>{name}</span>
                <div style={{ flex: 1, height: 16, background: "#8FF5CE22" }}><div style={{ width: `${100 * p * s}%`, height: "100%", background: "#8FF5CE" }} /></div>
                <span style={{ color: "#8FF5CE", width: 130, textAlign: "right" }}>{Math.round(100 * p * s)} %</span>
              </div>
            );
          })}
          <Typed f={f} at={70} out={999} y={1680} cps={2.4} lines={[{ t: `Sample: ${b.weaponSample} real hits`, c: "#BFE8D2" }]} />
        </Overlay>
      )}
    </AbsoluteFill>
  );
};
const Column: React.FC = () => {
  const f = useCurrentFrame(), b = useBattle(), d = useGlobe();
  if (!b || !d) return null;
  const all = sum(b.attackers), pct = Math.round((100 * b.attackers.ad) / all), n = Object.keys(b.attackers).length;
  return (
    <AbsoluteFill>
      <Battlefield t={f / 30} make={column(b, d)} look="cinema" exposure={0.8} />
      <Overlay f={f} label="RECON" soft>
        <Title f={f} at={6} out={66} y={230} size={118}>This is<br /><Hl>Andorra's</Hl> army</Title>
        <Title f={f} at={92} out={150} y={215} size={112}>and this is<br /><Hl c={GOLD}>who fights for it</Hl></Title>
        <Title f={f} at={160} y={1370} size={120}>Andorra dealt<br />only <Hl>{pct}%</Hl> of the damage</Title>
        <Typed f={f} at={176} out={999} y={1640} cps={2.4} lines={[{ t: `${n} countries on its side`, c: "#BFE8D2" }, { t: `1 tank = ${M(PER_TANK)} million damage`, c: "#BFE8D2" }]} />
      </Overlay>
    </AbsoluteFill>
  );
};
const Round3: React.FC = () => {
  const f = useCurrentFrame(), b = useBattle();
  return (
    <AbsoluteFill>
      <Battlefield t={f / 30} make={nightStreet} look="night" />
      {b && (
        <Overlay f={f} label="NIGHT VISION">
          <Title f={f} at={4} y={230} size={150}>Round 3</Title>
          <Title f={f} at={16} y={385} size={92}>the one that <Hl c="#FF6B5E">decides it all</Hl></Title>
          <Score f={f} at={26} y={1310} r={b.rounds[2]} unit="POINTS" />
          <Typed f={f} at={40} out={999} y={1510} cps={2} lines={[{ t: `December 22, ${hhmm(b.fetchedAt)} UTC`, c: "#BFE8D2" }, { t: "Battle still ongoing" }]} />
        </Overlay>
      )}
    </AbsoluteFill>
  );
};

// slice [a, b) of the map film
const mapCut = (a: number, b: number) => ({
  C: () => <Sequence from={-a}><MapFilm /></Sequence>,
  frames: b - a,
  cues: BRIEFING_MAP_CUES[0].filter(([t]) => t >= a && t < b).map(([t, s, v]): Cue => [t - a, s, v]),
});
const blasts = (times: number[], v = 0.6): Cue[] => times.flatMap((t, i): Cue[] => [[Math.round(t * 30), i % 2 ? "explosion2" : "explosion", v]]);
const shots = (from: number, to: number, step: number, v = 0.25) => Array.from({ length: Math.floor((to - from) / step) }, (_, i): Cue => [from + i * step, "rifle", v]);
const cut: Cue = [0, "hiss", 0.35];

const SCENES: { C: React.FC; frames: number; cues: Cue[] }[] = [
  { C: Hook, frames: 115, cues: [[0, "engine", 0.3], ...blasts([0.55, 1.5, 2.4, 3.1]), ...shots(6, 110, 22), [26, "impact", 0.8]] },
  mapCut(T.fronts, T.battle),
  mapCut(T.battle, T.end),
  { C: Round1, frames: 125, cues: [cut, [0, "engine", 0.3], ...blasts([0.5, 1.3, 2.1, 2.9, 3.5]), ...shots(6, 120, 20)] },
  { C: Round2, frames: 175, cues: [cut, [2, "impact", 0.7], [0, "engine", 0.4], [90, "engine", 0.4], ...blasts([0.4, 1.2, 2, 2.6, 3.5, 4.2, 4.9], 0.7), ...shots(4, 170, 14, 0.35), [94, "impact", 0.9]] },
  { C: Armory, frames: 135, cues: [cut, ...[8, 29, 50].flatMap((t): Cue[] => [[t, "whoosh", 0.4], [t + 8, "tick", 0.6]])] },
  { C: Column, frames: 250, cues: [cut, [0, "engine", 0.5], [80, "riser", 0.6], [120, "engine", 0.6], [160, "impact", 1], ...Array.from({ length: 8 }, (_, i): Cue => [126 + i * 5, "pop", 0.35])] },
  { C: Round3, frames: 145, cues: [cut, ...blasts([1.1, 2.4, 3.4], 0.6), ...Array.from({ length: 16 }, (_, i): Cue => [i * 9, "step", 0.4]), ...shots(5, 140, 24, 0.3)] },
  mapCut(T.end + 10, T.total),
];
export const BRIEFING_SCENES = SCENES.map(({ C, frames }) => ({ C, frames }));
export const BRIEFING_CUES: Cue[][] = [...SCENES.map((e) => e.cues), [[0, "impact", 0.7]]];
