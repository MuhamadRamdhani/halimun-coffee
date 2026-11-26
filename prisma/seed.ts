import "dotenv/config";
import { db } from "../src/server/db";
import { schemaFromUrl } from "../src/server/prisma-client";
import { resetDemo } from "../src/server/services/demo";

async function main() {
  await resetDemo(db, new Date(), schemaFromUrl(process.env.DATABASE_URL ?? ""));
  console.log("Demo data seeded");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "Seed failed");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
