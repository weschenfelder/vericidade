import type { NextConfig } from "next";

/*
 * Exportação estática: o MVP é um site de arquivos (HTML/CSS/JS) que roda em
 * qualquer hospedagem com HTTPS, sem servidor Node. HTTPS é obrigatório para
 * câmera e GPS no navegador do celular.
 *
 * NEXT_PUBLIC_BASE_PATH existe para hospedar numa subpasta (ex.: GitHub Pages
 * em usuario.github.io/vericidade). Localmente fica vazio.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
