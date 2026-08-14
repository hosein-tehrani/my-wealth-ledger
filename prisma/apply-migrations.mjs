/**
 * Fallback migration runner.
 *
 * `prisma migrate deploy` needs Prisma's schema engine binary; on some hosts
 * (containers with unusual libc builds) that binary cannot start. This script
 * applies the very same `prisma/migrations/*./migration.sql` files with
 * Node's built-in SQLite driver and records them in `_prisma_migrations`, so
 * Prisma Client keeps working and migrations stay idempotent.
 *
 * Used automatically by `npm run dev` / `npm run build` only when
 * `prisma migrate deploy` fails.
 */
import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const here = dirname(new URL(import.meta.url).pathname);
const url = (process.env.DATABASE_URL ?? "file:./fundbox.db").replace(/^file:/, "");
const dbPath = resolve(here, url);
mkdirSync(dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = OFF");
db.exec(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "checksum" TEXT NOT NULL,
  "finished_at" DATETIME,
  "migration_name" TEXT NOT NULL,
  "logs" TEXT,
  "rolled_back_at" DATETIME,
  "started_at" DATETIME NOT NULL DEFAULT current_timestamp,
  "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0
)`);

const applied = new Set(
  db.prepare('SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL')
    .all()
    .map((row) => row.migration_name),
);

const migrationsDir = join(here, "migrations");
const names = readdirSync(migrationsDir)
  .filter((name) => existsSync(join(migrationsDir, name, "migration.sql")))
  .sort();

for (const name of names) {
  if (applied.has(name)) continue;
  const sql = readFileSync(join(migrationsDir, name, "migration.sql"), "utf8");
  try {
    db.exec("BEGIN");
    db.exec(sql);
    db.prepare(
      'INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES (?, ?, current_timestamp, ?, 1)',
    ).run(randomUUID(), createHash("sha256").update(sql).digest("hex"), name);
    db.exec("COMMIT");
    console.log(`applied migration ${name}`);
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

db.close();
console.log("migrations up to date");
