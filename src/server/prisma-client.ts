import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Parse a URL without ever echoing it in the error message
function parseUrl(url: string): URL {
  try {
    return new URL(url);
  } catch {
    throw new Error("Database URL is not a valid URL");
  }
}

// The pg adapter ignores the URL schema param, so read it and pass it explicitly
export function schemaFromUrl(url: string): string {
  return parseUrl(url).searchParams.get("schema") ?? "public";
}

export function createPrismaClient(url: string): PrismaClient {
  const u = parseUrl(url);
  u.searchParams.delete("schema");
  const adapter = new PrismaPg({ connectionString: u.toString() }, { schema: schemaFromUrl(url) });
  return new PrismaClient({ adapter });
}
