"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useToast } from "@/components/ui/Toast";
import type { BagSize } from "@/lib/pricing";
import type { StoreProduct } from "@/server/services/store";
import { BeanCard } from "./BeanCard";
import { useCart } from "./CartProvider";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function BeanGrid({ products }: { products: StoreProduct[] }) {
  const grid = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const { add } = useCart();

  // Cards rise into place; opacity is never animated so the text stays readable
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-card]", {
        y: 32,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.08,
        scrollTrigger: { trigger: grid.current, start: "top 85%", once: true },
      });
    },
    { scope: grid },
  );

  const onAdd = (productId: string, size: BagSize) => {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    add(productId, size);
    toast(`Added ${p.name}, ${size === 1000 ? "1 kg" : "250 g"} to your bag`);
  };

  return (
    <div ref={grid} className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[1000px]:grid-cols-3">
      {products.map((p) => (
        <BeanCard key={p.id} product={p} onAdd={onAdd} seed={p.sortOrder * 4 - 1} />
      ))}
    </div>
  );
}
