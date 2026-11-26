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

declare global {
  var __halimunClientSchemas: WeakMap<PrismaClient, string> | undefined;
}

// Kept on globalThis so it survives dev reloads that re-evaluate this module
const clientSchemas = (globalThis.__halimunClientSchemas ??= new WeakMap<PrismaClient, string>());

export function createPrismaClient(url: string): PrismaClient {
  const u = parseUrl(url);
  u.searchParams.delete("schema");
  const schema = schemaFromUrl(url);
  const adapter = new PrismaPg({ connectionString: u.toString() }, { schema });
  const client = new PrismaClient({ adapter });
  clientSchemas.set(client, schema);
  return client;
}

export function schemaOf(client: PrismaClient): string {
  const schema = clientSchemas.get(client);
  if (!schema) throw new Error("Unknown Prisma client: it was not created by createPrismaClient");
  return schema;
}

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

// Build a safely quoted "schema"."table" name for raw SQL
export function qualify(schema: string, table: string): string {
  if (!IDENTIFIER.test(schema) || !IDENTIFIER.test(table)) {
    throw new Error("Invalid SQL identifier");
  }
  return `"${schema}"."${table}"`;
}
