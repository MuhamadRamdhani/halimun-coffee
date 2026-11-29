"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { StatusPage } from "@/components/ui/StatusPage";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StatusPage code="Admin" title="This screen failed to load">
      <p>The demo database may be waking up. Try again, or go back to the overview.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClass("primary")}>
          Try again
        </button>
        <Link href="/admin" className={buttonClass("ghost")}>
          Admin overview
        </Link>
      </div>
    </StatusPage>
  );
}
