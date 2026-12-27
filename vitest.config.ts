import { defineConfig } from "vitest/config";

const TESTS = [
  "packages/*/tests/**/*.test.ts",
  "scripts/tests/**/*.test.ts",
  "docs/tests/**/*.test.ts",
];

export default defineConfig({
  resolve: {
    // Resolve workspace packages to their TypeScript sources so tests never
    // depend on a prior build. Mirrors the "@avwx-ts/source" export condition.
    conditions: ["@avwx-ts/source"],
  },
  ssr: {
    resolve: {
      conditions: ["@avwx-ts/source"],
    },
  },
  test: {
    include: TESTS,
    typecheck: {
      enabled: true,
      include: TESTS,
    },
  },
});
