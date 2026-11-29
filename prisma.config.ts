import { defineConfig } from "prisma/config";
import { config } from "dotenv";

// Load .env for local CLI use; already-set variables (CI, dotenv-cli) win
config({ quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Migrations prefer the unpooled URL; DATABASE_URL_UNPOOLED is the Vercel Neon integration name
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
