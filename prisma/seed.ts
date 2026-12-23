import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { createSampleWorkspace } from "@/server/demo/sample-workspace";
import { prisma } from "@/server/prisma";

/** For local development only. Never use this account in a public deployment. */
const DEVELOPER = { name: "Dev User", email: "dev@example.test", password: "teamora-local-dev" };

async function seed() {
  const { hostname } = new URL(process.env.DATABASE_URL!);

  if (!["localhost", "127.0.0.1"].includes(hostname)) {
    throw new Error(`Refusing to seed ${hostname}: this creates an account with a public password.`);
  }

  if (await prisma.user.findUnique({ where: { email: DEVELOPER.email } })) {
    console.log("Already seeded. To start over, run `pnpm exec prisma migrate reset`, then seed again.");
    return;
  }

  const { name, email, password } = DEVELOPER;
  const userId = randomUUID();

  await prisma.user.create({
    data: {
      id: userId,
      name,
      email,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
  await createSampleWorkspace(userId);

  console.log(`Seeded. Sign in as ${email}; the password is in prisma/seed.ts.`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
