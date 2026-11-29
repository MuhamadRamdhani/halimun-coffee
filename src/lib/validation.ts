import { z } from "zod";
import { parseDecimal, parseDollarsToCents } from "./money";
import { parseMmss } from "./roast";

type Ctx = z.RefinementCtx;

// Attach an error to a single form field path
const fail = (ctx: Ctx, field: string, message: string) =>
  ctx.addIssue({ code: "custom", path: [field], message });

const round1 = (n: number) => Math.round(n * 10) / 10;
const round1Opt = (n: number | null) => (n === null ? null : round1(n));
// Whole numbers only, since the database stores these as integers
const parseWhole = (s: string) => (/^[0-9]+$/.test(s.trim()) ? Number(s.trim()) : null);

// Public free text: basic and accented Latin (no fullwidth or small caps), digits and basic punctuation, no links
const SAFE_TEXT = /^[A-Za-zÀ-ÖØ-öø-ɏ0-9 ,.\-'&/()]+$/u;
// A dot directly followed by a letter reads as a domain, like spamsite.com
const hasLink = (t: string) => /:\/\/|www\.|http|\.\p{L}/iu.test(t);

export const checkoutSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  address: z.string().trim().min(5).max(120),
  city: z.string().trim().min(2).max(60),
  postalCode: z.string().trim().min(3).max(10),
  notes: z.string().max(300).optional(),
  idempotencyKey: z.uuid().optional(),
  expectedTotalCents: z.number().int().min(0).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.union([z.literal(250), z.literal(1000)]),
        qty: z.number().int().min(1).max(10),
      }),
    )
    .min(1)
    .max(10),
});

export const batchSchema = z
  .object({
    productId: z.string().min(1),
    greenKg: z.string(),
    roastedKg: z.string(),
    firstCrack: z.string(),
    drop: z.string(),
    dropTemp: z.string(),
    agtron: z.string(),
    notes: z.string().max(300).optional(),
  })
  .transform((v, ctx) => {
    // Round first so every rule checks the value that gets stored
    const green = round1Opt(parseDecimal(v.greenKg));
    const roasted = round1Opt(parseDecimal(v.roastedKg));
    const fc = parseMmss(v.firstCrack);
    const drop = parseMmss(v.drop);
    const temp = parseWhole(v.dropTemp);
    const agtron = parseWhole(v.agtron);

    if (green === null || green < 0.1 || green > 15) {
      fail(ctx, "greenKg", "Enter 0.1 to 15 kg. The drum holds 15 kg.");
    }
    if (roasted === null || roasted <= 0 || (green !== null && roasted >= green)) {
      fail(ctx, "roastedKg", "Must be less than the green weight.");
    }
    if (fc === null) fail(ctx, "firstCrack", "Use minutes:seconds, like 8:40.");
    // Cross-field rule sits on the second field
    if (drop === null || (fc !== null && drop <= fc)) {
      fail(ctx, "drop", "Drop comes after first crack, like 10:45.");
    }
    if (temp === null || temp < 180 || temp > 240) fail(ctx, "dropTemp", "Enter 180 to 240 °C.");
    if (agtron === null || agtron < 25 || agtron > 110) fail(ctx, "agtron", "Enter 25 to 110.");

    return {
      productId: v.productId,
      greenKg: green ?? 0,
      roastedKg: roasted ?? 0,
      firstCrack: fc ?? 0,
      drop: drop ?? 0,
      dropTemp: temp ?? 0,
      agtron: agtron ?? 0,
      notes: v.notes,
    };
  });

export const productSchema = z
  .object({
    price250: z.string(),
    price1000: z.string(),
    notes: z.string().trim(),
    shelfKg: z.string(),
    active: z.boolean(),
  })
  .transform((v, ctx) => {
    const p250 = parseDollarsToCents(v.price250);
    const p1000 = parseDollarsToCents(v.price1000);
    const shelf = round1Opt(parseDecimal(v.shelfKg));

    if (p250 === null || p250 < 500 || p250 > 10000) {
      fail(ctx, "price250", "Enter a price between $5 and $100.");
    }
    if (p1000 === null || p1000 < 1000 || p1000 > 30000) {
      fail(ctx, "price1000", "Enter a price between $10 and $300.");
    } else if (p250 !== null && p1000 < p250) {
      fail(ctx, "price1000", "Should not be cheaper than 250 g.");
    }
    // Compose accents first so typed letters like e + combining acute pass as one letter
    const notes = v.notes.normalize("NFC");
    if (notes.length < 3 || notes.length > 80) fail(ctx, "notes", "Use 3 to 80 characters.");
    else if (hasLink(notes) || !SAFE_TEXT.test(notes)) {
      fail(ctx, "notes", "Use letters, numbers and , . - ' & / ( ) only, with no links.");
    }
    if (shelf === null || shelf > 15) fail(ctx, "shelfKg", "Enter 0 to 15 kg.");

    return {
      price250: p250 ?? 0,
      price1000: p1000 ?? 0,
      notes,
      shelfKg: shelf ?? 0,
      active: v.active,
    };
  });

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type BatchInput = z.infer<typeof batchSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
