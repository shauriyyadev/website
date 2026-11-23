// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { cloudflare } from "@cloudflare/vite-plugin";
import { whop } from "@whop/cli/vite";
import type { Plugin } from "vite";

/**
 * The Cloudflare plugin writes `dist/server/.dev.vars` from the local
 * environment, which would upload real secrets inside the build archive.
 * Secrets belong in `whop apps secrets`, injected at runtime — never in a file
 * that ships. Deleted after the bundle is written and before Whop packs it.
 */
function stripDevVars(): Plugin {
  return {
    name: "strip-dev-vars",
    apply: "build",
    writeBundle() {
      const file = path.resolve("dist/server/.dev.vars");
      if (existsSync(file)) rmSync(file, { force: true });
    },
  };
}

export default defineConfig({
  plugins: [
    // Whop hosting runs builds as Cloudflare Workers. This has to come before
    // the framework plugin (added by the config wrapper below).
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    // Packs dist/client + dist/server into the archive `whop apps deploy` uploads.
    whop(),
    stripDevVars(),
  ],
  // Whop hosting expects TanStack Start's own layout: client assets in
  // dist/client, a single ESM worker at dist/server/index.js. Nitro (Lovable's
  // default build target) emits .output/ with index.mjs instead, which the Whop
  // packer rejects. Lovable pins its own preset inside its own builds anyway.
  nitro: false,
  tanstackStart: {
    // Our SSR error wrapper, built to dist/server/index.js.
    server: { entry: "index" },
  },
});
