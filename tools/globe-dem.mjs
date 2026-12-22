// Terrain for the globe → public/globe/dem/{z}/{x}/{y}.png (Terrain Tiles by Mapzen/AWS, open data; git-ignored)
//   node tools/globe-dem.mjs [west south east north]    world z0-4 + z5-7 inside the box (default: Iberia)
import fs from "node:fs";
const [w, s, e, n] = process.argv.length > 5 ? process.argv.slice(2).map(Number) : [-12, 34, 10, 48];
const X = (lng, z) => Math.floor(((lng + 180) / 360) * 2 ** z);
const Y = (lat, z) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z);
const jobs = [];
for (let z = 0; z <= 7; z++) {
  const [x0, x1, y0, y1] = z < 5 ? [0, 2 ** z - 1, 0, 2 ** z - 1] : [X(w, z), X(e, z), Y(n, z), Y(s, z)];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (!fs.existsSync(`public/globe/dem/${z}/${x}/${y}.png`)) jobs.push([z, x, y]);
}
console.log(jobs.length, "tiles");
await Promise.all(Array.from({ length: 24 }, async () => {
  for (let j; (j = jobs.pop()); ) {
    const [z, x, y] = j;
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`${j}: HTTP ${r.status}`);
    fs.mkdirSync(`public/globe/dem/${z}/${x}`, { recursive: true });
    fs.writeFileSync(`public/globe/dem/${z}/${x}/${y}.png`, Buffer.from(await r.arrayBuffer()));
  }
}));
