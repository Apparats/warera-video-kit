// WarEra globe map for videos: same engine (MapLibre), data and colours as the game.
// Everything depends only on props (derived from the frame), so Remotion can render frames in any order.
// Data: public/globe/ (tools/globe.mjs). A canvas on top draws arcs, rings, icons and atmosphere in true 3D.
import maplibregl, { type Map as MlMap } from "maplibre-gl";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, random, staticFile, useCurrentFrame } from "remotion";
import { feature, mesh } from "topojson-client";
import { font as mono } from "./font";
import { mix } from "./kit";
import { H, W } from "./theme";

type LngLat = [number, number];
export const DIR = "globe"; // folder in public/ holding this story's snapshot
export type Battle = { type: string; att: Side; def: Side; createdAt: string };
type Side = { country: string; region: string | null; won: number; damages: number; points: number };
export type Data = {
  updatedAt: string;
  countries: Record<string, { name: string; scheme: string; accent: "light" | "normal" | "dark" }>;
  regions: Record<string, { name: string; owner: string; initial: string; pos: LngLat; capital: boolean; since: string | null }>;
  battles: Battle[];
};

export type Cam = { center: LngLat; zoom: number; pitch?: number; bearing?: number }; // zoom 1.5 = whole globe
export type Lift = { code: string; color: string; h: number; glow?: number }; // raised region; h in km (0 = outline only)
export type Arc = { from: LngLat; to: LngLat; p: number; color: string; width?: number; shells?: number; h0?: number; h1?: number; alpha?: number };
export type Ring = { at: LngLat; p: number; color: string; km: number; h?: number }; // impact wave, p 0→1
export type Pin = { at: LngLat; icon: string; size: number; h?: number }; // icon = name in sprite.json; size in video px
export type Tag = { at: LngLat; text: string; size: number; color: string; h?: number; alpha?: number };

// Target reticle: closing brackets + leader line to a data label. p 0→1; dx/dy = label offset (px)
export type Target = { at: LngLat; p: number; color: string; lines: string[]; dx: number; dy: number; size?: number; h?: number; alpha?: number };

// ---------- data ----------
let cache: Promise<{ data: Data; topo: never; pal: Record<string, string>; sheet: Record<string, { x: number; y: number; width: number; height: number }>; sprite: HTMLImageElement }> | null = null;
const load = () =>
  (cache ??= (async () => {
    const j = (f: string) => fetch(staticFile(`${DIR}/${f}`)).then((r) => r.json());
    const sprite = new Image();
    sprite.src = staticFile(`${DIR}/sprite.png`);
    const [data, topo, pal, sheet] = await Promise.all([j("data.json"), j("map.json"), j("palette.json"), j("sprite.json"), sprite.decode()]);
    return { data, topo, pal, sheet, sprite } as never;
  })());
type Loaded = Awaited<ReturnType<typeof load>>;

export const useGlobe = () => {
  const [d, set] = useState<Loaded | null>(null);
  const [handle] = useState(() => delayRender("globe data"));
  useEffect(() => {
    load().then((v) => (set(v), continueRender(handle)), cancelRender);
  }, [handle]);
  return d;
};

// Country colour: the same shade (scheme + accent) the game map uses.
const ACCENT = { light: 675, normal: 725, dark: 775 };
export const tone = (d: Loaded, country: string, off = 25) => {
  const c = d.data.countries[country];
  return (c && d.pal[c.scheme + (ACCENT[c.accent] + off)]) ?? d.pal.gray500;
};

const ES = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string, fallback: string) => {
  try {
    return ES.of(code === "uk" ? "GB" : code.toUpperCase()) ?? fallback;
  } catch {
    return fallback; // game-only countries without an ISO code
  }
};

// ---------- 3D: [lng, lat, km] → pixels, using the map's own matrix ----------
const EARTH = 6371.0088;
const RAD = Math.PI / 180;
type V3 = [number, number, number];
const unit = ([lng, lat]: LngLat): V3 => [Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lng * RAD)];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const projector = (map: MlMap) => {
  const m = map.transform.getProjectionDataForCustomLayer(true).mainMatrix as unknown as number[];
  const row = (r: number, p: V3) => m[r] * p[0] + m[r + 4] * p[1] + m[r + 8] * p[2] + m[r + 12];
  // The camera is the point where x, y and w are 0: three planes → Cramer's rule.
  const rows = [0, 1, 3].map((r) => [m[r], m[r + 4], m[r + 8], -m[r + 12]]);
  const det = (c: number[]) => {
    const [a, b, d] = rows.map((q) => c.map((i) => q[i]));
    return a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0]);
  };
  const D = det([0, 1, 2]);
  const eye: V3 = [det([3, 1, 2]) / D, det([0, 3, 2]) / D, det([0, 1, 3]) / D];
  const xy = (p: V3): [number, number] => {
    const w = row(3, p);
    return [(row(0, p) / w / 2 + 0.5) * W, (0.5 - row(1, p) / w / 2) * H];
  };
  // does the planet block the camera → point segment?
  const hidden = (p: V3) => {
    const d: V3 = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
    const a = dot(d, d), b = dot(eye, d), c = dot(eye, eye) - 0.9995;
    const q = b * b - a * c;
    if (q <= 0) return false;
    const t = (-b - Math.sqrt(q)) / a;
    return t > 0 && t < 0.9999;
  };
  return { xy, hidden, eye };
};

const slerp = (a: V3, b: V3, t: number): V3 => {
  const o = Math.acos(Math.min(1, dot(a, b)));
  if (o < 1e-6) return a;
  const s = Math.sin(o), x = Math.sin((1 - t) * o) / s, y = Math.sin(t * o) / s;
  return [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
};
const arcPoint = (a: Arc, t: number): V3 => {
  const A = unit(a.from), B = unit(a.to);
  const ang = Math.acos(Math.min(1, dot(A, B)));
  const km = (a.h0 ?? 0) * (1 - t) + (a.h1 ?? 0) * t;
  return mul(slerp(A, B, t), 1 + km / EARTH + Math.sin(Math.PI * t) * Math.max(0.012, ang * 0.32));
};

// ---------- component ----------
type Props = {
  d: Loaded;
  cam: Cam;
  owners?: Record<string, string>; // region → country used to paint the ground (fixed for the whole video)
  lifts?: Lift[];
  arcs?: Arc[];
  rings?: Ring[];
  pins?: Pin[];
  tags?: Tag[];
  labels?: number; // country name opacity
  mute?: number; // 0 = game colours, 1 = satellite grey (fixed for the whole video)
  grid?: number; // grid opacity
  targets?: Target[];
  reveal?: number; // 0 = dark planet, 1 = painted
};

export const Globe: React.FC<Props> = (props) => {
  const { d, cam, owners, lifts = [], labels = 1, reveal = 1, mute = 0 } = props;
  const frame = useCurrentFrame();
  const box = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [map, setMap] = useState<MlMap | null>(null);
  const [boot] = useState(() => delayRender("globe map", { timeoutInMilliseconds: 60000 }));
  const outlines = useRef(new Map<string, LngLat[][]>());

  useEffect(() => {
    const { topo, data, pal } = d;
    const t = topo as never as Parameters<typeof mesh>[0] & { objects: Record<string, never> };
    const own = (g: unknown) => {
      const code = (g as { properties: { code: string } }).properties.code;
      return owners?.[code] ?? data.regions[code]?.owner;
    };
    const regions = feature(t, t.objects.regions) as unknown as GeoJSON.FeatureCollection<GeoJSON.MultiPolygon | GeoJSON.Polygon, { code: string; color: string }>;
    for (const f of regions.features) {
      f.properties.color = mix(tone(d, own(f)!), "#46524C", mute);
      outlines.current.set(f.properties.code, f.geometry.type === "Polygon" ? f.geometry.coordinates as LngLat[][] : (f.geometry.coordinates.flat() as LngLat[][]));
    }
    const names = feature({ type: "Topology", objects: {}, arcs: [] } as never, t.objects.countryLabels) as unknown as GeoJSON.FeatureCollection<GeoJSON.Point, Record<string, string>>;
    for (const f of names.features) {
      f.properties.text = countryName(f.properties.countryCode, f.properties.countryName).toUpperCase().replace(/’/g, "'");
      f.properties.color = pal[f.properties.scheme + "Text"] ?? "#fff";
    }
    const line = (filter: (a: unknown, b: unknown) => boolean) => ({ type: "Feature", properties: {}, geometry: mesh(t, t.objects.regions, filter as never) }) as never;
    const src = (data: unknown, extra = {}) => ({ type: "geojson" as const, data: data as never, tolerance: 0.2, ...extra });
    const lw = (w: number) => ["interpolate", ["exponential", 1.3], ["zoom"], 1, w / 5, 8, w] as never;
    const join = { "line-join": "round", "line-cap": "round" } as const;

    const dem = `${new URL(staticFile(`${DIR}/dem/`), location.href)}{z}/{x}/{y}.png`;
    const shade = (k: number) => ({ "hillshade-exaggeration": k, "hillshade-shadow-color": "#02060a", "hillshade-highlight-color": "#e8f4ea", "hillshade-accent-color": "#0a1410", "hillshade-illumination-anchor": "map" as const });
    const m = new maplibregl.Map({
      container: box.current!,
      interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 2, maxPitch: 80,
      canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
      style: {
        version: 8,
        projection: { type: "globe" },
        light: { anchor: "map", position: [1.4, 215, 35], intensity: 0.45, color: "#ffffff" },
        glyphs: `${new URL(staticFile(`${DIR}/font/`), location.href)}{fontstack}/{range}.pbf`,
        sources: {
          regions: src(regions, { promoteId: "code" }),
          inner: src(line((a, b) => a !== b && own(a) === own(b))),
          border: src(line((a, b) => a !== b && own(a) !== own(b))),
          coast: src(line((a, b) => a === b)),
          names: src(names),
          // real terrain (tools/globe-dem.mjs): low-res world + detail in the story area (change `bounds` for another area)
          dem: { type: "raster-dem", tiles: [dem], tileSize: 256, maxzoom: 4, encoding: "terrarium" },
          demArea: { type: "raster-dem", tiles: [dem], tileSize: 256, minzoom: 5, maxzoom: 7, bounds: [-11.9, 34.1, 9.9, 47.9], encoding: "terrarium" },
        },
        layers: [
          { id: "sea", type: "background", paint: { "background-color": mix(pal.blue900, "#0B1719", mute) } },
          { id: "shore", type: "line", source: "coast", layout: join, paint: { "line-color": pal.blue500, "line-width": lw(34), "line-blur": lw(30), "line-opacity": 0.35 } },
          { id: "land", type: "fill", source: "regions", paint: { "fill-color": ["get", "color"], "fill-antialias": false } },
          { id: "relief", type: "hillshade", source: "dem", paint: shade(0.45) },
          { id: "reliefArea", type: "hillshade", source: "demArea", paint: shade(0.6) },
          { id: "inner", type: "line", source: "inner", layout: join, paint: { "line-color": "#000", "line-opacity": 0.28, "line-width": lw(2.4) } },
          { id: "border", type: "line", source: "border", layout: join, paint: { "line-color": pal.gray950, "line-width": lw(6) } },
          { id: "coast", type: "line", source: "coast", layout: join, paint: { "line-color": pal.gray950, "line-width": lw(4) } },
          {
            id: "lift", type: "fill-extrusion", source: "regions", filter: ["in", ["get", "code"], ["literal", []]],
            paint: {
              "fill-extrusion-color": ["to-color", ["feature-state", "c"], "#000"],
              "fill-extrusion-height": ["number", ["feature-state", "h"], 0],
              "fill-extrusion-opacity": 0.55, // lets the terrain show through,
            },
          },
          {
            id: "names", type: "symbol", source: "names",
            layout: {
              "text-field": ["get", "text"], "text-font": ["Saira Bold Condensed"], "text-size": ["interpolate", ["linear"], ["zoom"], 1, ["*", 0.62, ["get", "textSize"]], 5, ["*", 1.2, ["get", "textSize"]]],
              "symbol-sort-key": ["-", 0, ["get", "textSize"]], "text-max-width": 7, "text-line-height": 0.9, "text-letter-spacing": 0.04,
            },
            paint: { "text-color": ["get", "color"], "text-halo-color": pal.gray950, "text-halo-width": 1.2 },
          },
        ],
      },
    });
    m.on("error", (e) => cancelRender(e.error));
    m.once("idle", () => setMap(m)); // `boot` is released after the first draw, otherwise Remotion captures too early
    return () => m.remove();
    // the map is created once; starting owners don't change during the video
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  useLayoutEffect(() => {
    if (!map) return;
    const wait = delayRender(`globe, frame ${frame}`, { timeoutInMilliseconds: 60000 });
    let live = true;
    // MapLibre resizes the planet with latitude; this keeps it constant.
    map.jumpTo({ center: cam.center, zoom: cam.zoom + Math.log2(Math.cos(cam.center[1] * RAD)), pitch: cam.pitch ?? 0, bearing: cam.bearing ?? 0 });
    const filter = ["in", ["get", "code"], ["literal", lifts.filter((l) => l.h > 0).map((l) => l.code).sort()]] as never;
    if (JSON.stringify(map.getFilter("lift")) !== JSON.stringify(filter)) map.setFilter("lift", filter);
    for (const l of lifts) map.setFeatureState({ source: "regions", id: l.code }, { c: l.color, h: l.h * 1000 });
    map.setPaintProperty("names", "text-opacity", labels);
    const done = () => {
      if (live) draw(map, under.current!, over.current!, props, outlines.current, frame);
      continueRender(wait);
      continueRender(boot);
    };
    map.once("idle", done);
    map.triggerRepaint();
    return () => {
      live = false;
      map.off("idle", done);
      continueRender(wait);
    };
  });

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #0B1E3C, #050A16 55%, #020409)" }}>
      <canvas ref={under} width={W} height={H} style={{ position: "absolute" }} />
      {/* the map lives at 540x960 with pixelRatio 2: same zooms and text sizes as the game on a phone */}
      <div style={{ position: "absolute", width: W / 2, height: H / 2, transform: "scale(2)", transformOrigin: "0 0", filter: `brightness(${0.12 + 0.98 * reveal}) saturate(${1.18 * reveal})` }}>
        <div ref={box} style={{ width: "100%", height: "100%" }} />
      </div>
      <canvas ref={over} width={W} height={H} style={{ position: "absolute" }} />
    </AbsoluteFill>
  );
};

function draw(map: MlMap, under: HTMLCanvasElement, over: HTMLCanvasElement, p: Props, outlines: Map<string, LngLat[][]>, frame: number) {
  const { xy, hidden, eye } = projector(map);
  const u = under.getContext("2d")!, g = over.getContext("2d")!;
  u.clearRect(0, 0, W, H);
  g.clearRect(0, 0, W, H);

  // --- stars (drift slightly with the camera) and planet halo
  for (let i = 0; i < 260; i++) {
    const x = (((random(`x${i}`) * 1.4 - p.cam.center[0] / 260) % 1.2) + 1.2) % 1.2;
    u.globalAlpha = (0.25 + 0.6 * random(`a${i}`)) * (0.75 + 0.25 * Math.sin(frame * 0.12 + i));
    u.fillStyle = i % 7 ? "#fff" : "#9FD0FF";
    u.beginPath();
    u.arc(x * W - 60, random(`y${i}`) * H, 0.8 + 1.8 * random(`r${i}`) ** 3, 0, 7);
    u.fill();
  }
  u.globalAlpha = 1;
  // Horizon: the circle where the line of sight touches the sphere, projected (works at any pitch).
  const D = Math.hypot(...eye), n = mul(eye, 1 / D);
  const e1: V3 = Math.abs(n[1]) < 0.99 ? [n[2], 0, -n[0]] : [1, 0, 0];
  const l1 = Math.hypot(...e1), a1 = mul(e1, 1 / l1);
  const a2: V3 = [n[1] * a1[2] - n[2] * a1[1], n[2] * a1[0] - n[0] * a1[2], n[0] * a1[1] - n[1] * a1[0]];
  const limb = () => {
    const path = new Path2D(), r = Math.sqrt(1 - 1 / (D * D));
    for (let i = 0; i <= 180; i++) {
      const c = Math.cos((i / 90) * Math.PI) * r, s = Math.sin((i / 90) * Math.PI) * r;
      path.lineTo(...xy([n[0] / D + a1[0] * c + a2[0] * s, n[1] / D + a1[1] * c + a2[1] * s, n[2] / D + a1[2] * c + a2[2] * s]));
    }
    return path;
  };
  const edge = limb();
  for (const [blur, alpha] of [[170, 0.9], [70, 0.9], [22, 1]]) {
    u.shadowBlur = blur;
    u.shadowColor = `rgba(70,150,255,${alpha})`;
    u.fillStyle = "#0A1B38";
    u.fill(edge);
  }
  u.shadowBlur = 0;
  // inner rim: atmosphere light over the planet
  g.save();
  g.clip(edge);
  for (const [w, a] of [[150, 0.1], [80, 0.14], [34, 0.22], [8, 0.5]]) {
    g.strokeStyle = `rgba(120,190,255,${a})`;
    g.lineWidth = w;
    g.filter = `blur(${w / 4}px)`;
    g.stroke(edge);
  }
  g.restore();

  const glow = (color: string, blur: number) => ((g.shadowColor = color), (g.shadowBlur = blur));
  // 3D line that breaks where the planet hides it
  const poly = (pts: V3[]) => {
    g.beginPath();
    let pen = false;
    for (const q of pts) {
      if (hidden(q)) pen = false;
      else if (pen) g.lineTo(...xy(q));
      else {
        g.moveTo(...xy(q));
        pen = true;
      }
    }
    g.stroke();
  };
  g.lineJoin = g.lineCap = "round";

  // --- grid: 10° from afar, 2° up close
  if (p.grid) {
    const near = p.cam.zoom > 3.6, st = near ? 2 : 10, [cx, cy] = p.cam.center, span = near ? 26 : 90;
    const snap = (v: number) => Math.round(v / st) * st;
    g.globalAlpha = p.grid;
    g.strokeStyle = "#BFE8D2";
    g.lineWidth = 1.2;
    for (let k = -span; k <= span; k += st) {
      const lat = snap(cy) + k, lng = snap(cx) + k;
      if (Math.abs(lat) < 85) poly(Array.from({ length: 81 }, (_, i) => unit([cx - span + (i * span) / 40, lat])));
      poly(Array.from({ length: 81 }, (_, i) => unit([lng, Math.max(-84, Math.min(84, cy - span + (i * span) / 40))])));
    }
  }

  // --- glowing outline on top of each raised region
  for (const l of p.lifts ?? []) {
    if (!l.glow) continue;
    g.globalAlpha = Math.min(1, l.glow);
    g.strokeStyle = "#fff";
    g.lineWidth = 2.5;
    glow(l.color, 18);
    for (const ring of outlines.get(l.code) ?? []) {
      const out: V3[] = [];
      let last: LngLat | null = null;
      ring.forEach((q, i) => {
        if (last && i < ring.length - 1 && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.04) return;
        out.push(mul(unit(q), 1 + l.h / EARTH));
        last = q;
      });
      if (out.length > 8) poly(out);
    }
  }

  // --- impact waves
  for (const r of p.rings ?? []) {
    if (r.p <= 0 || r.p >= 1) continue;
    const [lng, lat] = r.at, rad = (r.km * r.p) / 111;
    g.globalAlpha = (1 - r.p) ** 1.3;
    g.strokeStyle = r.color;
    g.lineWidth = 3 + 9 * (1 - r.p);
    glow(r.color, 24);
    poly(Array.from({ length: 61 }, (_, i) => mul(unit([lng + (Math.cos((i / 30) * Math.PI) * rad) / Math.cos(lat * RAD), lat + Math.sin((i / 30) * Math.PI) * rad]), 1 + (r.h ?? 0) / EARTH)));
  }

  // --- attack arcs: WarEra-style dotted line + shells
  for (const a of p.arcs ?? []) {
    if (a.p <= 0) continue;
    const w = a.width ?? 5, N = 64;
    const pts = Array.from({ length: Math.ceil(N * a.p) + 1 }, (_, i) => arcPoint(a, Math.min(a.p, i / N)));
    g.globalAlpha = 0.35 * (a.alpha ?? 1);
    g.strokeStyle = a.color;
    g.lineWidth = w * 2.4;
    glow(a.color, 26);
    poly(pts);
    g.globalAlpha = a.alpha ?? 1;
    g.strokeStyle = "#fff";
    g.lineWidth = w;
    g.setLineDash([w * 2.2, w * 2.4]);
    g.lineDashOffset = -frame * w * 0.45;
    glow(a.color, 12);
    poly(pts);
    g.setLineDash([]);
    const heads = a.p < 1 ? [a.p] : Array.from({ length: a.shells ?? 0 }, (_, i) => (frame / 26 + i / (a.shells ?? 1)) % 1);
    for (const t of heads) {
      for (let k = 0; k < 7; k++) {
        const q = arcPoint(a, Math.max(0, t - k * 0.02));
        if (hidden(q)) continue;
        g.globalAlpha = (1 - k / 7) * (a.alpha ?? 1);
        g.fillStyle = k ? a.color : "#fff";
        glow(a.color, 30);
        g.beginPath();
        g.arc(...xy(q), w * (1.7 - k * 0.18), 0, 7);
        g.fill();
      }
    }
  }
  g.shadowBlur = 0;

  // --- game icons and labels, always facing the camera
  for (const q of p.pins ?? []) {
    const at = mul(unit(q.at), 1 + (q.h ?? 0) / EARTH), s = p.d.sheet[q.icon];
    if (!s || q.size <= 0 || hidden(at)) continue;
    const [x, y] = xy(at);
    g.globalAlpha = 1;
    glow("#000", 14);
    g.drawImage(p.d.sprite, s.x, s.y, s.width, s.height, x - q.size / 2, y - q.size / 2, q.size, (q.size * s.height) / s.width);
  }
  g.textAlign = "center";
  for (const q of p.tags ?? []) {
    const at = mul(unit(q.at), 1 + (q.h ?? 0) / EARTH);
    if (!q.alpha || hidden(at)) continue;
    const [x, y] = xy(at);
    g.globalAlpha = q.alpha;
    g.font = `700 ${q.size}px ${heading}`;
    g.lineWidth = q.size / 5;
    g.strokeStyle = "#070B12";
    glow("#000", 10);
    g.strokeText(q.text, x, y);
    g.shadowBlur = 0;
    g.fillStyle = q.color;
    g.fillText(q.text, x, y);
  }

  // --- reticles
  g.textAlign = "left";
  for (const q of p.targets ?? []) {
    const at = mul(unit(q.at), 1 + (q.h ?? 0) / EARTH);
    if (q.p <= 0 || hidden(at)) continue;
    const [x, y] = xy(at), s = ((q.size ?? 60) / 2) * (1 + 3 * (1 - Math.min(1, q.p * 2.5)) ** 2), c = s * 0.45;
    g.globalAlpha = Math.min(1, q.p * 4) * (q.alpha ?? 1);
    g.strokeStyle = g.fillStyle = q.color;
    g.lineWidth = 4;
    glow("#000", 10);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.beginPath();
      g.moveTo(x + i * s, y + j * (s - c));
      g.lineTo(x + i * s, y + j * s);
      g.lineTo(x + i * (s - c), y + j * s);
      g.stroke();
    }
    g.fillRect(x - 3, y - 3, 6, 6);
    const t = Math.min(1, Math.max(0, (q.p - 0.35) / 0.25));
    if (!t) continue;
    const sx = Math.sign(q.dx), ex = x + q.dx, ey = y + q.dy;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x + sx * s, y + Math.sign(q.dy) * s);
    g.lineTo(x + sx * s + (ex - x - sx * s) * t, y + Math.sign(q.dy) * s + (ey - y - Math.sign(q.dy) * s) * t);
    if (t === 1) g.lineTo(ex + sx * 190, ey);
    g.stroke();
    if (t < 1) continue;
    g.textAlign = sx > 0 ? "left" : "right";
    const chars = Math.round(((q.p - 0.6) / 0.4) * q.lines.join("").length);
    let used = 0;
    q.lines.forEach((l, i) => {
      g.font = i ? `700 25px ${mono}` : `700 46px ${heading}`;
      g.fillStyle = i ? "#fff" : q.color;
      g.strokeStyle = "#050A0C";
      g.lineWidth = i ? 7 : 9;
      g.strokeText(l.slice(0, Math.max(0, chars - used)), ex, i ? ey + 4 + i * 30 : ey - 12);
      g.fillText(l.slice(0, Math.max(0, chars - used)), ex, i ? ey + 4 + i * 30 : ey - 12);
      used += l.length;
    });
  }
  g.shadowBlur = 0;
  g.globalAlpha = 1;
}

// Game sprite icon as HTML (flags "flag-xx", "battle-lg"…)
export const GameIcon: React.FC<{ d: Loaded; name: string; size: number }> = ({ d, name, size }) => {
  const s = d.sheet[name];
  if (!s) return null;
  const k = size / s.width;
  // eslint-disable-next-line @remotion/no-background-image -- the sprite is already loaded and decoded in load()
  return <div style={{ width: size, height: s.height * k, backgroundImage: `url(${d.sprite.src})`, backgroundPosition: `${-s.x * k}px ${-s.y * k}px`, backgroundSize: `${d.sprite.width * k}px`, flex: "none" }} />;
};

import { loadFont } from "@remotion/google-fonts/SairaExtraCondensed";
export const { fontFamily: heading } = loadFont("normal", { weights: ["700", "800"], subsets: ["latin", "latin-ext"] });
