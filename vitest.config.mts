import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "packages",
          include: ["packages/*/__test__/**/*.test.{js,jsx,ts,tsx}"],
          setupFiles: ["./packages/db/__test__/setup.js"],
          restoreMocks: true,
          unstubEnvs: true,
          unstubGlobals: true,
        },
      },
      {
        test: {
          name: "zones",
          include: ["__test__/**/*.test.js"],
          testTimeout: 45_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["apps/*/app/**/*.{ts,tsx}", "packages/*/**/*.{ts,tsx}"],
      exclude: ["**/node_modules/**", "**/*.test.*"],
      reporter: ["text", "html"],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
