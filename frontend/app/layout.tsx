import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sullana Motos PRO | Taller Mecánico y Repuestos en Sullana",
    template: "%s | Sullana Motos PRO",
  },
  description:
    "Taller mecánico especializado y venta de repuestos originales para motocicletas en Sullana, Piura. Consulta stock en tiempo real y agenda tu cita por WhatsApp.",
  keywords: [
    "taller de motos Sullana",
    "repuestos de motos Sullana",
    "repuestos motos Piura",
    "mantenimiento de motocicletas Sullana",
    "Sullana Motos PRO",
  ],
  openGraph: {
    type: "website",
    locale: "es_PE",
    url: "/",
    siteName: "Sullana Motos PRO",
    title: "Sullana Motos PRO | Taller Mecánico y Repuestos en Sullana",
    description:
      "Consulta nuestro catálogo de repuestos con precios en soles y agenda tu mantenimiento directo por WhatsApp. Sullana, Piura.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sullana Motos PRO | Taller y Repuestos en Sullana",
    description:
      "Repuestos para motos con stock en vivo y citas de mantenimiento en Sullana, Piura.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "AutoRepair",
  name: "Sullana Motos PRO",
  description:
    "Taller mecánico de motocicletas y venta de repuestos en Sullana, Piura, Perú.",
  url: siteUrl,
  telephone: "+51937389454",
  priceRange: "S/.",
  currenciesAccepted: "PEN",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Sullana",
    addressRegion: "Piura",
    addressCountry: "PE",
  },
  areaServed: {
    "@type": "City",
    name: "Sullana",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
