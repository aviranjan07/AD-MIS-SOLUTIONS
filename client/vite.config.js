import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { createRequire } from "node:module";

// Only local dev and preview servers expose synthetic, per-session workspaces.
function mountSample(server) {
  const sandbox = createRequire(import.meta.url)("../server/src/sandbox.js");
  server.middlewares.use("/api/sandbox", sandbox());
  const demo = createRequire(import.meta.url)("../server/src/access/demo.js")();
  server.middlewares.use("/api/role-demo", (req, res, next) => {
    if (
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        req.socket.remoteAddress,
      )
    )
      return res.writeHead(403).end();
    demo(req, res, next);
  });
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
