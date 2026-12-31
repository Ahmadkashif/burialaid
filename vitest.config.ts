import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@config": resolve("product.config.ts"), "@": resolve("src") } },
  test: {
    // Tests never ask an agency for its form. Point FORMS_DIR at a folder filled by `npm run forms` to test the real ones too.
    env: { FORMS_DIR: process.env.FORMS_DIR ?? "data/forms", FORMS_FETCH: "no" },
    include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts"], setupFiles: ["tests/setup.ts"], maxWorkers: 2, testTimeout: 20_000 },
});
