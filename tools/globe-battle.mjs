// Details of one active battle → public/globe/battle.json (public api2 only, no key)
//   node tools/globe-battle.mjs ad es [folder]     attacker and defender country codes
// Saves totals per round, damage per country and a weapon sample. Never player ids or names.
import fs from "node:fs";
const [att, def, dir = "public/globe"] = process.argv.slice(2);
const call = async (path, input = {}) => {
  const r = await fetch(`https://api2.warera.io/trpc/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input), signal: AbortSignal.timeout(30000) });
  const j = await r.json();
  if (!r.ok || !j.result) throw new Error(`${path}: HTTP ${r.status}`);
  return j.result.data;
};
const [countries, list] = await Promise.all([call("country.getAllCountries"), call("battle.getBattles", { isActive: true, limit: 100 })]);
const code = Object.fromEntries(countries.map((c) => [c._id, c.code]));
const found = (list.items ?? list).find((b) => b.type === "war" && code[b.attacker.country] === att && code[b.defender.country] === def);
if (!found) throw new Error(`no active battle ${att} → ${def}`);
const battleId = found._id;
const b = await call("battle.getById", { battleId });
const ranking = async (side) => {
  const all = {};
  for (let cursor, i = 0; i < 15; i++) {
    const r = await call("battleRanking.getRanking", { battleId, dataType: "damage", type: "country", side, ...(cursor ? { cursor } : {}) });
    for (const x of r.items) all[code[x.country] ?? "?"] = Math.round(x.value);
    if (!(cursor = r.nextCursor)) break;
  }
  return all;
};
const ids = b.rounds.map((r) => r._id ?? r);
const [attackers, defenders, ...rounds] = await Promise.all([ranking("attacker"), ranking("defender"), ...ids.map((roundId) => call("round.getById", { roundId }))]);
// Weapons: the game only returns the latest hits, so watch for 45 s and count each hit once.
const seen = new Set(), weapons = {};
for (const end = Date.now() + 45000; Date.now() < end; await new Promise((r) => setTimeout(r, 1500))) {
  const h = await call("round.getLastHits", { roundId: ids.at(-1) });
  for (const x of [...h.attacker, ...h.defender]) if (!seen.has(x._id)) (seen.add(x._id), (weapons[x.weapon?.code ?? "unarmed"] = (weapons[x.weapon?.code ?? "unarmed"] ?? 0) + 1));
}
const side = (s) => ({ points: s.points, damages: s.damages, hits: s.hitCount });
const out = { fetchedAt: new Date().toISOString(), att, def, won: [b.attacker.wonRoundsCount, b.defender.wonRoundsCount], orders: [b.attacker.countryOrders.length, b.defender.countryOrders.length],
  rounds: rounds.map((r) => ({ n: r.number, active: r.isActive, start: r.createdAt, end: r.endedAt ?? null, wonBy: r.wonBy ?? null, att: side(r.attacker), def: side(r.defender) })), attackers, defenders, weapons, weaponSample: seen.size };
fs.writeFileSync(`${dir}/battle.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out).slice(0, 2600));
