import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Under compose this is http://api:3000 (the service name, container port).
// Running natively, it follows API_PORT so the two paths cannot disagree.
const proxyTarget =
  process.env.VITE_PROXY_TARGET || `http://localhost:${process.env.API_PORT || 3000}`;

// See `architecture/react.md` → "Caching strategy" for the manualChunks rationale.
export default defineConfig({
  // GitHub Pages serves the demo under /<repo>/; the workflow sets VITE_BASE. "/" otherwise.
  base: process.env.VITE_BASE || "/",
  plugins: [
    TanStackRouterVite({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  // Mirrors `paths` in tsconfig.app.json. Both must agree, or `@/` type-checks
  // and then fails to bundle.
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 5173,
    // Under docker compose the API is the `api` service, not localhost; compose
    // sets VITE_PROXY_TARGET. Running natively with foreman, the default holds.
    // `changeOrigin` is FALSE on purpose. Turning it on rewrites the Host header
    // to the target (`api:3000`), and this product resolves the tenant FROM the
    // Host — so every subdomain would arrive at Rails looking like the apex and
    // acme.lvh.me would silently sign you into nothing. Forwarding the original
    // Host is what makes <slug>.lvh.me:5173 work in development at all.
    proxy: {
      "/api": { target: proxyTarget, changeOrigin: false },
      "/auth": { target: proxyTarget, changeOrigin: false },
      // Cover photos are served by Active Storage under /rails.
      "/rails": { target: proxyTarget, changeOrigin: false },
    },
    // Bind mounts on macOS and Windows do not deliver inotify events; those
    // machines set VITE_USE_POLLING=1. Linux does not need it.
    watch: { usePolling: !!process.env.VITE_USE_POLLING },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    // Only src/. Vitest's default glob also matches `e2e/*.spec.ts`, which are
    // Playwright tests — they throw on import outside the Playwright runner, so
    // `npm run test:ci` fails before running a single unit test.
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // A fixed zone, so a date test asserts the behaviour under test rather than
    // agreeing with whatever the machine is set to. CI and a laptop in Jakarta
    // must fail and pass on the same things.
    env: { TZ: "UTC" },
  },

  build: {
    rollupOptions: {
      output: {
        // Split large, stable vendor libraries into their own long-cached chunks.
        // Function form (not the object map) — the pinned Vite 8 / Rolldown types
        // only accept a ManualChunksFunction here.
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          if (id.includes("@tanstack")) return "tanstack";
          if (/[\\/](motion)[\\/]/.test(id)) return "motion";
          if (/[\\/](zod|axios|zustand)[\\/]/.test(id)) return "vendor";
        },
      },
    },
  },
});
