import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    alias: { "@": new URL("./src", import.meta.url).pathname },
  },
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:18080" } },
  build: { chunkSizeWarningLimit: 1300 },
});
