// Fixed bottom-right badge: logo + 🔗 warera.io, so viewers know it is a game. Goes on every video.
import React from "react";
import { Img, staticFile } from "remotion";
import { font } from "./font";

export const Watermark: React.FC = () => (
  <div style={{ position: "absolute", right: 28, bottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, fontFamily: font, opacity: 0.9 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#000a", padding: "8px 16px 8px 10px", borderRadius: 999 }}>
      <Img src={staticFile("warera-logo.svg")} style={{ width: 44, height: 44 }} />
      <span style={{ color: "#fff", fontSize: 26, letterSpacing: 1 }}>🔗 warera.io</span>
    </div>
    <span style={{ color: "#fffc", fontSize: 18, letterSpacing: 1, textShadow: "0 1px 4px #000" }}>play now</span>
  </div>
);
