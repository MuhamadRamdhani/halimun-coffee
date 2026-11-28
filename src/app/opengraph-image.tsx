import { ImageResponse } from "next/og";

export const alt = "Halimun Coffee Roasters, a concept project";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Static social card drawn with plain shapes, so it needs no font files
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#16221c",
          color: "#e9efe9",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, textTransform: "uppercase", color: "#9fb0a6" }}>Concept project</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1 }}>Halimun</div>
          <div style={{ fontSize: 64, fontWeight: 600, color: "#e0705f" }}>Coffee Roasters</div>
          <div style={{ fontSize: 32, marginTop: 28, color: "#9fb0a6" }}>Small-batch coffee, roasted every Monday.</div>
        </div>
      </div>
    ),
    size,
  );
}
