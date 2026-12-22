import { Composition, Sequence, Series } from "remotion";
import { Watermark } from "./Watermark";
import { FPS, H, W } from "./theme";
import { Outro, OUTRO_FRAMES } from "./Outro";
import { Cue, SfxTrack } from "./Sfx";
import { BRIEFING_CUES, BRIEFING_SCENES } from "./scenes/BriefingExample";
import { EXAMPLE_CUES, EXAMPLE_SCENES } from "./scenes/Example";

export type Scene = { C: React.FC; frames: number };

// Builds a video: scenes in a row + fixed outro + watermark + sound effects (+ voice-over if given).
// voiceCutAt: audio frame where the voice pauses; the rest plays when the outro starts.
const makeVideo = (scenes: Scene[], cues: Cue[][], voice?: string, voiceCutAt?: number) => {
  let acc = 0;
  const offsets = [...scenes.map((s) => ((acc += s.frames), acc - s.frames)), acc]; // start of each scene and of the outro
  const total = acc + OUTRO_FRAMES;
  const Video: React.FC = () => (
    <>
      <SfxTrack offsets={offsets} total={total} cues={cues} voice={voice} voiceCut={voiceCutAt === undefined ? undefined : [voiceCutAt, acc]} />
      <Series>
        {scenes.map(({ C, frames }, i) => (
          <Series.Sequence key={i} durationInFrames={frames}>
            <C />
          </Series.Sequence>
        ))}
        <Series.Sequence durationInFrames={OUTRO_FRAMES}>
          <Outro />
        </Series.Sequence>
      </Series>
      <Sequence durationInFrames={acc}>
        <Watermark />
      </Sequence>
    </>
  );
  return { Video, total };
};

// Example video, no voice. Add yours like: const MY = makeVideo(MY_SCENES, MY_CUES, "voice-my.mp3");
const EX = makeVideo(EXAMPLE_SCENES, EXAMPLE_CUES);

// "Mission briefing" style: see BRIEFING-STYLE.md. Needs `npm run globe:setup` once.
const BR = makeVideo(BRIEFING_SCENES, BRIEFING_CUES);

export const MyComposition = () => (
  <>
    <Composition id="Example" component={EX.Video} durationInFrames={EX.total} fps={FPS} width={W} height={H} />
    <Composition id="BriefingExample" component={BR.Video} durationInFrames={BR.total} fps={FPS} width={W} height={H} />
    <Composition id="Outro" component={Outro} durationInFrames={OUTRO_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
