import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { productSchema } from "@/lib/validation";

// The schema's input side is the raw form strings
export type ProductFormInput = Parameters<typeof productSchema.parse>[0];

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  region: string;
  process: string;
  notes: string;
  price250Cents: number;
  price1000Cents: number;
  shelfKg: number;
  greenStockKg: number;
  active: boolean;
};

export type SaveProductResult = { ok: true } | { ok: false; fieldErrors?: Record<string, string>; message?: string };

const LAST_ON_SALE = "Keep at least one bean on sale so the store isn't empty.";

export async function listAdminProducts(db: PrismaClient): Promise<AdminProduct[]> {
  const rows = await db.product.findMany({ orderBy: { sortOrder: "asc" } });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    region: p.region,
    process: p.process,
    notes: p.notes,
    price250Cents: p.price250Cents,
    price1000Cents: p.price1000Cents,
    shelfKg: Number(p.shelfKg),
    greenStockKg: Number(p.greenStockKg),
    active: p.active,
  }));
}

export async function saveProduct(db: PrismaClient, slug: string, raw: ProductFormInput): Promise<SaveProductResult> {
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!(path in fieldErrors)) fieldErrors[path] = issue.message;
    }
    return { ok: false, fieldErrors };
  }
  const data = parsed.data;

  return db.$transaction(
    async (tx): Promise<SaveProductResult> => {
      // Serialise saves so two hides cannot each see the other bean still on sale
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('products:active'))`;

      const product = await tx.product.findUnique({ where: { slug }, select: { id: true, active: true } });
      if (!product) return { ok: false, message: "This bean no longer exists. Demo data may have been reset." };

      if (product.active && !data.active) {
        const others = await tx.product.count({ where: { active: true, id: { not: product.id } } });
        if (others === 0) return { ok: false, message: LAST_ON_SALE };
      }

      await tx.product.update({
        where: { id: product.id },
        data: {
          price250Cents: data.price250,
          price1000Cents: data.price1000,
          notes: data.notes,
          shelfKg: new Prisma.Decimal(data.shelfKg.toFixed(1)),
          active: data.active,
        },
      });
      return { ok: true };
    },
    { timeout: 10_000, maxWait: 10_000 },
  );
}
