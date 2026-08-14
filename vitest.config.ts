import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": resolve(__dirname, "./src") },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["./tests/setup-db.ts"],
    env: {
      PRICE_PROVIDER: "mock",
      PRICE_CACHE_TTL_SECONDS: "7200",
      SESSION_SECRET: "test-secret",
      DATABASE_URL: "file:./test.db",
    },
  },
});
