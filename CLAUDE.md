# WarEra Video Kit — notes for Claude

Remotion project for short vertical (1080x1920, 30 fps) videos that tell real stories from the browser game WarEra and promote it. Read `README.md` for the full context, workflow, voice sync and piece catalogue. For any new, redone or reviewed video/scene, use the `animator` skill (`.claude/skills/animator/SKILL.md`).

## Hard rules
- **Privacy:** never put player names/nicknames or personal details in a video. Countries, "its leader", "command".
- **Public facts only:** checkable in-game or in public community posts. No internal or moderation data.
- **No** insults to countries/communities, cheating accusations, or jokes about sensitive real-world events.
- **Script:** third-person documentary narrator; headline-style hook ("How X…"); scene 1 names WarEra (logo + "browser strategy game"); enough context (70–90 s is fine). Voice is recorded by the user in ElevenLabs.
- **Style:** every scene has its own scenery and colour palette (don't repeat the dark map); maps are short inserts; conquests drawn as dotted lines node to node.
- **Watermark** on every scene except the outro (`makeVideo` adds it; add `<Watermark />` by hand on externally edited footage).
- **Outro** (`src/Outro.tsx`) is fixed: never change it per video.
- **Never re-render or edit videos the user has already published.** When changing shared pieces (`kit.tsx`, `scenery.tsx`…), don't re-export old videos.
- Coherence over fidelity: adapt the raw story into a cause → consequence chain; show the user a logline + beat sheet and get approval before animating.
- Check your work by rendering stills (`npx remotion still …`) and looking at them, not by trusting the code. Run `npm run lint` before calling anything done.
- Use `--port` other than 3000 for the studio/render if port 3000 is busy.
- **"Mission briefing" style** (globe, thermal, night vision, battlefield): read `BRIEFING-STYLE.md` first. It is the exception to "don't repeat the dark map".
