import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { chromium } from "@playwright/test";

// Records the main flow with on-screen captions. Usage: DEMO_URL=https://<demo-url> npx tsx scripts/record-demo.ts
const BASE = (process.env.DEMO_URL ?? "http://localhost:3200").replace(/\/$/, "");
const OUT_DIR = "demo";
const TMP_DIR = `${OUT_DIR}/tmp`;
const WEBM = `${OUT_DIR}/halimun-demo.webm`;

// Caption overlay lives in the page, so it is re-created after every navigation from sessionStorage
const overlay = () => {
  const draw = () => {
    const text = sessionStorage.getItem("demo-caption");
    let el = document.getElementById("demo-caption");
    if (!text) return el?.remove();
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      el.setAttribute("style", [
        "position:fixed", "left:50%", "bottom:28px", "transform:translateX(-50%)", "z-index:2147483647",
        "background:rgba(15,27,22,0.92)", "color:#fff", "padding:12px 22px", "border-radius:8px",
        "font:600 22px/1.2 system-ui,sans-serif", "letter-spacing:0.01em", "pointer-events:none",
        "box-shadow:0 8px 28px rgba(0,0,0,0.35)",
      ].join(";"));
      document.documentElement.appendChild(el);
    }
    el.textContent = text;
  };
  document.addEventListener("DOMContentLoaded", draw);
  window.addEventListener("demo-caption", draw);
};

function convert() {
  const probe = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  if (probe.status !== 0) {
    console.log("ffmpeg was not found, so only the .webm was written.");
    console.log("Install it (for example `winget install ffmpeg` or `brew install ffmpeg`) and run:");
    console.log(`  ffmpeg -i ${WEBM} -c:v libx264 -pix_fmt yuv420p ${OUT_DIR}/halimun-demo.mp4`);
    console.log(`  ffmpeg -i ${WEBM} -vf "fps=12,scale=800:-1:flags=lanczos" ${OUT_DIR}/halimun-demo.gif`);
    return;
  }
  const run = (args: string[]) => spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
  run(["-i", WEBM, "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT_DIR}/halimun-demo.mp4`]);
  run(["-i", WEBM, "-vf", "fps=12,scale=800:-1:flags=lanczos", `${OUT_DIR}/halimun-demo.gif`]);
  console.log(`Wrote ${OUT_DIR}/halimun-demo.mp4 and ${OUT_DIR}/halimun-demo.gif`);
}

async function main() {
  rmSync(TMP_DIR, { recursive: true, force: true });
  mkdirSync(TMP_DIR, { recursive: true });

  const browser = await chromium.launch({ slowMo: 400 });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: TMP_DIR, size: { width: 1280, height: 800 } },
    baseURL: BASE,
  });
  await context.addInitScript(overlay);
  const page = await context.newPage();
  const video = page.video();

  const caption = async (text: string) => {
    await page.evaluate((t) => {
      sessionStorage.setItem("demo-caption", t);
      window.dispatchEvent(new Event("demo-caption"));
    }, text);
  };

  try {
    await page.goto("/");
    await caption("1. Order on the store");
    const gayo = page.locator("article[data-card]").filter({ hasText: "Gayo" });
    await gayo.scrollIntoViewIfNeeded();
    await gayo.getByRole("button", { name: "Add to bag" }).click();
    await gayo.getByRole("button", { name: "Add to bag" }).click();
    await page.getByRole("button", { name: /^Bag,/ }).first().click();
    await page.getByRole("link", { name: "Checkout" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await page.getByRole("link", { name: "See this order in the admin demo" }).waitFor({ timeout: 30_000 });
    await caption("1. Order on the store");
    await page.waitForTimeout(1200);

    await page.getByRole("link", { name: "See this order in the admin demo" }).click();
    await page.getByRole("button", { name: "Enter the demo as owner" }).click();
    await page.getByRole("dialog").waitFor();
    await caption("2. It lands in the admin");
    await page.waitForTimeout(1800);

    await caption("3. Move it through roasting");
    await page.getByRole("dialog").getByRole("button", { name: "Start roasting" }).click();
    await page.getByRole("dialog").locator('[data-tone="roasting"]').waitFor();
    await page.waitForTimeout(1500);
    await page.getByRole("dialog").getByRole("button", { name: "Mark as packed" }).click();
    await page.getByRole("dialog").locator('[data-tone="packed"]').waitFor();
    await page.waitForTimeout(1500);
  } finally {
    // The video file is finalised when the context closes, and saveAs needs the browser still open
    await context.close();
    await video?.saveAs(WEBM);
    await browser.close();
  }

  rmSync(TMP_DIR, { recursive: true, force: true });
  const size = statSync(WEBM).size;
  if (size === 0) throw new Error("The recording is empty");
  console.log(`Wrote ${WEBM} (${Math.round(size / 1024)} KB)`);
  convert();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : "Recording failed");
  process.exit(1);
});
