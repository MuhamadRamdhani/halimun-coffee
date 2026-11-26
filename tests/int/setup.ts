import { afterAll } from "vitest";
import { testDb } from "./helpers";

// Close the pool after each test file so the process can exit cleanly
afterAll(async () => {
  await testDb.$disconnect();
});
