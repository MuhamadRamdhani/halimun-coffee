import bcrypt from "bcryptjs";
import type { PrismaClient } from "@/generated/prisma/client";

export const DEMO_EMAIL = "owner@halimun.demo";

// Compared against when the email is unknown, so timing does not reveal which emails exist
let dummyHash: string | undefined;

// Returns the user id when the credentials match, otherwise null, whatever the reason
export async function verifyCredentials(db: PrismaClient, email: string, password: string): Promise<string | null> {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  dummyHash ??= bcrypt.hashSync("not-a-real-password", 10);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  return user && ok ? user.id : null;
}

export async function getDemoUserId(db: PrismaClient): Promise<string> {
  const user = await db.user.findUniqueOrThrow({ where: { email: DEMO_EMAIL }, select: { id: true } });
  return user.id;
}
