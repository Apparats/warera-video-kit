// 3D battlefield (three.js) for the "briefing" shots that are not a map.
// Like the globe: everything comes from `t` (scene seconds), nothing accumulates, so frames render in any order.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { font as mono } from "./font";
import { heading } from "./Globe";
import { H, W } from "./theme";

export type Mark = { at: THREE.Vector3; color: string; text?: string; sub?: string; size?: number /* 0 = label only */; alpha?: number }; // on-screen reticle
export type Shot = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; update: (t: number) => Mark[] | void };
export type Look = "thermal" | "night" | "cinema";

const FILTER: Record<Look, string> = {
  thermal: "grayscale(1) contrast(1.25) brightness(1.05)",
  night: "grayscale(1) contrast(1.35) brightness(1.15) sepia(1) hue-rotate(68deg) saturate(3.2)",
  cinema: "contrast(1.12) saturate(1.1)",
};
const BLOOM: Record<Look, number> = { thermal: 0.75, night: 0.9, cinema: 0.55 };

export const Battlefield: React.FC<{ t: number; make: () => Shot; look: Look; exposure?: number }> = ({ t, make, look, exposure = 1 }) => {
  const box = useRef<HTMLDivElement>(null), glow = useRef<HTMLCanvasElement>(null), marks = useRef<HTMLCanvasElement>(null);
  const gl = useRef<THREE.WebGLRenderer | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the set is built once
  const shot = useMemo(make, []);

  useLayoutEffect(() => {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.setSize(W, H);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    box.current!.appendChild(r.domElement);
    gl.current = r;
    return () => {
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
    };
  }, []);

  useLayoutEffect(() => {
    const r = gl.current!, { scene, camera, update } = shot;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const list = update(t) ?? [];
    r.toneMappingExposure = exposure;
    r.render(scene, camera);
    const g = glow.current!.getContext("2d")!; // bloom: same image, bright parts only, blurred
    g.clearRect(0, 0, W / 4, H / 4);
    g.filter = "brightness(0.75) contrast(3) blur(7px)";
    g.drawImage(r.domElement, 0, 0, W / 4, H / 4);
    drawMarks(marks.current!.getContext("2d")!, list, camera);
  });

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: FILTER[look] }}>
        <div ref={box} style={{ position: "absolute" }} />
        <canvas ref={glow} width={W / 4} height={H / 4} style={{ position: "absolute", width: W, height: H, mixBlendMode: "screen", opacity: BLOOM[look] }} />
      </AbsoluteFill>
      <canvas ref={marks} width={W} height={H} style={{ position: "absolute" }} />
    </AbsoluteFill>
  );
};

function drawMarks(g: CanvasRenderingContext2D, list: Mark[], camera: THREE.Camera) {
  g.clearRect(0, 0, W, H);
  for (const m of list) {
    const v = m.at.clone().project(camera);
    if (v.z > 1 || !(m.alpha ?? 1)) continue;
    const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H, s = (m.size ?? 70) / 2;
    g.globalAlpha = m.alpha ?? 1;
    g.strokeStyle = g.fillStyle = m.color;
    g.lineWidth = 4;
    g.shadowColor = "#000";
    g.shadowBlur = 8;
    if (s) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.beginPath();
      g.moveTo(x + i * s, y + j * s * 0.5);
      g.lineTo(x + i * s, y + j * s);
      g.lineTo(x + i * s * 0.5, y + j * s);
      g.stroke();
    }
    g.textAlign = "center";
    g.strokeStyle = "#050A0C";
    const put = (text: string, font: string, dy: number) => {
      g.font = font;
      g.lineWidth = 9;
      g.strokeText(text, x, y + dy);
      g.fillText(text, x, y + dy);
    };
    if (m.text) put(m.text, `800 ${s ? 46 : 40}px ${heading}`, s ? -s - 16 : 0);
    g.fillStyle = "#fff";
    if (m.sub) put(m.sub, `700 ${s ? 26 : 23}px ${mono}`, s ? s + 34 : 27);
  }
  g.globalAlpha = 1;
}

// ---------- helpers ----------
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (a: number, b: number, t: number) => {
  const k = clamp01((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const rnd = (seed: string, a = 0, b = 1) => a + random(seed) * (b - a);
export const mat = (color: number | string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
type Part = [THREE.BufferGeometry, number, number, number, number?, number?, number?];
// merges parts into one mesh: fewer draw calls
const join = (parts: Part[]) =>
  mergeGeometries(parts.map(([g, x, y, z, rx = 0, ry = 0, rz = 0]) => {
    const q = g.index ? g.toNonIndexed() : g;
    return q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  }))!;
const B = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const Cy = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const solid = (g: THREE.BufferGeometry, m: THREE.Material) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};

// ---------- ground ----------
export const groundY = (x: number, z: number) =>
  Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.052) * 1.5 + Math.sin(x * 0.13 + z * 0.09) * 0.45 + Math.sin(x * 0.41) * Math.sin(z * 0.37) * 0.14;
export const terrain = (color: number, size = 320, seg = 200) => {
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new THREE.Color(color), cols: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundY(x, z));
    const k = 0.72 + 0.3 * random(`s${i}`) + 0.22 * Math.sin(x * 0.11) * Math.sin(z * 0.17);
    cols.push(c.r * k, c.g * k, c.b * k);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat("#fff", { vertexColors: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
};

// ---------- units (facing +x; 1 unit = 1 m) ----------
const profile = (pts: [number, number][], depth: number) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }).translate(0, 0, -depth / 2);
};
const TANK = () => {
  const track = (z: number): Part[] => [
    [profile([[-3.3, 0.45], [-2.8, 0.05], [2.7, 0.05], [3.4, 0.6], [3.2, 1], [-3.2, 1]], 0.55), 0, 0, z],
    ...Array.from({ length: 7 }, (_, i): Part => [Cy(0.36, 0.36, 0.66, 12), -2.55 + i * 0.85, 0.4, z, Math.PI / 2]),
  ];
  return {
    hull: join([[profile([[-3.4, 0.9], [-3.2, 1.45], [1.7, 1.5], [3.5, 1.05], [3.1, 0.65], [-3, 0.6]], 2.3), 0, 0, 0], [B(5.6, 0.1, 3.5), -0.3, 1.12, 0], [B(0.9, 0.4, 2), -2.9, 1.6, 0]]),
    tracks: join([...track(1.42), ...track(-1.42)]),
    turret: join([[profile([[-1.7, 0], [-1.8, 0.55], [-0.6, 0.78], [0.9, 0.7], [1.7, 0.3], [1.5, 0]], 1.9), 0, 0, 0], [Cy(0.4, 0.42, 0.22), -0.5, 0.88, 0.45], [B(0.9, 0.45, 2.3), -1.9, 0.3, 0], [Cy(0.02, 0.02, 2.2, 5), -1.8, 1.6, -0.7]]),
    gun: join([[Cy(0.1, 0.12, 4.4), 3.6, 0, 0, 0, 0, Math.PI / 2], [Cy(0.17, 0.17, 0.6), 4, 0, 0, 0, 0, Math.PI / 2], [B(0.7, 0.5, 0.7), 1.5, 0, 0]]),
  };
};
let tankGeo: ReturnType<typeof TANK> | null = null;
export const tank = (color: number | string, hot = 0) => {
  const G = (tankGeo ??= TANK());
  const g = new THREE.Group(), body = mat(color, { metalness: 0.25, emissive: "#fff", emissiveIntensity: hot }), dark = mat("#1c1e1c", { emissive: "#fff", emissiveIntensity: hot * 1.3 });
  const tower = new THREE.Group();
  tower.position.set(-0.2, 1.5, 0);
  const gun = solid(G.gun, body);
  gun.position.y = 0.4;
  tower.add(solid(G.turret, body), gun);
  g.add(solid(G.hull, body), solid(G.tracks, dark), tower);
  return Object.assign(g, { tower, gun });
};
// rests something on the ground, tilted with the slope
export const place = (o: THREE.Object3D, x: number, z: number, yaw: number, len = 3) => {
  const c = Math.cos(yaw), s = -Math.sin(yaw);
  const slope = (groundY(x + c * len, z + s * len) - groundY(x - c * len, z - s * len)) / (2 * len);
  o.position.set(x, groundY(x, z), z);
  o.rotation.set(0, yaw, Math.atan(slope), "YXZ");
};

const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10);
const SOLD = () => ({
  body: join([[cap(0.2, 0.38), 0, 1.16, 0], [B(0.42, 0.44, 0.46), 0.02, 1.2, 0], [B(0.24, 0.5, 0.36), -0.27, 1.22, 0]]),
  head: join([[new THREE.SphereGeometry(0.125, 14, 10), 0.02, 1.62, 0], [new THREE.SphereGeometry(0.17, 14, 8, 0, 7, 0, 1.75), 0, 1.66, 0]]),
  thigh: join([[cap(0.095, 0.32), 0, -0.22, 0]]),
  shin: join([[cap(0.075, 0.32), 0, -0.2, 0], [B(0.28, 0.1, 0.12), 0.06, -0.42, 0]]),
  arms: join([[cap(0.06, 0.3), 0.18, 1.28, 0.22, 0, 0.35, 1.25], [cap(0.06, 0.34), 0.26, 1.27, -0.18, 0, -0.35, 1.35], [B(0.75, 0.09, 0.05), 0.5, 1.33, 0.02], [B(0.06, 0.2, 0.05), 0.42, 1.21, 0.02], [B(0.2, 0.06, 0.06), 0.42, 1.42, 0.02]]),
});
let soldGeo: ReturnType<typeof SOLD> | null = null;
export const soldier = (color: number | string, helmet: number | string = color, hot = 0) => {
  const G = (soldGeo ??= SOLD());
  const g = new THREE.Group(), o = { emissive: "#fff", emissiveIntensity: hot };
  const m = mat(color, o), hm = mat(helmet, o), torso = new THREE.Group();
  torso.add(solid(G.body, m), solid(G.head, hm), solid(G.arms, m));
  const legs = [0.11, -0.11].map((z) => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(0, 0.92, z);
    knee.position.y = -0.44;
    knee.add(solid(G.shin, m));
    hip.add(solid(G.thigh, m), knee);
    g.add(hip);
    return { hip, knee };
  });
  g.add(torso);
  // poses: run with a continuous phase, or kneel
  const run = (phase: number) => {
    legs.forEach(({ hip, knee }, i) => {
      const a = phase + i * Math.PI;
      hip.rotation.z = Math.sin(a) * 0.75;
      knee.rotation.z = -0.25 - Math.max(0, Math.cos(a)) * 1.1;
    });
    torso.rotation.z = -0.22;
    torso.position.y = Math.abs(Math.sin(phase)) * 0.05;
  };
  const kneel = () => {
    legs[0].hip.rotation.z = 1.45;
    legs[0].knee.rotation.z = -1.45;
    legs[1].hip.rotation.z = -0.1;
    legs[1].knee.rotation.z = -1.5;
    torso.rotation.z = -0.05;
    legs.forEach((l) => (l.hip.position.y = 0.52));
    torso.position.y = -0.4;
  };
  return Object.assign(g, { run, kneel });
};

// ---------- scenery ----------
export const house = (seed: string, wall: number | string, roof: number | string, ruin = false) => {
  const g = new THREE.Group(), w = rnd(seed + "w", 6, 10), d = rnd(seed + "d", 5, 7), h = rnd(seed + "h", 3.5, 6);
  const wm = mat(wall), dark = mat("#0b0c0d");
  if (ruin) {
    // broken walls: columns of different heights
    const parts: Part[] = [];
    for (const [ax, len, at] of [[0, w, d / 2], [0, w, -d / 2], [1, d, w / 2], [1, d, -w / 2]] as const)
      for (let i = 0; i < len; i += 0.9) {
        const k = h * rnd(`${seed}${ax}${at}${i}`, 0.25, 1);
        parts.push(ax ? [B(0.4, k, 0.92), at, k / 2, i - len / 2 + 0.45] : [B(0.92, k, 0.4), i - len / 2 + 0.45, k / 2, at]);
      }
    for (let i = 0; i < 14; i++) parts.push([B(rnd(seed + "a" + i, 0.3, 1.1), 0.4, rnd(seed + "b" + i, 0.3, 1)), rnd(seed + "x" + i, -w, w) * 0.7, 0.15, rnd(seed + "z" + i, -d, d) * 0.8, 0, i, 0.2]);
    g.add(solid(join(parts), wm));
    return g;
  }
  g.add(solid(join([[B(w, h, d), 0, h / 2, 0]]), wm));
  g.add(solid(join([[profile([[-d / 2 - 0.4, 0], [0, 2.2], [d / 2 + 0.4, 0]], w + 0.6), 0, h, 0, 0, Math.PI / 2]]), mat(roof)));
  const holes: Part[] = [];
  for (const z of [d / 2 + 0.01, -d / 2 - 0.01]) for (let x = -w / 2 + 1.3; x < w / 2 - 0.8; x += 1.9) holes.push([B(0.8, 1.1, 0.06), x, h * 0.62, z]);
  g.add(solid(join(holes), dark));
  return g;
};
export const church = (wall: number | string, roof: number | string) => {
  const g = new THREE.Group();
  g.add(solid(join([[B(16, 8, 8), 0, 4, 0], [B(5, 17, 5), -10, 8.5, 0], [B(5.6, 0.5, 5.6), -10, 13, 0]]), mat(wall)));
  g.add(solid(join([[profile([[-4.6, 0], [0, 3.4], [4.6, 0]], 16.6), 0, 8, 0, 0, Math.PI / 2], [new THREE.ConeGeometry(3.9, 6, 4), -10, 20, 0, 0, Math.PI / 4]]), mat(roof)));
  g.add(solid(join([[B(1.4, 2.6, 5.2), -10, 14.9, 0], [B(5.2, 2.6, 1.4), -10, 14.9, 0]]), mat("#08090a")));
  return g;
};
// instanced forest: [x, z] points
export const trees = (pts: [number, number][], color: number | string) => {
  const geo = join([[Cy(0.14, 0.2, 1.4, 6), 0, 0.7, 0], [new THREE.ConeGeometry(1.5, 2.6, 8), 0, 2.2, 0], [new THREE.ConeGeometry(1.15, 2.3, 8), 0, 3.5, 0], [new THREE.ConeGeometry(0.75, 1.9, 8), 0, 4.8, 0]]);
  const m = new THREE.InstancedMesh(geo, mat(color), pts.length), o = new THREE.Object3D();
  pts.forEach(([x, z], i) => {
    o.position.set(x, groundY(x, z) - 0.1, z);
    o.rotation.y = i;
    o.scale.setScalar(rnd("tr" + i, 0.75, 1.5));
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = m.receiveShadow = true;
  return m;
};

// ---------- effects ----------
let puffTex: THREE.Texture | null = null;
const puff = () => {
  if (puffTex) return puffTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 26; i++) {
    const a = rnd("pa" + i, 0, 7), d = rnd("pd" + i, 0, 30), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = rnd("pr" + i, 14, 32);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.22)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }
  return (puffTex = new THREE.CanvasTexture(c));
};
const sprite = (color: THREE.ColorRepresentation, add = false) =>
  new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add }));

// explosion: fireball, sparks and smoke. Returns its time function.
export const explosion = (scene: THREE.Object3D, at: THREE.Vector3, t0: number, size = 1, smoke: THREE.ColorRepresentation = "#2b2724") => {
  const id = `${at.x}${at.z}${t0}`, g = new THREE.Group();
  g.position.copy(at);
  scene.add(g);
  const fire = Array.from({ length: 12 }, (_, i) => sprite(["#FFF2C0", "#FFB347", "#FF6A1F"][i % 3], true));
  const dark = Array.from({ length: 12 }, () => sprite(smoke));
  const bits = Array.from({ length: 22 }, () => new THREE.Mesh(B(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: "#FFC06A" })));
  g.add(...dark, ...fire, ...bits);
  return (t: number) => {
    const a = t - t0;
    g.visible = a >= 0 && a < 7;
    if (!g.visible) return;
    const grow = 1 - Math.exp(-a * 6);
    fire.forEach((s, i) => {
      const an = i * 2.4, r = rnd(id + "f" + i, 0.2, 1.5) * size * grow;
      s.position.set(Math.cos(an) * r, rnd(id + "y" + i, 0.3, 2) * size * grow + a, Math.sin(an) * r);
      s.scale.setScalar(size * (1.2 + 3.4 * grow));
      s.material.opacity = 0.75 * clamp01(1 - a / rnd(id + "l" + i, 0.45, 1));
    });
    dark.forEach((s, i) => {
      const an = i * 1.9, r = size * (0.4 + rnd(id + "d" + i, 0, 1) * (0.8 + a * 0.35));
      s.position.set(Math.cos(an) * r + a * 0.5, size * (0.6 + i * 0.35 * Math.min(2.4, a)) + a * 0.6, Math.sin(an) * r);
      s.scale.setScalar(size * (1.5 + grow * 2.4 + a * 0.8));
      s.material.rotation = i + a * 0.12;
      s.material.opacity = 0.62 * clamp01((a - 0.06) * 6) * clamp01((7 - a) / 5);
    });
    bits.forEach((m, i) => {
      const an = i * 2.1, v = rnd(id + "v" + i, 4, 13) * Math.sqrt(size), up = rnd(id + "u" + i, 6, 15) * Math.sqrt(size);
      m.position.set(Math.cos(an) * v * a, up * a - 9.8 * a * a, Math.sin(an) * v * a);
      m.visible = m.position.y > -0.5 && a < 2;
    });
  };
};
// steady smoke column, already burning
export const smokeColumn = (scene: THREE.Object3D, at: THREE.Vector3, size = 1, color: THREE.ColorRepresentation = "#1c1a1a", burning = true) => {
  const id = `h${at.x}${at.z}`, n = 22, g = new THREE.Group();
  g.position.copy(at);
  scene.add(g);
  const s = Array.from({ length: n }, () => sprite(color)), f = Array.from({ length: burning ? 6 : 0 }, (_, i) => sprite(i % 2 ? "#FF7A24" : "#FFC45A", true));
  g.add(...s, ...f);
  return (t: number) => {
    s.forEach((q, i) => {
      const k = (i / n + t * 0.05) % 1;
      q.position.set((k * 7 + Math.sin(i * 3) * 0.8) * size, k * 22 * size, Math.cos(i * 5) * size);
      q.scale.setScalar(size * (2 + k * 9));
      q.material.rotation = i + t * 0.1;
      q.material.opacity = 0.55 * Math.min(1, k * 8) * (1 - k);
    });
    f.forEach((q, i) => {
      const k = (t * 1.1 + rnd(id + i)) % 1;
      q.position.set(Math.sin(i * 4) * size * 0.7, k * 2.4 * size, Math.cos(i * 4) * size * 0.5);
      q.scale.setScalar(size * 2.3 * (1 - k * 0.6));
      q.material.opacity = 0.6 * (1 - k) * Math.min(1, k * 6);
    });
  };
};
// tracers: bursts from a → b during [t0, t1]
export const tracers = (scene: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, t0: number, t1: number, color: string, rate = 8, speed = 90) => {
  const D = a.distanceTo(b), n = Math.ceil((D / speed) * rate) + 1, dir = b.clone().sub(a).normalize();
  const m = Array.from({ length: n }, () => {
    const q = new THREE.Mesh(Cy(0.045, 0.045, 3.4, 5), new THREE.MeshBasicMaterial({ color, fog: false }));
    q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    scene.add(q);
    return q;
  });
  const flash = sprite("#FFE6A0", true);
  flash.position.copy(a);
  scene.add(flash);
  return (t: number) => {
    const first = Math.floor((t - t0) * rate);
    m.forEach((q, i) => {
      const k = first - i, born = t0 + k / rate, d = (t - born) * speed;
      const burst = random(`${a.x}${a.z}${Math.floor(k / 5)}`) > 0.35; // fires in bursts
      q.visible = k >= 0 && born < t1 && d > 2 && d < D && burst;
      const w = 1.2 * Math.sin(k * 7.3);
      q.position.copy(a).addScaledVector(dir, d);
      q.position.y += (w * d) / D;
      q.position.z += (1.4 * Math.cos(k * 5.1) * d) / D;
    });
    flash.scale.setScalar(1.3);
    flash.material.opacity = t > t0 && t < t1 && random(`${a.x}${a.z}${Math.floor(first / 5)}`) > 0.35 ? 0.9 * (1 - (((t - t0) * rate) % 1)) : 0;
  };
};
// waving flag from the game sprite
export const flag = (tex: THREE.Texture, w = 2.4) => {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, w * 0.66, 14, 4).translate(w / 2, 0, 0), base = geo.attributes.position.clone();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, roughness: 1 }));
  const pole = solid(Cy(0.04, 0.05, w * 1.6, 6), mat("#888"));
  pole.position.y = -w * 0.4;
  g.add(cloth, pole);
  return Object.assign(g, {
    wave: (t: number) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(base.getX(i) * 2.6 - t * 7) * 0.11 * (base.getX(i) / w) * w);
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  });
};
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const onGround = (x: number, z: number, up = 0) => V(x, groundY(x, z) + up, z);
