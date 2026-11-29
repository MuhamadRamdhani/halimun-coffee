import { describe, expect, it } from "vitest";
import { batchSchema, checkoutSchema, loginSchema, productSchema } from "@/lib/validation";

type Result = { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } };
const errs = (r: Result) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));

const goodBatch = {
  productId: "p1",
  greenKg: "12,0",
  roastedKg: "10,1",
  firstCrack: "8:40",
  drop: "10:45",
  dropTemp: "212",
  agtron: "62",
  notes: "",
};

describe("batchSchema", () => {
  it("accepts comma decimals and outputs numbers", () => {
    const r = batchSchema.safeParse(goodBatch);
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ greenKg: 12, roastedKg: 10.1, firstCrack: 520, drop: 645, dropTemp: 212, agtron: 62 });
  });
  it("rejects green over the drum", () => {
    expect(errs(batchSchema.safeParse({ ...goodBatch, greenKg: "16" })).greenKg).toBe(
      "Enter 0.1 to 15 kg. The drum holds 15 kg.",
    );
  });
  it("rejects roasted not below green", () => {
    expect(errs(batchSchema.safeParse({ ...goodBatch, roastedKg: "12" })).roastedKg).toBe(
      "Must be less than the green weight.",
    );
  });
  it("rejects drop at or before first crack", () => {
    expect(errs(batchSchema.safeParse({ ...goodBatch, drop: "8:40" })).drop).toBe(
      "Drop comes after first crack, like 10:45.",
    );
  });
  it("validates weights after rounding to 1 decimal", () => {
    const a = errs(batchSchema.safeParse({ ...goodBatch, greenKg: "12.04", roastedKg: "12.01" }));
    expect(a.roastedKg).toBe("Must be less than the green weight.");
    const b = errs(batchSchema.safeParse({ ...goodBatch, roastedKg: "0.04" }));
    expect(b.roastedKg).toBeDefined();
  });
  it("requires whole temp and agtron", () => {
    expect(errs(batchSchema.safeParse({ ...goodBatch, dropTemp: "206.5" })).dropTemp).toBe("Enter 180 to 240 °C.");
    expect(errs(batchSchema.safeParse({ ...goodBatch, agtron: "58.5" })).agtron).toBe("Enter 25 to 110.");
  });
  it("rejects bad first crack, temp and agtron", () => {
    const e = errs(batchSchema.safeParse({ ...goodBatch, firstCrack: "8:60", dropTemp: "300", agtron: "10" }));
    expect(e.firstCrack).toBe("Use minutes:seconds, like 8:40.");
    expect(e.dropTemp).toBe("Enter 180 to 240 °C.");
    expect(e.agtron).toBe("Enter 25 to 110.");
  });
});

const goodProduct = { price250: "19.50", price1000: "65", notes: "Cacao, citrus", shelfKg: "5", active: true };

describe("productSchema notes charset", () => {
  const notes = (n: string) => errs(productSchema.safeParse({ ...goodProduct, notes: n })).notes;
  it("allows letters, accents, digits and basic punctuation", () => {
    expect(notes("Cocoa, citrus & crème brûlée (3/4) - O'Neil.")).toBeUndefined();
  });
  it("accepts accented Latin typed as decomposed letters, and stores the normalized form", () => {
    expect(notes("café crème, brûlée")).toBeUndefined();
    const r = productSchema.safeParse({ ...goodProduct, notes: "café crème" });
    expect(r.data?.notes).toBe("café crème");
  });
  it("allows a sentence dot followed by a space", () => {
    expect(notes("Notes of choc. orange")).toBeUndefined();
  });
  it("rejects urls and markup", () => {
    for (const bad of [
      "visit spamsite.com now",
      "spam.io/deal",
      "zalgo t̵͈́ë̶́xt",
      "𝐁𝐔𝐘 𝐍𝐎𝐖",
      "Сocoa сitrus",
      "cocoaㅤㅤㅤ notes",
      "ＢＵＹ ＮＯＷ",
      "ꜱᴘᴀᴍ ʙᴜʏ",
    ]) {
      expect(notes(bad)).toBeTruthy();
    }
    for (const bad of ["see http bad", "go to www.spam.com", "a://b cde", "<b>bold</b>", "buy now!!!", "a@b.com x"]) {
      expect(notes(bad)).toBeTruthy();
    }
  });
});

describe("productSchema", () => {
  it("accepts and converts to cents", () => {
    const r = productSchema.safeParse(goodProduct);
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ price250: 1950, price1000: 6500, shelfKg: 5, active: true });
  });
  it("rejects a low 250 g price", () => {
    expect(errs(productSchema.safeParse({ ...goodProduct, price250: "4.99" })).price250).toBe(
      "Enter a price between $5 and $100.",
    );
  });
  it("rejects 1 kg cheaper than 250 g", () => {
    expect(errs(productSchema.safeParse({ ...goodProduct, price250: "20", price1000: "15" })).price1000).toBe(
      "Should not be cheaper than 250 g.",
    );
  });
  it("rejects short notes and big shelf", () => {
    const e = errs(productSchema.safeParse({ ...goodProduct, notes: "ab", shelfKg: "16" }));
    expect(e.notes).toBe("Use 3 to 80 characters.");
    expect(e.shelfKg).toBe("Enter 0 to 15 kg.");
  });
});

const goodCheckout = {
  name: "Rina",
  email: "rina@example.com",
  address: "Jl. Braga 1",
  city: "Bandung",
  postalCode: "40111",
  items: [{ productId: "p1", size: 250, qty: 1 }],
};

describe("checkoutSchema", () => {
  it("accepts a valid order", () => {
    expect(checkoutSchema.safeParse(goodCheckout).success).toBe(true);
  });
  it("rejects empty items and qty 11", () => {
    expect(checkoutSchema.safeParse({ ...goodCheckout, items: [] }).success).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...goodCheckout, items: [{ productId: "p1", size: 250, qty: 11 }] }).success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("needs email and password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "nope", password: "" }).success).toBe(false);
  });
});

describe("seed data", () => {
  it("keeps every bean note valid under the notes rules", async () => {
    const { PRODUCTS } = await import("@/server/seed-data");
    for (const p of PRODUCTS) {
      expect(errs(productSchema.safeParse({ ...goodProduct, notes: p.notes })).notes).toBeUndefined();
    }
  });
});
