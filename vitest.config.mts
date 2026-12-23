import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Always a separate, local database: the tests write to it freely. */
const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? "postgresql://teamora:teamora@localhost:5432/teamora_test";
const { hostname, pathname } = new URL(testDatabaseUrl);

if (!["localhost", "127.0.0.1"].includes(hostname) || !pathname.endsWith("_test")) {
  throw new Error("TEST_DATABASE_URL must point to a local database whose name ends in _test.");
}

const root = fileURLToPath(new URL(".", import.meta.url));

const resolve = {
  alias: [
    { find: /^@\//, replacement: root },
    // Throws outside a React Server Component bundle.
    { find: /^server-only$/, replacement: `${root}tests/support/empty.ts` },
  ],
};

export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: "unit", include: ["tests/unit/**/*.test.ts"], env: { SKIP_ENV_VALIDATION: "1" } } },
      {
        resolve,
        test: {
          name: "server",
          include: ["tests/server/**/*.test.ts"],
          globalSetup: "tests/support/migrate-database.ts",
          setupFiles: "tests/support/server-mocks.ts",
          // Lets the `next/headers` mock reach the plugin that sets session cookies.
          server: { deps: { inline: [/better-auth/] } },
          env: {
            DATABASE_URL: testDatabaseUrl,
            BETTER_AUTH_URL: "http://localhost:3000",
            BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-chars",
            REALTIME_SECRET: "test-realtime-secret-of-32-characters",
            ARCJET_KEY: "test",
            LLM_KEY: "test",
            LLM_MODEL: "test",
            UPLOADTHING_TOKEN: "test",
            NEXT_PUBLIC_PARTYKIT_HOST: "localhost:8787",
          },
        },
      },
      {
        resolve,
        test: { name: "realtime", include: ["tests/realtime/**/*.test.ts"], testTimeout: 15_000, hookTimeout: 60_000 },
      },
    ],
  },
});
