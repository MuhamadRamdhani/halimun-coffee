// Demo catalog and history, mirrored from the admin and store mockups

export const PRODUCTS = [
  {
    slug: "gayo", name: "Gayo", region: "Aceh, Sumatra", coord: "4°38′N", altitudeM: 1500,
    process: "Washed", varietal: "Ateng, Tim Tim", roastLevel: 2, roastLabel: "Light-medium",
    notes: "Jasmine, lemongrass, wild honey", price250Cents: 1900, price1000Cents: 6400,
    active: true, greenStockKg: 18.5, shelfKg: 7, sortOrder: 1,
  },
  {
    slug: "kintamani", name: "Kintamani", region: "Bali", coord: "8°15′S", altitudeM: 1300,
    process: "Natural", varietal: "Kopyol, S795", roastLevel: 3, roastLabel: "Medium",
    notes: "Orange peel, strawberry jam, palm sugar", price250Cents: 2100, price1000Cents: 7200,
    active: true, greenStockKg: 6.0, shelfKg: 5, sortOrder: 2,
  },
  {
    slug: "toraja", name: "Toraja", region: "South Sulawesi", coord: "3°03′S", altitudeM: 1600,
    process: "Wet-hulled", varietal: "Typica, S795", roastLevel: 4, roastLabel: "Medium-dark",
    notes: "Dark chocolate, cedar, molasses", price250Cents: 1800, price1000Cents: 6000,
    active: true, greenStockKg: 22.0, shelfKg: 6, sortOrder: 3,
  },
  {
    slug: "flores-bajawa", name: "Flores Bajawa", region: "East Nusa Tenggara", coord: "8°47′S", altitudeM: 1400,
    process: "Washed", varietal: "S795, Typica", roastLevel: 3, roastLabel: "Medium",
    notes: "Brown sugar, nutmeg, red apple", price250Cents: 2000, price1000Cents: 6800,
    active: false, greenStockKg: 0, shelfKg: 0, sortOrder: 4,
  },
] as const;

export type SeedSlug = (typeof PRODUCTS)[number]["slug"];

export type SeedOrder = {
  number: number;
  name: string;
  city: string;
  address: string;
  status: "new" | "roasting" | "packed" | "shipped";
  items: { slug: SeedSlug; size: 250 | 1000; qty: number }[];
  // Older orders: days before the previous roast day, plus WIB wall-clock time
  daysBeforeRoast?: number;
  hour?: number;
  minute?: number;
};

// Listed newest first; the nine "new" orders are spread over the current week
export const SEED_ORDERS: SeedOrder[] = [
  { number: 1062, name: "Rina Hartono", city: "Bandung", address: "Jl. Dago 112", status: "new", items: [{ slug: "gayo", size: 250, qty: 2 }] },
  { number: 1061, name: "Tom Becker", city: "Jakarta", address: "Jl. Kemang Raya 8", status: "new", items: [{ slug: "kintamani", size: 1000, qty: 1 }] },
  { number: 1060, name: "Ayu Lestari", city: "Yogyakarta", address: "Jl. Kaliurang km 6", status: "new", items: [{ slug: "toraja", size: 250, qty: 1 }, { slug: "gayo", size: 250, qty: 1 }] },
  { number: 1059, name: "Kevin Wijaya", city: "Surabaya", address: "Jl. Darmo 45", status: "new", items: [{ slug: "gayo", size: 1000, qty: 1 }] },
  { number: 1058, name: "Mei Tanaka", city: "Denpasar", address: "Jl. Tukad Badung 3", status: "new", items: [{ slug: "kintamani", size: 250, qty: 2 }] },
  { number: 1057, name: "Dimas Prakoso", city: "Bandung", address: "Jl. Riau 27", status: "new", items: [{ slug: "toraja", size: 1000, qty: 1 }] },
  { number: 1056, name: "Nadia Putri", city: "Jakarta", address: "Jl. Senopati 61", status: "new", items: [{ slug: "gayo", size: 250, qty: 1 }, { slug: "kintamani", size: 250, qty: 1 }, { slug: "toraja", size: 250, qty: 1 }] },
  { number: 1055, name: "Oliver Grant", city: "Jakarta", address: "Jl. Sudirman 52", status: "new", items: [{ slug: "kintamani", size: 250, qty: 1 }] },
  { number: 1054, name: "Siti Rahma", city: "Malang", address: "Jl. Ijen 14", status: "new", items: [{ slug: "gayo", size: 250, qty: 3 }] },
  { number: 1053, name: "Fajar Nugroho", city: "Bogor", address: "Jl. Pajajaran 90", status: "roasting", items: [{ slug: "toraja", size: 250, qty: 2 }], daysBeforeRoast: 1, hour: 18, minute: 40 },
  { number: 1052, name: "Laras Ayuningtyas", city: "Bandung", address: "Jl. Setiabudi 201", status: "roasting", items: [{ slug: "gayo", size: 1000, qty: 1 }], daysBeforeRoast: 1, hour: 15, minute: 22 },
  { number: 1051, name: "Andre Kurnia", city: "Semarang", address: "Jl. Pandanaran 33", status: "packed", items: [{ slug: "kintamani", size: 250, qty: 1 }, { slug: "gayo", size: 250, qty: 1 }], daysBeforeRoast: 2, hour: 9, minute: 5 },
  { number: 1050, name: "Sarah Lim", city: "Jakarta", address: "Jl. Gunawarman 9", status: "shipped", items: [{ slug: "toraja", size: 250, qty: 1 }], daysBeforeRoast: 4, hour: 12, minute: 31 },
  { number: 1049, name: "Budi Santoso", city: "Bandung", address: "Jl. Burangrang 5", status: "shipped", items: [{ slug: "gayo", size: 250, qty: 2 }], daysBeforeRoast: 5, hour: 10, minute: 14 },
  { number: 1048, name: "Clara Wibowo", city: "Depok", address: "Jl. Margonda 300", status: "shipped", items: [{ slug: "kintamani", size: 1000, qty: 1 }], daysBeforeRoast: 6, hour: 17, minute: 56 },
];

export type BatchTemplate = {
  slug: "gayo" | "kintamani" | "toraja";
  greenKg: number;
  roastedKg: number;
  firstCrackSec: number;
  dropSec: number;
  dropTempC: number;
  agtron: number;
  notes: string;
};

const b = (
  slug: BatchTemplate["slug"], greenKg: number, roastedKg: number,
  fc: number, drop: number, dropTempC: number, agtron: number, notes = "",
): BatchTemplate => ({ slug, greenKg, roastedKg, firstCrackSec: fc, dropSec: drop, dropTempC, agtron, notes });

// Eight prior roast days, oldest first; the last two are the mockup rows exactly
export const BATCH_TEMPLATES: BatchTemplate[][] = [
  [b("gayo", 11, 9.3, 515, 635, 205, 59), b("kintamani", 9.5, 7.9, 500, 612, 203, 64), b("toraja", 11, 9.1, 535, 665, 208, 55)],
  [b("gayo", 12, 10.1, 520, 640, 206, 60), b("kintamani", 10, 8.4, 505, 618, 204, 63), b("toraja", 11, 9.4, 540, 668, 209, 54)],
  [b("gayo", 11, 9.2, 518, 638, 206, 59), b("kintamani", 9, 7.4, 498, 610, 203, 65), b("toraja", 10.5, 9.0, 538, 662, 208, 56)],
  [b("gayo", 12, 10.1, 522, 645, 207, 58), b("kintamani", 10, 8.4, 508, 622, 205, 62), b("toraja", 13, 10.9, 545, 672, 210, 53)],
  [b("gayo", 12, 10.1, 519, 641, 206, 60), b("kintamani", 10, 8.4, 502, 615, 204, 63), b("toraja", 12.5, 10.3, 542, 666, 209, 55)],
  [b("gayo", 13, 11, 521, 643, 207, 59), b("kintamani", 11, 9.2, 506, 620, 205, 62), b("toraja", 13, 11, 548, 674, 210, 54)],
  [
    b("gayo", 12, 10.0, 520, 645, 207, 58),
    b("kintamani", 12, 10.2, 505, 620, 205, 61),
    b("toraja", 12, 9.9, 540, 665, 208, 55),
  ],
  [
    b("gayo", 12, 10.1, 515, 640, 206, 60, "Clean cup. Try 10 s more development."),
    b("kintamani", 10, 8.4, 500, 615, 204, 63, "Fruit holds up well."),
    b("toraja", 12, 9.9, 535, 670, 209, 54, "Heavy body, good for espresso."),
  ],
];
