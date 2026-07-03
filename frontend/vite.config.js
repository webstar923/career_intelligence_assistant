import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local development: React runs on :5173 and proxies only API traffic to FastAPI.
// Production Docker: Nginx serves the built SPA and proxies /api to the backend container.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
      "/health": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
