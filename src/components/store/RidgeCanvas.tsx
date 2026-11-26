"use client";

import { useEffect, useRef } from "react";

const LAYERS = [
  { base: 0.36, amp: 0.17, a: 0.1, s: [1.3, 4.1, 2.2, 0.4] },
  { base: 0.5, amp: 0.15, a: 0.2, s: [2.7, 0.6, 5.3, 1.9] },
  { base: 0.64, amp: 0.13, a: 0.42, s: [4.4, 3.3, 1.1, 2.8] },
  { base: 0.8, amp: 0.1, a: 1.0, s: [0.9, 5.8, 3.7, 4.6] },
];

export function RidgeCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;

    let frame = 0;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--deep").trim();
      for (const L of LAYERS) {
        ctx.globalAlpha = L.a;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W + 4; x += 4) {
          const u = (x / W) * Math.PI * 2;
          const n =
            Math.sin(u + L.s[0]) * 0.5 +
            Math.sin(u * 2.3 + L.s[1]) * 0.3 +
            Math.sin(u * 5.1 + L.s[2]) * 0.16 +
            Math.sin(u * 14 + L.s[3]) * 0.04;
          ctx.lineTo(x, H * L.base - n * H * L.amp);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    // Redraw when the OS color scheme flips so the ridge picks up the new --deep
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mq.removeEventListener("change", schedule);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 block h-full w-full" />;
}
