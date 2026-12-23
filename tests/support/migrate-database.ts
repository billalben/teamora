import { execFileSync } from "node:child_process";
import type { TestProject } from "vitest/node";

/** Creates the test database when needed and applies the migrations. */
export default function migrateDatabase({ config }: TestProject) {
  try {
    execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
      env: { ...process.env, DATABASE_URL: config.env.DATABASE_URL },
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error("Could not prepare the test database. Is Postgres running? Start it with `pnpm db:up`.", {
      cause: error,
    });
  }
}
