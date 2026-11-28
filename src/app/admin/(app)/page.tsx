import { requireSession } from "@/server/session";

export const dynamic = "force-dynamic";

// Placeholder until the admin shell and overview land
export default async function AdminOverviewPage() {
  await requireSession();
  return <h1 className="wrap py-10 font-display text-[2rem] font-bold">Overview</h1>;
}
