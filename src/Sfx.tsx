import { Audio, Sequence, staticFile } from "remotion";

// [frame inside the scene, sound name (public/sfx/<name>.wav), volume]
export type Cue = [number, string, number];

export const range = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

// The voice-over starts at this frame; everything else plays underneath.
const VOICE_AT = 6;
const SFX_GAIN = 0.4;

// voiceCut = [audio frame where the voice is cut, video frame where the rest resumes] (to insert a pause)
export const SfxTrack: React.FC<{ offsets: number[]; total: number; cues: Cue[][]; voice?: string; voiceCut?: [number, number] }> = ({
  offsets,
  total,
  cues,
  voice,
  voiceCut,
}) => (
  <>
    <Sequence durationInFrames={total}>
      <Audio src={staticFile("sfx/drone.wav")} volume={0.15} />
    </Sequence>
    {voice && (
      <Sequence from={VOICE_AT} layout="none">
        <Audio src={staticFile(voice)} volume={1} trimAfter={voiceCut?.[0]} />
      </Sequence>
    )}
    {voice && voiceCut && (
      <Sequence from={voiceCut[1]} layout="none">
        <Audio src={staticFile(voice)} volume={1} trimBefore={voiceCut[0]} />
      </Sequence>
    )}
    {cues.flatMap((cues, s) =>
      cues.map(([t, name, v], i) => (
        <Sequence key={`${s}-${i}`} from={offsets[s] + t} layout="none">
          <Audio src={staticFile(`sfx/${name}.wav`)} volume={v * SFX_GAIN} />
        </Sequence>
      )),
    )}
  </>
);
