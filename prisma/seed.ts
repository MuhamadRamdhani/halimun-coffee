import "dotenv/config";
import { db } from "../src/server/db";
import { resetDemo } from "../src/server/services/demo";

async function main() {
  await resetDemo(db, new Date());
  console.log("Demo data seeded");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "Seed failed");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
