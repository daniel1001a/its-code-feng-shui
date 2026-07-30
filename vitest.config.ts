import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Root Vitest config. Kept separate from vite.config.ts (P1-T01 output, read-only).
//
// Coverage scope: only packages/engine/src/** is measured and thresholded here.
// Engine is the pure scoring layer (R1 in CLAUDE.md — no DOM/React/network),
// so it is the piece whose correctness we gate hardest. The React app shell
// under src/ is not coverage-gated yet.
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}", "packages/*/src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["packages/engine/src/**"],
      exclude: ["packages/engine/src/**/*.d.ts"],
      thresholds: {
        lines: 85,
      },
    },
  },
});
