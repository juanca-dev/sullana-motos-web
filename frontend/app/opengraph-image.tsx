import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";
export const alt = "Sullana Motos PRO - Taller Mecánico y Repuestos en Sullana, Piura";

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
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0a0e17 0%, #161b28 60%, #24130b 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "#ea580c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 900,
            }}
          >
            SM
          </div>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 800,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#fb923c",
            }}
          >
            Sullana, Piura • Perú
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: "88px",
              fontWeight: 900,
              lineHeight: 0.92,
              letterSpacing: "-0.04em",
              textTransform: "uppercase",
              display: "flex",
              gap: "20px",
            }}
          >
            <span>SULLANA</span>
            <span style={{ color: "#ea580c" }}>MOTOS PRO</span>
          </div>
          <div
            style={{
              fontSize: "30px",
              fontWeight: 600,
              color: "#cbd5e1",
              maxWidth: "900px",
            }}
          >
            Taller mecánico especializado y catálogo de repuestos con stock en tiempo real
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "28px",
            fontSize: "22px",
            color: "#94a3b8",
          }}
        >
          <span>Repuestos originales • Mantenimiento • Citas por WhatsApp</span>
          <span
            style={{
              background: "#ea580c",
              color: "#ffffff",
              padding: "10px 26px",
              borderRadius: "999px",
              fontWeight: 800,
              fontSize: "20px",
            }}
          >
            Cotiza ahora
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
