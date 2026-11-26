// Run prisma migrate deploy against the test schema only
import { config } from "dotenv";
import { spawnSync } from "node:child_process";

config({ path: ".env.test", override: true, quiet: true });

if (!/[?&]schema=test(&|$)/.test(process.env.DIRECT_URL ?? "")) {
  console.error("DIRECT_URL in .env.test must target the test schema (schema=test)");
  process.exit(1);
}

const r = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
