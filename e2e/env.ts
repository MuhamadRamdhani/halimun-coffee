import { config } from "dotenv";

// Load the test environment and refuse to touch anything but the test schema
export function loadTestEnv(): string {
  config({ path: ".env.test", override: true, quiet: true });
  const url = process.env.DATABASE_URL ?? "";
  if (!/[?&]schema=test(&|$)/.test(url)) throw new Error("E2E needs DATABASE_URL to target the test schema (schema=test)");
  return url;
}
