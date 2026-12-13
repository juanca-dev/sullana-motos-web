import path from "node:path";
import type { NextConfig } from "next";

// Raíz real del proyecto Next.js (carpeta /frontend).
// Al vivir dentro de un monorepo (EnterpriseFullStackMotos), Turbopack puede
// inferir mal la raíz y buscar `next` / `tailwindcss` en la carpeta padre.
const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
};

export default nextConfig;
