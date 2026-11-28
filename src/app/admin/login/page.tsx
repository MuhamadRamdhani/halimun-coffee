import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { getSession } from "@/server/session";
import { LoginForms } from "./LoginForms";
import { LoginRidge } from "./LoginRidge";

export const metadata: Metadata = { title: "Sign in · Halimun admin", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const target = safeNext(Array.isArray(next) ? next[0] : next);
  // A signed-in visitor has nothing to do here
  if (await getSession()) redirect(target);

  return (
    <main className="grid min-h-svh min-[821px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="relative grid min-h-[260px] content-between gap-10 overflow-hidden bg-deep p-[clamp(28px,5vw,64px)] text-on-deep">
        <p className="relative font-mono text-[0.7rem] uppercase tracking-[0.08em] text-on-deep-2">
          Halimun Coffee Roasters
        </p>
        <div className="relative grid gap-4">
          <h2 className="font-display text-[clamp(2.4rem,5.5vw,4.6rem)] font-extrabold leading-[0.92] tracking-[-0.04em] [font-variation-settings:'wdth'_120]">
            Roast day<br />starts here.
          </h2>
          <p className="max-w-[30rem] text-on-deep-2">
            Orders from the store, the roast plan, batch logs and bean prices in one place.
          </p>
        </div>
        <LoginRidge />
      </div>
      <LoginForms next={target} />
    </main>
  );
}
