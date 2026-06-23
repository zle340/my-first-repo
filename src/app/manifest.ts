import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "复习助手",
    short_name: "复习",
    start_url: "/books",
    display: "standalone",
    background_color: "#fafaf8",
    theme_color: "#2d6a4f",
    description: "AI 驱动的复习工具，自动生成知识点与考点",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  }
}