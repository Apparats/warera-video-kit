// Snapshot of the current WarEra map and battles → public/globe/{map,data}.json
//   node tools/globe.mjs [folder]     public api2 only, no API key; nothing about players is saved
// A finished video depends on its snapshot. For another story use another folder (public/my-story) and set DIR in src/Globe.tsx.
import fs from "node:fs";
const dir = process.argv[2] ?? "public/globe";
const call = async (path, input = {}) => {
  const r = await fetch(`https://api2.warera.io/trpc/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input), signal: AbortSignal.timeout(50000) });
  const j = await r.json();
  if (!r.ok || !j.result) throw new Error(`${path}: HTTP ${r.status}`);
  return j.result.data;
};
const [map, regs, countries, battles] = await Promise.all([
  call("map.getMapData"), call("region.getRegionsObject"), call("country.getAllCountries"), call("battle.getBattles", { isActive: true, limit: 100 }),
]);
const code = Object.fromEntries(countries.map((c) => [c._id, c.code]));
const regions = {};
for (const r of Object.values(regs)) regions[r.code] = { name: r.name, owner: code[r.country], initial: code[r.initialCountry], pos: r.position, capital: r.isCapital, since: r.dates?.lastOwnershipChangeAt ?? null };
const side = (s, round) => ({ country: code[s.country], region: regs[s.region]?.code ?? null, won: s.wonRoundsCount, damages: s.damages, points: round?.points ?? 0 });
const out = {
  updatedAt: map.updatedAt,
  countries: Object.fromEntries(countries.map((c) => [c.code, { name: c.name, scheme: c.scheme, accent: c.mapAccent }])),
  regions,
  battles: (battles.items ?? battles).filter((b) => b.type !== "tournament" && b.defender?.region)
    .map((b) => ({ type: b.type, att: side(b.attacker, b.currentRound?.attacker), def: side(b.defender, b.currentRound?.defender), createdAt: b.createdAt })),
};
const { regions: rg, countryLabels } = map.map.objects;
for (const g of rg.geometries) g.properties = { code: g.properties.regionCode };
if (Object.keys(regions).length < 500 || !rg.geometries.length) throw new Error("incomplete map, not saved");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/map.json`, JSON.stringify({ ...map.map, objects: { regions: rg, countryLabels } }));
fs.writeFileSync(`${dir}/data.json`, JSON.stringify(out));
console.log(Object.keys(regions).length, "regions,", out.battles.length, "battles,", out.updatedAt);
