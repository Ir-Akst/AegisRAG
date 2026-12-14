import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function aegisDualServePlugin(): Plugin {
  return {
    name: "aegis-dual-serve-sync",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url || "/";
        const pathname = url.split("?")[0];
        if (
          pathname === "/" ||
          (!pathname.startsWith("/api/") &&
            !pathname.startsWith("/health") &&
            !pathname.startsWith("/openapi.json") &&
            !pathname.startsWith("/src/") &&
            !pathname.startsWith("/@") &&
            !pathname.startsWith("/node_modules/") &&
            !path.extname(pathname))
        ) {
          req.url = "/dev.html";
        }
        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(rootDir, "dist");
      if (!fs.existsSync(distDir)) return;

      const builtHtml = path.join(distDir, "dev.html");
      if (fs.existsSync(builtHtml)) {
        fs.copyFileSync(builtHtml, path.join(rootDir, "index.html"));
      }

      const distAssets = path.join(distDir, "assets");
      const rootAssets = path.join(rootDir, "assets");
      if (fs.existsSync(rootAssets)) {
        fs.rmSync(rootAssets, { recursive: true, force: true });
      }
      if (fs.existsSync(distAssets)) {
        fs.cpSync(distAssets, rootAssets, { recursive: true });
      }

      const distFavicon = path.join(distDir, "favicon.svg");
      if (fs.existsSync(distFavicon)) {
        fs.copyFileSync(distFavicon, path.join(rootDir, "favicon.svg"));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), aegisDualServePlugin()],
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": process.env.VITE_DEV_API_PROXY || "http://127.0.0.1:8000",
      "/health": process.env.VITE_DEV_API_PROXY || "http://127.0.0.1:8000",
      "/openapi.json": process.env.VITE_DEV_API_PROXY || "http://127.0.0.1:8000",
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(rootDir, "dev.html"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.{ts,tsx,mjs}"],
  },
});
