# WarEra Video Kit

Short vertical videos (TikTok, Reels, Shorts) that tell **real stories from WarEra** with animation, a voice-over and sound effects, ending on a fixed outro that presents the game.

Everything is built with **[Remotion](https://www.remotion.dev)**: each video is React code rendered to MP4. This kit is a template: for a new story you reuse the soldiers, tanks, maps, scenery, sounds, watermark and outro, and only write the scenes.

![Frames from videos made with this kit](docs/showcase.jpg)
*Frames from real videos made with this kit (narrated in Spanish): alliances, map conquests, island battles.*

![The Example composition included in this repo](docs/example.jpg)
*The `Example` composition included here: hook → map context → battle.*

### New: "mission briefing" style

![Mission briefing style](docs/briefing.jpg)
*3D globe with the live game map, thermal camera, night vision and battlefield scenes, all fed by the public API. Guide: **[BRIEFING-STYLE.md](BRIEFING-STYLE.md)**. Run `npm run globe:setup` once, then open `BriefingExample`.*

It is designed to be driven with **[Claude Code](https://claude.com/claude-code)**: you tell Claude the story, it adapts it into a script, animates it, checks frames and renders. `CLAUDE.md` and the `animator` skill hold all the rules we learned making the first videos.

---

## Quick start

1. Install [Node.js](https://nodejs.org) (LTS). Python 3 only if you want to regenerate the sound effects.
2. In this folder:
   ```bash
   npm i
   npx remotion studio --port=3123
   ```
   Opens at `http://localhost:3123`. Play the `Example` composition (a ~16 s made-up story that uses every shared piece).
3. Open Claude Code in this folder and say something like:
   > Read README.md and CLAUDE.md. Here's the story I want to tell: … Use the animator skill.
4. Record the voice in [ElevenLabs](https://elevenlabs.io) (see "Voice-over" below).

---

## What WarEra is (context for writing stories)

**WarEra** ([warera.io](https://warera.io)) is a geopolitical strategy game played in the browser on the real world map. Every player is a citizen of a country, and what happens on the map is decided by players, not by scripts.

Useful for storytelling:
- **Countries and regions:** each country has its real regions. They are conquered and lost in battles.
- **War:** battles are won by the damage players contribute. Winning a battle takes a region; a country falls when it loses its last one.
- **Politics:** each country elects a government that decides wars, alliances and treaties (peace, pacts, betrayals).
- **Alliances:** blocs of countries drive the best stories: they form, break and betray each other.
- **Economy:** companies, production and a market. Companies can be "burned" (sacrificed) to go all-in on a decisive battle.
- **Combat items:** e.g. *pills*, which give a temporary boost. Fine to name, they are part of the game.
- **Community:** each country organises itself in its own channels (Discord): sleepless nights, orders from command, memes.

### Stories that work
- A small country resisting a big one, or an empire collapsing.
- An alliance breaking from within (betrayal, expulsion by vote).
- An all-night battle decided in the last minutes.
- An unexpected twist: giving back conquered land, making peace with the enemy.
- Series format (**Vol. I, II, III…**) ending on "To be continued" so people come back.

### What never goes in
- Player names or nicknames, or personal descriptions. Talk about countries, "its leader", "command".
- Non-public data (no moderation tools, no internal data).
- Insults to countries or communities, cheating accusations, jokes about sensitive real-world events (real wars, disasters).

### Fact-checking
Everything in a video must be checkable in the game itself (map, battle history, in-game news) or in what the community said publicly. If two versions contradict each other, keep the verifiable one or drop the detail.

---

## Workflow for a new video

| # | Step | Who | Result |
|---|------|-----|--------|
| 1 | Tell the story (free text, all the context) | You | Raw account |
| 2 | **Adapt** it, don't copy it: order cause → consequence, remove contradictions | Claude | Logline + beat sheet (8–12 scenes) |
| 3 | Review the script and storyboard (scene / what we see / on-screen text) | You | Approved script |
| 4 | Animate the scenes and check test frames | Claude | Silent video |
| 5 | Sound effects in sync | Claude | Video with SFX |
| 6 | Voice-over script for ElevenLabs | Claude → you | `public/voice-<name>.mp3` |
| 7 | Sync scenes and captions to the voice | Claude | Final video |
| 8 | Balance volume, render and compress | Claude | Ready to post |

### New story checklist
1. Copy `src/scenes/Example.tsx` to `src/scenes/MyStory.tsx`. It exports `X_SCENES` (component + duration in frames) and `X_CUES` (sound effects per scene, plus one array for the outro).
2. In `src/Composition.tsx`: `const MY = makeVideo(MY_SCENES, MY_CUES, "voice-my.mp3")` and add a `<Composition id="MyStory" …>` like the `Example` one.
3. Put the voice in `public/` with its own name. If a line lands too close to the outro, pass the audio frame to cut at as the 4th argument of `makeVideo`: the rest plays when the outro starts.
4. New country? Add its colour to `COUNTRY` and a `case` to `Flag` in `src/kit.tsx`.
5. Render → review → compress → post.

### Rules we learned the hard way
- **Coherence over fidelity.** Raw accounts have gaps. Every scene must explain why the next one happens (no "signed by all three" followed by one of them "refusing"; no expulsion without a reason).
- **Hook in the first 2–3 seconds:** a headline-style line that raises a question ("How X…", "…destroyed from within"). The first scene also names the game: WarEra logo + "browser strategy game".
- **Third-person narrator**, documentary tone. Not "they forced us".
- **Give enough context**, especially in sequels. ~70–90 s is fine; 60 s is not a hard limit.
- **More than maps.** Maps alone don't hold attention. Every scene gets characters, tanks, effects, charts, or its own scenery and colour palette. Map = short insert to locate (≤20 % of the video).
- **Map conquests** are drawn as dotted lines node to node, WarEra style.
- **Watermark** (`src/Watermark.tsx`, logo + 🔗 warera.io + "play now") stays bottom-right the whole video except the outro. `makeVideo` adds it.
- **Fixed outro** (`src/Outro.tsx`), same in every video. Don't change it per video.
- **One-sided accounts:** avoid loaded adjectives ("ruthless") in a promo video.
- **Published videos are never re-rendered.** If you change a shared piece, don't re-export old videos.
- The voice usually comes out **faster** than the animation: cut the scenes to the voice, not the other way round.

---

## Voice-over (ElevenLabs)

- **Plan:** ElevenLabs Free is enough (a 60 s video ≈ 1,000 characters). The free plan requires attribution if you publish the audio: add "Voice: ElevenLabs" to the description.
- **Model:** Multilingual v2 (or the English model). **Voice:** deep, documentary-style narrator.
- **Stability** 40–50 %, **Style** 0–30 %.
- Check how it pronounces "WarEra" and any odd country/alliance names; spell them phonetically if needed.
- One paragraph per scene, short sentences. About **150 words ≈ 60 s**.
- "..." creates pauses, useful to land the big beats.
- Export as MP3 into `public/`.

### Syncing to the voice
1. Convert to WAV and detect silences (20 ms windows, threshold 3 % of peak, pauses ≥ 0.25 s). Each voiced stretch is a sentence.
2. Match the stretches to the script sentences.
3. **Scene duration** = from the start of its paragraph − 0.1 s to the start of the next one. Set it in `X_SCENES`.
4. **Inside a scene**, move each `Caption`'s `delay`/`out` and the big moments (hits, stamps, explosions) to the frame of their sentence: `(second_in_voice + 0.2 − scene_start) × 30`.
5. Move that scene's sound effects in `X_CUES` too.

The voice starts at frame 6 (`VOICE_AT` in `src/Sfx.tsx`). Claude can do all of this for you.

---

## Project structure

```
CLAUDE.md                  context + rules Claude reads automatically
.claude/skills/animator/   skill: plan, animate and quality-check scenes
public/
  warera-logo.svg          WarEra logo (CSS colours already resolved)
  sfx/*.wav                sound effects generated by tools/sfx.py
src/
  Composition.tsx          makeVideo() + the list of compositions
  theme.ts                 palette (from the logo), 1080x1920, 30 fps
  font.ts                  Kode Mono font
  kit.tsx                  reusable pieces (below)
  scenery.tsx              skies, mountains, city skylines, palace, fireworks, war room, ships, hearts
  WorldMap.tsx             world map (d3-geo + world-atlas), framings, region helpers
  Sfx.tsx                  voice, background drone and per-scene effects track
  Watermark.tsx            bottom-right badge
  Outro.tsx                fixed outro
  scenes/Example.tsx       example story: copy it to start yours
  Globe.tsx, Battlefield.tsx, Briefing.tsx, scenes/Briefing*.tsx
                           "mission briefing" style (see BRIEFING-STYLE.md)
tools/
  globe*.mjs               map, battle and terrain data for the briefing style
  sfx.py                   synthesises every sound effect (no third-party files)
out/                       rendered MP4s (git-ignored)
```

### Pieces in `kit.tsx`
| Piece | What for |
|-------|----------|
| `Soldier` | Soldier with uniform, helmet in the country colour and a face. `pose`: stand, walk, shoot, cheer, vote, think, shake. `mood`: neutral, angry, happy, worried. Also `whiteFlag`, `cap`, `flip`, `rot` |
| `Tank` | Tank with animated tracks, antenna and star. `fire` (recoil + muzzle flash), `moving` (smoke, wheels turning) |
| `Flag` | Simplified flags: CL, NL, MX, US, AR, UY, VE, BR, ES, PL, RO, PT, CO, LY, SE, NZ. Add a `case` for new ones |
| `Caption` + `R` / `Hi` | Animated text (`delay`, `out`). `<R>` makes it red with glow, `<Hi c=…>` any colour |
| `Stamp` | Slamming stamp ("EXPELLED", "SABOTAGE", "TO BE CONTINUED") |
| `Boom`, `Fire`, `Coin` | Explosion, flames, coin |
| `Stage`, `Backdrop`, `Svg` | Scene wrapper with vignette, optional ground and smoky backdrop; full-frame SVG layer |
| `shakeAt`, `sp`, `lerp`, `mix`, `fade` | Camera shake, spring, interpolation, colour mix (`#hex` only), fade out |

`COUNTRY` holds each country's colour.

### Sound effects
`cannon coin drone engine explosion explosion2 fire hiss impact pop rifle riser scribble step tear tick whoosh` — all synthesised by `tools/sfx.py`, no licences needed. A cue is `[frame_in_scene, "name", volume]`. `SFX_GAIN = 0.4` is the global effects volume; drone at 0.15, voice at 1. If you add music, keep it low under the voice.

---

## Commands

Use a `--port` other than 3000 if something else runs there.

```bash
npm i                                                   # install (first time)
npx remotion studio --port=3123                         # preview
npx remotion render MyStory out/my-story.mp4            # final render
npx remotion still MyStory out/cover.png --frame=60     # single frame (cover / review)
python tools/sfx.py                                     # regenerate sound effects
npm run lint                                            # eslint + type check
```

### Smaller file for posting / Discord (< 20 MB)
Remotion renders come out at ~15–22 MB per minute. Re-compress with no visible loss (~9–12 MB):
```bash
npx remotion ffmpeg -i out/my-story.mp4 -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "My Story - WarEra.mp4"
```
For each finished video keep: the MP4, a cover (`remotion still` of the hook) and a text file with title, description and hashtags.

---

## Optional extra skills (third-party, MIT)

We also experimented with these free Claude Code skills for alternative looks (low-poly 3D, cut-out, anime…). Not needed for the main style:
- [animation-styles](https://github.com/deenukhan/animation-styles) — 39 code-drawn styles in Remotion.
- [claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) — low-poly, minecraft, map-route, stick-figure, kurzgesagt, etc.

Install them by asking Claude Code: "Install this skill for me: <link>".

## License
Remotion is free for individuals and teams of up to 3 people; larger companies need a licence: https://www.remotion.dev/docs/license. The WarEra logo belongs to WarEra; use it only to promote the game.
