import { execSync } from "node:child_process";

// Playwright cannot load the generated Prisma client itself, so the reset runs in a tsx child process
export default async function globalSetup() {
  execSync("npx tsx e2e/reset-cli.ts", { stdio: "inherit" });
}
