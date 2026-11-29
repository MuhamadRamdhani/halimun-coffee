"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { StatusPage } from "@/components/ui/StatusPage";

// Store error page; it also catches the store layout, which reads the database
export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StatusPage code="Something went wrong" title="The roaster hiccuped">
      <p>The page could not load. The demo database may be waking up, so try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClass("primary")}>
          Try again
        </button>
        <Link href="/" className={buttonClass("ghost")}>
          Back to the store
        </Link>
      </div>
    </StatusPage>
  );
}
