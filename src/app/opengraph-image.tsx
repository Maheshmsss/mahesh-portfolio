import { ImageResponse } from "next/og";

export const alt =
  "Mahesh Chandra Nayak — AI Engineer building AI systems that show their work.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          backgroundColor: "#090b0d",
          backgroundImage:
            "linear-gradient(rgba(243,238,228,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(243,238,228,0.055) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          color: "#f3eee4",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 12,
                border: "1px solid rgba(245,180,92,0.55)",
                backgroundColor: "rgba(245,180,92,0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#f5b45c",
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: "-0.04em",
              }}
            >
              MN
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 24, fontWeight: 600 }}>
                Mahesh Chandra Nayak
              </span>
              <span style={{ fontSize: 16, color: "#a4aaa5" }}>
                Entry-Level AI Engineer · Hyderabad, India
              </span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 18px",
              borderRadius: 999,
              border: "1px solid rgba(124,226,194,0.4)",
              backgroundColor: "rgba(124,226,194,0.1)",
              color: "#7ce2c2",
              fontSize: 14,
              letterSpacing: "0.16em",
            }}
          >
            CALIBRATED SIGNAL
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <span
            style={{
              fontSize: 18,
              letterSpacing: "0.22em",
              color: "#f5b45c",
            }}
          >
            GROUNDED RAG · AI AGENTS · BACKENDS
          </span>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 76,
              fontWeight: 700,
              lineHeight: 1.03,
              letterSpacing: "-0.04em",
              maxWidth: 1000,
            }}
          >
            <span>I build AI systems that</span>
            <span style={{ color: "#f5b45c" }}>show their work.</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(243,238,228,0.14)",
            paddingTop: 26,
            fontSize: 21,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: "#c9c3b8" }}>question</span>
            <span style={{ color: "#f5b45c" }}>→</span>
            <span style={{ color: "#c9c3b8" }}>retrieval</span>
            <span style={{ color: "#f5b45c" }}>→</span>
            <span style={{ color: "#c9c3b8" }}>evidence</span>
            <span style={{ color: "#f5b45c" }}>→</span>
            <span style={{ color: "#c9c3b8" }}>reasoning</span>
            <span style={{ color: "#f5b45c" }}>→</span>
            <span style={{ color: "#7ce2c2" }}>verified answer</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
