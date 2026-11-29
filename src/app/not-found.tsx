import Link from "next/link";
import { StatusPage } from "@/components/ui/StatusPage";
import { buttonClass } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <StatusPage code="404" title="This page went missing">
      <p>The link may be old, or the demo data was reset. The beans are still roasting.</p>
      <Link href="/" className={buttonClass("primary", { className: "justify-self-start" })}>
        Back to the store
      </Link>
    </StatusPage>
  );
}
