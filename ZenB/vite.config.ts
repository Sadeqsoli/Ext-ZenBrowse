import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: "src/background/background.ts",
        "content-main": "src/content-scripts/main.ts",
        "content-ad-blocker": "src/content-scripts/ad-blocker.ts",
        "content-cookie-consent": "src/content-scripts/cookie-consent.ts",
        "content-reading-mode": "src/content-scripts/reading-mode.ts",
        "popup-script": "src/popup/popup.tsx",
        "options-script": "src/options/options.tsx",
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === "background") {
            return "src/background/background.js";
          }
          if (chunkInfo.name.startsWith("content-")) {
            return `src/content-scripts/${chunkInfo.name.replace(
              "content-",
              ""
            )}.js`;
          }
          if (chunkInfo.name === "popup-script") {
            return "src/popup/popup.js";
          }
          if (chunkInfo.name === "options-script") {
            return "src/options/options.js";
          }
          return "[name].js";
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
  css: {
    postcss: false,
  },
});
