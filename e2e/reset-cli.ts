import { createPrismaClient } from "../src/server/prisma-client";
import { resetDemo } from "../src/server/services/demo";
import { loadTestEnv } from "./env";

// Run through tsx (by global setup and the web server command) so builds and tests start from fresh demo data
async function main() {
  const db = createPrismaClient(loadTestEnv());
  try {
    await resetDemo(db, new Date());
  } finally {
    await db.$disconnect();
  }
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : "reset failed");
    process.exit(1);
  },
);
