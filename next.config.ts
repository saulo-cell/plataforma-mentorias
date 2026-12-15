import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Materiais das aulas (PDFs, planilhas, áudios) são enviados pela Gestão.
    serverActions: { bodySizeLimit: "60mb" },
  },
};

export default nextConfig;
