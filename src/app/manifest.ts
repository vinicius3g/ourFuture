import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Our Future",
    short_name: "Our Future",
    description: "Planejamento financeiro e organização da vida a dois.",
    lang: "pt-BR",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf7",
    theme_color: "#276749",
    icons: [
      { src: "/icons/pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Dashboard", short_name: "Dashboard", url: "/dashboard" },
      { name: "Financeiro", short_name: "Financeiro", url: "/financeiro" },
      { name: "Metas", short_name: "Metas", url: "/metas" },
    ],
    categories: ["finance", "lifestyle", "productivity"],
  };
}
