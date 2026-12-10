
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",

    globals: false,

    include: [
      "tests/unit/**/*.test.ts",
      "tests/integration/**/*.test.ts",
      "tests/e2e/**/*.test.ts",
    ],

    testTimeout: 30000,

    hookTimeout: 30000,

    fileParallelism: false,

    clearMocks: true,

    restoreMocks: true,
  },
});
