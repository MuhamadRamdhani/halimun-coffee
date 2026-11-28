"use client";

import { useEffect, useRef } from "react";

const LAYERS = [
  { base: 0.35, amp: 0.2, a: 0.05, s: 1.3 },
  { base: 0.55, amp: 0.16, a: 0.08, s: 2.7 },
  { base: 0.75, amp: 0.12, a: 0.12, s: 4.4 },
];

// Decorative ridge for the login art panel, redrawn on resize and color scheme change
export function LoginRidge() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--on-deep").trim();
      for (const L of LAYERS) {
        ctx.globalAlpha = L.a;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W + 4; x += 4) {
          const u = (x / W) * Math.PI * 2;
          const n =
            Math.sin(u + L.s) * 0.5 + Math.sin(u * 2.3 + L.s * 1.7) * 0.3 + Math.sin(u * 5.1 + L.s) * 0.2;
          ctx.lineTo(x, H * L.base - n * H * L.amp);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", draw);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", draw);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[55%] w-full" />;
}
