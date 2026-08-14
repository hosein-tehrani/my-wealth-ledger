/**
 * Creates/migrates the isolated test SQLite database before the suite runs.
 * Reuses the same migration SQL as production via prisma/apply-migrations.mjs.
 */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

export default function setup() {
  execFileSync(process.execPath, [resolve(__dirname, "../prisma/apply-migrations.mjs")], {
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "ignore",
  });
}
