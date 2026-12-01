import path from "node:path";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";

/**
 * Independent Node build.
 *
 * `npm run build` writes a self-contained Nitro server to `.output/`; run it
 * with `npm start` on any VPS, container or Node host. There is no platform
 * plugin and no deploy CLI in the dependency tree.
 */
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // `src/index.ts` wraps the SSR handler so a catastrophic failure returns
      // an HTML error page instead of a bare JSON 500.
      server: { entry: "index" },
    }),
    nitro({ preset: "node-server" }),
    viteReact(),
  ],
});
