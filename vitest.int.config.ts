import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";
import { config } from "dotenv";
import { existsSync } from "node:fs";

// Load .env.test only when present
if (existsSync(".env.test")) config({ path: ".env.test", override: true, quiet: true });

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["tests/int/**/*.test.ts"],
    fileParallelism: false,
    passWithNoTests: true,
    testTimeout: 60000,
    hookTimeout: 60000,
    setupFiles: ["tests/int/setup.ts"],
  },
});
