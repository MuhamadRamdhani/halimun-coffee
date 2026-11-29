import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/admin/Sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin", useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/admin/(app)/reset-action", () => ({ resetDemoAction: async () => ({ ok: true }) }));
vi.mock("@/app/admin/login/actions", () => ({ signOut: async () => {} }));

describe("Sidebar", () => {
  it("gives every nav link an accessible name and keeps labels in the DOM on mobile", () => {
    const { container } = render(<Sidebar newCount={3} />);
    const links = container.querySelectorAll("nav a");
    expect(links).toHaveLength(4);
    for (const a of links) {
      expect(a.textContent?.trim()).toBeTruthy();
      const label = a.querySelector("span");
      expect(label?.className).toContain("max-[560px]:sr-only");
      expect(label?.className).not.toContain("max-[560px]:hidden");
    }
    expect(screen.getByRole("link", { name: /Overview/ })).toHaveAttribute("aria-current", "page");
  });

  it("offers sign out on mobile and hides the badge at zero", () => {
    const { rerender } = render(<Sidebar newCount={0} />);
    expect(screen.getByLabelText("Sign out")).toBeInTheDocument();
    expect(screen.queryByLabelText(/new orders/)).toBeNull();
    rerender(<Sidebar newCount={2} />);
    expect(screen.getByLabelText("2 new orders")).toBeInTheDocument();
  });

  it("keeps Reset demo reachable in the mobile top nav", async () => {
    const { container } = render(<Sidebar newCount={0} />);
    const mobile = container.querySelector("[data-testid=mobile-actions]") as HTMLElement;
    expect(mobile).not.toBeNull();
    expect(mobile.className).toContain("max-[900px]:flex");
    // The pinned group must sit outside the horizontally scrolling nav
    const nav = container.querySelector("nav") as HTMLElement;
    expect(nav.contains(mobile)).toBe(false);
    expect(nav.className).toContain("max-[900px]:overflow-x-auto");
    expect(nav.className).toContain("max-[900px]:min-w-0");
    expect(mobile.className).toContain("shrink-0");
    expect(container.querySelector("aside")?.className).not.toContain("overflow-x-auto");
    for (const label of container.querySelectorAll("nav a span.whitespace-nowrap")) expect(label).toBeTruthy();
    const trigger = within(mobile).getByRole("button", { name: "Reset demo data" });
    expect(within(mobile).getByLabelText("Sign out")).toBeInTheDocument();
    await userEvent.click(trigger);
    expect(screen.getAllByText("Reset all demo data?")).toHaveLength(1);
  });
});

describe("Sidebar active item scroll", () => {
  const original = window.matchMedia;
  const originalScroll = Element.prototype.scrollIntoView;
  afterEach(() => {
    window.matchMedia = original;
    Element.prototype.scrollIntoView = originalScroll;
  });
  const media = (reduce: boolean) =>
    ((q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;

  it("scrolls the active link into view on mount, smooth by default", () => {
    const spy = vi.fn();
    Element.prototype.scrollIntoView = spy;
    window.matchMedia = media(false);
    render(<Sidebar newCount={0} />);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.contexts[0]).toBe(screen.getByRole("link", { name: /Overview/ }));
    expect(spy).toHaveBeenCalledWith({ inline: "nearest", block: "nearest", behavior: "smooth" });
  });

  it("skips the smooth behaviour under reduced motion", () => {
    const spy = vi.fn();
    Element.prototype.scrollIntoView = spy;
    window.matchMedia = media(true);
    render(<Sidebar newCount={0} />);
    expect(spy).toHaveBeenCalledWith({ inline: "nearest", block: "nearest" });
  });
});
