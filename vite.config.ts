import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is loaded lazily with the hero, so its size is expected.
    chunkSizeWarningLimit: 1000,
  },
});
