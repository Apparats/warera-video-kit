# "Mission briefing" style

WarEra stories told like the intro of a Call of Duty mission: satellite globe, thermal camera, night vision, target reticles and typed captions, driven by **real data** from the public API. Pure code: no templates, no external 3D models.

![Frames from BriefingExample](docs/briefing.jpg)

![The reveal: who really fights](docs/briefing.gif)

Example: composition `BriefingExample`, *How Andorra took half of Spain* (64 s, no voice-over). Its data is a snapshot from **December 22, 2026**; the battle was still running, so treat it as a sample, not as news.

## Quick start

```bash
npm i
npm run globe:setup        # once: game map, icons and fonts from WarEra + terrain (~35 MB, git-ignored)
npx remotion studio --port=3123      # open BriefingExample
```

It needs a GPU (`angle` is already set in `remotion.config.ts`).

## Pieces

| File | What it does |
|---|---|
| `src/Globe.tsx` | The game's 3D map (MapLibre) with raised regions, attack arcs, reticles and real terrain |
| `src/Battlefield.tsx` | three.js battlefield: units, buildings, ground and effects |
| `src/Briefing.tsx` | Screen overlay: `Hud`, `Screen` (grain, scanlines), `Glitch` (camera cuts), `Typed` |
| `src/scenes/BriefingMap.tsx` | Map half of the example. Timeline in `T`, conquests in `STEPS`, camera in `SHOTS` |
| `src/scenes/BriefingExample.tsx` | Combat shots and final edit, in `SCENES` (duration + sound effects each) |
| `tools/globe-setup.mjs` | Downloads the game assets |
| `tools/globe.mjs` | Snapshot of the map and battles → `map.json`, `data.json` |
| `tools/globe-battle.mjs` | One battle in detail → `battle.json` |
| `tools/globe-dem.mjs` | Terrain for an area |

## Available shots

| Shot | Function | Good for |
|---|---|---|
| Globe | `mapCut(a, b)` | Where it happens, what was conquered and when |
| Thermal gunship | `thermal("hook" \| "round")` | Hook, an assault from above |
| Front line at dusk | `frontLine` | The epic moment, a side that holds |
| Armory hologram | `armory` | Which weapons are used |
| Tank column | `column` | Comparing amounts: 1 tank = X damage |
| Night vision | `nightStreet` | Tension, something being decided now |

**New shot:** write a function returning `{ scene, camera, update(t) }` and draw it with `<Battlefield t make look />`. Looks: `thermal`, `night`, `cinema`. Building blocks: `tank`, `soldier` (`.run(phase)`, `.kneel()`), `house`, `church`, `trees`, `terrain`, `explosion`, `smokeColumn`, `tracers`, `flag`. They face +x and 1 unit = 1 m. `update` may return `Mark[]`: reticles or labels pinned to a 3D point (`size: 0` = label only).

## Which data tells what

POST JSON to `https://api2.warera.io/trpc/<procedure>`, no API key.

| Procedure | Input | What it gives the story |
|---|---|---|
| `map.getMapData` | `{}` | Region shapes |
| `region.getRegionsObject` | `{}` | Current and original owner, date of the last ownership change |
| `country.getAllCountries` | `{}` | Names, codes, colours, wars, allies |
| `battle.getBattles` | `{isActive, limit, countryId?, warId?}` | Running or past battles |
| `battle.getById` | `{battleId}` | Rounds won, damage, hits, countries that ordered to fight |
| `round.getById` | `{roundId}` | Points, damage, hits and times of a round |
| `battleRanking.getRanking` | `{battleId, dataType: "damage", type: "country", side}` | **Who really deals the damage** (paged with `cursor`) |
| `round.getLastHits` | `{roundId}` | Latest hits with their weapon; polled for 45 s it becomes a sample |

Look for the twist in the data **before** writing the script. In the example, Andorra dealt only 6% of the damage on its own side.

### Data traps
- `attacker.damages` on a battle **excludes the running round**; the country ranking **includes** it. Compute percentages from the ranking's own sum, never mix both.
- A region's date is its **last** ownership change. If it was lost and retaken, only the last one shows.
- Weapons are a 45-second **sample**. Say so on screen.
- `resistance` battles have no attacking region; `tournament` battles have no region at all.
- Running battles expire: show the snapshot time and check the ending before posting.

### Rules
- Public api2 only. Never internal or moderation data.
- `getLastHits` and `user` rankings contain player ids: don't store or show them. Countries and totals only.
- The combat is a re-enactment. Don't present invented details (city targets, arrow origins) as game data.

## Making your own

```bash
node tools/globe.mjs public/my-story                  # map snapshot
node tools/globe-battle.mjs ad es public/my-story     # attacker, defender; the battle must be active
node tools/globe-dem.mjs -12 34 10 48                 # terrain: west south east north
```

1. Copy `sprite.*`, `palette.json`, `font/` and `dem/` from `public/globe` into your folder and set `DIR` in `src/Globe.tsx`.
2. For another area, also change the `bounds` of `demArea` in `src/Globe.tsx`.
3. Write the beat sheet: one idea and one number per shot.
4. Copy both example scenes, change texts, side colours, `STEPS`, `SHOTS` and `SCENES`, and register the video in `src/Composition.tsx`.
5. Check stills, then add the voice and sync.

Don't run `tools/globe.mjs` without a folder: it overwrites the example's snapshot.

## Visual rules
- Headline on top (y 215–480), action in the middle (500–1300), figures below (1300–1700). If the action hides behind text, use `camera.setViewOffset`.
- No camera shake; glitch only on cuts.
- In thermal, keep units dim (`hot` ≈ 0.13 for tanks) or they burn out and lose their shape.
- One fixed colour per side for the whole video.
- Hide a reveal in fog and open it, rather than popping it in.
- Everything derives from the frame number: use `random(seed)`, never `Math.random()`.

## Export

```bash
npx remotion render BriefingExample out/briefing.mp4 --concurrency=6 --crf=20
```

Film grain makes big files. For sharing, denoise and re-encode:

```bash
npx remotion ffmpeg -i out/briefing.mp4 -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out/briefing-small.mp4
```

## Credits
Map, icons, flags and fonts belong to WarEra and are downloaded from the game, not included here; use them only to promote the game. Terrain: Terrain Tiles (Mapzen/AWS) — credit it when you post.
