import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { createRequire } from "node:module";

// Only local dev and preview servers expose synthetic, per-session workspaces.
function mountSample(server) {
  const sandbox = createRequire(import.meta.url)("../server/src/sandbox.js");
  server.middlewares.use("/api/sandbox", sandbox());
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: "ad-sample",
      configureServer: mountSample,
      configurePreviewServer: mountSample,
    },
  ],
});
