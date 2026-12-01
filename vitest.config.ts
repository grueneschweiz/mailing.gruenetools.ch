import { defineConfig } from "vitest/config";

// Separate from vite.config.ts: the tests only cover plain TS logic
export default defineConfig({
  test: {
    environment: "node",
  },
});
