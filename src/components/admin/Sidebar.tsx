"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { signOut } from "@/app/admin/login/actions";
import { ResetDemoButton } from "./ResetDemoButton";

const icon = "size-[18px] flex-none fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]";

const ITEMS: { href: string; label: string; exact?: boolean; badge?: boolean; icon: ReactNode }[] = [
  { href: "/admin", label: "Overview", exact: true, icon: <path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z" /> },
  {
    href: "/admin/orders",
    label: "Orders",
    badge: true,
    icon: (
      <>
        <path d="M6 7h12l-1 13H7z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </>
    ),
  },
  {
    href: "/admin/batches",
    label: "Roast batches",
    icon: (
      <>
        <path d="M4 18c2-6 6-10 16-12" />
        <path d="M4 18h16" />
        <circle cx="15" cy="9" r="1.5" />
      </>
    ),
  },
  {
    href: "/admin/beans",
    label: "Beans",
    icon: (
      <>
        <ellipse cx="12" cy="12" rx="6" ry="8.5" transform="rotate(25 12 12)" />
        <path d="M10 4.5c-1 5 4 9 3 15" />
      </>
    ),
  },
];

// Active marker: a left bar on the sidebar, an underline on the mobile top nav
const activeMarker =
  "aria-[current=page]:bg-on-deep/[0.08] aria-[current=page]:text-on-deep aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:-left-3.5 aria-[current=page]:before:w-[3px] aria-[current=page]:before:rounded-r-[2px] aria-[current=page]:before:bg-cherry aria-[current=page]:before:content-[''] max-[900px]:aria-[current=page]:before:inset-x-2.5 max-[900px]:aria-[current=page]:before:inset-y-auto max-[900px]:aria-[current=page]:before:-bottom-2.5 max-[900px]:aria-[current=page]:before:h-[3px] max-[900px]:aria-[current=page]:before:w-auto max-[900px]:aria-[current=page]:before:rounded-b-none max-[900px]:aria-[current=page]:before:rounded-t-[2px]";

export function Sidebar({ newCount }: { newCount: number }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);

  // Keep the active item visible in the scrolling mobile nav
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    nav.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView(reduce ? { inline: "nearest", block: "nearest" } : { inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [pathname]);
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="sticky top-0 z-20 flex h-svh flex-col gap-7 bg-deep py-[22px] pl-[max(14px,env(safe-area-inset-left,0px))] pr-3.5 text-on-deep max-[900px]:h-auto max-[900px]:flex-row max-[900px]:items-center max-[900px]:gap-3.5 max-[900px]:py-2.5 max-[900px]:pl-[max(16px,env(safe-area-inset-left,0px))] max-[900px]:pr-[max(16px,env(safe-area-inset-right,0px))]">
      <Link href="/admin" className="grid gap-0.5 px-2.5 no-underline max-[900px]:shrink-0 max-[900px]:p-0">
        <b className="font-display text-[1.3rem] font-extrabold leading-none tracking-[-0.02em] [font-variation-settings:'wdth'_125]">Halimun</b>
        <span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-on-deep-2 max-[900px]:hidden">Roastery admin</span>
      </Link>
      <nav ref={nav} aria-label="Admin" className="grid gap-0.5 max-[900px]:-my-2.5 max-[900px]:flex max-[900px]:min-w-0 max-[900px]:flex-1 max-[900px]:overflow-x-auto max-[900px]:py-2.5 max-[900px]:[scrollbar-width:none]">
        {ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex shrink-0 items-center gap-2.5 rounded-[4px] px-2.5 py-[9px] font-medium text-on-deep-2 no-underline transition-colors duration-150 max-[900px]:py-[7px] [@media(hover:hover)_and_(pointer:fine)]:hover:text-on-deep ${activeMarker}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden className={icon}>{item.icon}</svg>
              <span className="whitespace-nowrap max-[560px]:sr-only max-[560px]:group-aria-[current=page]:not-sr-only">{item.label}</span>
              {item.badge && newCount > 0 && (
                <span aria-label={`${newCount} new orders`} className="ml-auto rounded-[3px] bg-cherry px-1.5 py-px font-mono text-[0.7rem] text-on-cherry">
                  {newCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      {/* Mobile top nav only: the footer is hidden under 900px */}
      <div data-testid="mobile-actions" className="ml-auto hidden shrink-0 items-center gap-1 max-[900px]:flex">
        <ResetDemoButton compact />
        <form action={signOut}>
          <button type="submit" aria-label="Sign out" className="grid size-9 cursor-pointer place-items-center rounded-[4px] text-on-deep-2 transition-colors hover:text-on-deep">
            <svg viewBox="0 0 24 24" aria-hidden className={icon}>
              <path d="M10 5H6v14h4" />
              <path d="M14 8l4 4-4 4M18 12H9" />
            </svg>
          </button>
        </form>
      </div>
      <div className="mt-auto grid gap-3.5 px-2.5 text-[0.82rem] text-on-deep-2 max-[900px]:hidden">
        <p>Demo data. Changes reset every day around midnight WIB.</p>
        <ResetDemoButton />
        <div className="flex items-center gap-2.5 text-on-deep">
          <span aria-hidden className="grid size-[30px] place-items-center rounded-full bg-on-deep/15 font-mono text-[0.72rem]">DO</span>
          <div>
            Demo owner
            <small className="block text-[0.75rem] text-on-deep-2">owner@halimun.demo</small>
          </div>
        </div>
        <form action={signOut}>
          <button type="submit" className="cursor-pointer p-0 font-display text-[0.9rem] font-semibold text-on-deep-2 transition-colors hover:text-on-deep">
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
