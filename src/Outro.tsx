import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "./theme";
import { font } from "./font";

// Fixed outro, identical in every video (~3.3 s).
export const OUTRO_FRAMES = 100;

// sub = subtitle under WARERA.
export const Outro: React.FC<{ sub?: boolean }> = ({ sub = true }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f, fps, config: { damping: 14 } });
  const txt = spring({ frame: f - 15, fps, config: { damping: 200 } });
  const cta = spring({ frame: f - 30, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 42%, ${C.bg2}, ${C.bg} 60%)`,
        alignItems: "center",
        justifyContent: "center",
        fontFamily: font,
        opacity: interpolate(f, [0, 6], [0, 1]),
      }}
    >
      <Img src={staticFile("warera-logo.svg")} style={{ width: 420, height: 420, transform: `scale(${logo})` }} />
      <div style={{ color: C.text, fontSize: 110, fontWeight: 700, letterSpacing: 12, marginTop: 30, opacity: txt }}>
        WARERA
      </div>
      {sub && (
        <div style={{ color: C.light, fontSize: 34, letterSpacing: 2, marginTop: 10, opacity: txt * 0.8 }}>
          Play in your browser
        </div>
      )}
      <div
        style={{
          color: C.light,
          fontSize: 46,
          marginTop: 60,
          textAlign: "center",
          opacity: cta,
          transform: `translateY(${(1 - cta) * 30}px)`,
        }}
      >
        Write your story at
        <div
          style={{
            marginTop: 18,
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            padding: "14px 34px",
            borderRadius: 999,
            border: "3px solid #4EA8FF",
            background: "#4EA8FF22",
            color: "#7CC0FF",
            fontSize: 58,
            fontWeight: 700,
            textDecoration: "underline",
            textUnderlineOffset: 8,
            boxShadow: `0 0 ${20 + 20 * Math.sin(f * 0.2)}px #4EA8FF88`,
          }}
        >
          🔗 warera.io
        </div>
      </div>
    </AbsoluteFill>
  );
};
