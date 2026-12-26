/**
 * GET /api/og?title=...&eyebrow=...
 * Generates a branded 1200x630 PNG Open Graph sharing image via next/og.
 */
import { ImageResponse } from "next/og";

export const config = { runtime: "edge" };

const clamp = (value, max) => String(value ?? "").trim().slice(0, max);

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const title = clamp(searchParams.get("title") || "OKYERE JAY TECHNOLOGIES", 110);
  const eyebrow = clamp(searchParams.get("eyebrow") || "Engineering the future", 48);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "linear-gradient(135deg, #0a1317 0%, #024d62 100%)",
          color: "#e9eff1",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "999px",
                backgroundColor: "#3fb3c8",
              }}
            />
            <span style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              OKYERE JAY TECHNOLOGIES
            </span>
          </div>
          <span style={{ fontSize: "20px", color: "#9daeb5" }}>okyerejayconsult.tech</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "980px" }}>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "#66c6d7",
            }}
          >
            {eyebrow}
          </span>
          <div
            style={{
              fontSize: title.length > 56 ? "54px" : "66px",
              fontWeight: 700,
              lineHeight: 1.12,
              color: "#ffffff",
            }}
          >
            {title}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#c9d5da",
          }}
        >
          <span>Software, AI, Cloud, Cybersecurity &amp; IoT</span>
          <span>Accra, Ghana</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
