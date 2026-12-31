import { ImageResponse } from "next/og";

export const alt = "Mystery Night: you are invited to a murder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The share card: the invitation from the front page, on the felt.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 30%, #1f4d3f 0%, #14382d 55%, #0c241d 100%)",
        }}
      >
        <div
          style={{
            width: 900,
            height: 470,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#f3ecdc",
            border: "2px solid #1d1a16",
            outline: "14px solid #f3ecdc",
            boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
            transform: "rotate(-1.5deg)",
            color: "#1d1a16",
            position: "relative",
          }}
        >
          <div style={{ fontSize: 30, color: "#5b5448", fontStyle: "italic" }}>
            The pleasure of your company is requested
          </div>
          <div style={{ fontSize: 92, fontWeight: 700, fontStyle: "italic", marginTop: 18, letterSpacing: -2 }}>
            You are invited
          </div>
          <div style={{ fontSize: 92, fontWeight: 700, fontStyle: "italic", marginTop: -14, letterSpacing: -2 }}>
            to a murder.
          </div>
          <div style={{ fontSize: 30, marginTop: 26, color: "#3a352d" }}>
            Mystery Night. Free, in your browser, for one to eight players.
          </div>
          <div
            style={{
              position: "absolute",
              right: -40,
              bottom: -40,
              width: 130,
              height: 130,
              borderRadius: 65,
              background: "#a4262c",
              border: "6px solid #7c1a20",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#7c1a20",
              fontSize: 76,
              fontWeight: 700,
              fontStyle: "italic",
            }}
          >
            M
          </div>
        </div>
      </div>
    ),
    size,
  );
}
