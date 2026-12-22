// Downloads what the globe needs from WarEra itself → public/globe/ (git-ignored, not redistributed with the kit).
//   npm run globe:setup      run once; also fetches the terrain
import fs from "node:fs";
const dir = "public/globe", font = "Saira Bold Condensed";
const get = async (url, init) => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer());
  if (!b.length) throw new Error(`${url}: empty response`);
  return b;
};
fs.mkdirSync(`${dir}/font/${font}`, { recursive: true });
const files = [["sprite.json", "https://media.warera.io/images/map/sprite.json"], ["sprite.png", "https://media.warera.io/images/map/sprite.png"],
  ...["0-255", "256-511"].map((r) => [`font/${font}/${r}.pbf`, `https://app.warera.io/font/pbf/${encodeURIComponent(font)}/${r}.pbf?v=2`])];
await Promise.all(files.map(async ([f, url]) => fs.writeFileSync(`${dir}/${f}`, await get(url))));
// Only the shapes: owners, dates and battles of the example come from the saved data.json
const { map } = JSON.parse(await get("https://api2.warera.io/trpc/map.getMapData", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).result.data;
const { regions, countryLabels } = map.objects;
for (const g of regions.geometries) g.properties = { code: g.properties.regionCode };
fs.writeFileSync(`${dir}/map.json`, JSON.stringify({ ...map, objects: { regions, countryLabels } }));
console.log("globe assets ready:", regions.geometries.length, "regions");
