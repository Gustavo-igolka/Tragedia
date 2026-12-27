import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const desktopBuild = mode === "desktop";

  return {
    base: "./",
    plugins: [
      react(),
      VitePWA({
        disable: desktopBuild,
        registerType: "autoUpdate",
        includeAssets: [],
        manifest: {
          name: "Tragedia",
          short_name: "Tragedia",
          description: "Пространство для взаимодействия человека и ИИ-персонажей.",
          theme_color: "#111318",
          background_color: "#111318",
          display: "standalone",
          start_url: "./",
          icons: []
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"]
        }
      })
    ]
  };
});
