import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// The pg adapter ignores the URL schema param, so read it and pass it explicitly
export function schemaFromUrl(url: string): string {
  return new URL(url).searchParams.get("schema") ?? "public";
}

export function createPrismaClient(url: string): PrismaClient {
  const u = new URL(url);
  u.searchParams.delete("schema");
  const adapter = new PrismaPg({ connectionString: u.toString() }, { schema: schemaFromUrl(url) });
  return new PrismaClient({ adapter });
}
