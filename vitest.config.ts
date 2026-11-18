import {defineConfig} from "vitest/config"

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/harness_vitest_setup.ts"],
    // Colour is forced on, as for Bun in harness_bun_preload.ts, so a test about colour checks real escape codes
    env: {FORCE_COLOR: "3"},
  },
})
