// QA pass for the Arrow prototype: every practice type × every screen size × every module.
// Checks for page crashes, console errors, horizontal overflow, unlabeled controls, and tiny tap targets on touch screens.
//
//   npm run build && npx next start -p 3100 &
//   node scripts/qa.mjs [baseUrl] [--shots dir]
//
// Uses the Playwright that is installed globally (NODE_PATH=$(npm root -g)) or locally.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const pw = require("playwright");

const args = process.argv.slice(2);
const BASE = args.find((a) => a.startsWith("http")) ?? "http://localhost:3100";
const shotsAt = args.indexOf("--shots");
const SHOTS = shotsAt >= 0 ? args[shotsAt + 1] : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const SPECIALTIES = ["primary-care", "dermatology", "med-spa", "functional-medicine", "veterinary", "surgery-center"];
const SIZES = {
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  ipadPortrait: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true },
  ipadLandscape: { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1280, height: 800 } },
  desktop: { viewport: { width: 1440, height: 900 } },
};
// --browser webkit runs Safari's engine at iPhone and iPad sizes (portrait and landscape), the way people use those devices.
const ENGINE = args.includes("--browser") ? args[args.indexOf("--browser") + 1] : "chromium";
if (ENGINE === "webkit") for (const k of ["laptop", "desktop"]) delete SIZES[k];
const ROUTES = process.env.QA_ROUTES ? process.env.QA_ROUTES.split(",") : ["/", "/patients", "@patient", "@visit", "/inbox", "/results", "/schedule", "/schedule?tab=desk", "/schedule?tab=reminders", "/rcm", "/crm", "/pharmacy", "/finance", "/owner", "/settings", "/portal", "/portal?tab=book", "/onboarding", "/surgery", "/surgery?tab=prep", "/surgery?tab=cards", "/surgery?tab=implants", "@case", "/tracker"];

// Accessibility scan (axe-core, WCAG 2.2 AA, serious and critical findings) at phone and desktop size, when axe-core is installed.
let AXE = null;
try { AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch { console.log("axe-core not installed: skipping the accessibility scan"); }
async function axeScan(page) {
  await page.addScriptTag({ content: AXE });
  return page.evaluate(async () => {
    const r = await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });
    return r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} ×${v.nodes.length} (${v.nodes[0].target.join(" ")})`);
  });
}

const problems = [];
const note = (where, what) => { problems.push(`${where}: ${what}`); console.log(`  ✗ ${where.split("/").slice(2).join("/") || "/"} ${what}`); };

async function audit(page) {
  return page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = { overflow: [], unlabeled: [], small: [] };
    const scrolls = (el) => { for (let q = el.parentElement; q; q = q.parentElement) { if (/(auto|scroll|hidden)/.test(getComputedStyle(q).overflowX)) return true; } return false; };
    document.querySelectorAll("body *").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > W + 1 && !scrolls(el) && getComputedStyle(el).position !== "fixed") out.overflow.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} (${Math.round(r.right)}px)`);
    });
    document.querySelectorAll("button, a[href], input, select, textarea").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || getComputedStyle(el).visibility === "hidden") return;
      const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.getAttribute("placeholder") || "").trim()
        || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.closest("label")?.textContent?.trim();
      if (!name && el.type !== "hidden") out.unlabeled.push(el.outerHTML.slice(0, 80));
      // Calendar blocks are sized by visit length (a 15-minute visit is short by design), so they are exempt.
      if ((el.tagName === "BUTTON" || el.classList.contains("btn")) && !el.classList.contains("slot") && (r.height < 24 || r.width < 24)) out.small.push(`${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 20)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    });
    // Text can run past its box (a long word, a wide glyph) while every element fits, so check text too.
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
      if (r.width > 0 && r.right > W + 1 && !scrolls(n.parentElement) && !/(auto|scroll|hidden)/.test(getComputedStyle(n.parentElement).overflowX)) out.overflow.push(`text in ${n.parentElement.tagName.toLowerCase()}.${String(n.parentElement.className).split(" ")[0]} "${n.textContent.trim().slice(0, 30)}" (${Math.round(r.right)}px)`);
    }
    if (!out.overflow.length && document.documentElement.scrollWidth > W) out.overflow.push(`fixed: ${[...document.querySelectorAll("body *")].filter((el) => getComputedStyle(el).position === "fixed" && el.getBoundingClientRect().right > W + 1).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} (${Math.round(el.getBoundingClientRect().right)}px)`).slice(0, 5).join(", ")}`);
    out.overflow = [...new Set(out.overflow)].slice(0, 5);
    out.unlabeled = out.unlabeled.slice(0, 5);
    out.small = [...new Set(out.small)].slice(0, 5);
    return { ...out, scrollW: document.documentElement.scrollWidth, W };
  });
}

const browser = await pw[ENGINE].launch();
console.log(`Engine: ${ENGINE}, sizes: ${Object.keys(SIZES).join(", ")}`);
for (const spec of SPECIALTIES) {
  for (const [size, opts] of Object.entries(SIZES)) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    // Safari reports a link prefetch (?_rsc=) that is cancelled when the page navigates away as an "access control" error; it is not a real failure.
    const prefetchCancel = /_rsc=\S*.*access control checks/;
    page.on("pageerror", (e) => { if (!prefetchCancel.test(e.message)) errors.push(e.message); });
    page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && !prefetchCancel.test(m.text())) errors.push(m.text()); });
    await page.goto(`${BASE}/?specialty=${spec}`);
    await page.waitForSelector(".page, .portal, .ob", { timeout: 15000 });
    const pick = (sel) => page.evaluate((s) => document.querySelector(s)?.getAttribute("href"), sel);
    // Today only links visits that are under way, so after hours fall back to any visit in the saved sample data.
    const anyVisit = () => page.evaluate((s) => { try { const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith(`:${s}`)))).data; return `/visit/${d.appointments[0].id}`; } catch { return null; } }, spec);
    await page.waitForTimeout(600);
    const links = { "@patient": (await pick('a[href^="/patients/"]')) ?? (await page.evaluate((s) => { try { const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith(`:${s}`)))).data; return `/patients/${d.patients[0].id}`; } catch { return null; } }, spec)), "@visit": (await pick('a[href^="/visit/"]')) ?? (await anyVisit()), "@case": await page.evaluate((s) => { try { const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith(`:${s}`)))).data; const c = d.asc?.cases.find((x) => x.stage === "in-or") ?? d.asc?.cases[0]; return c ? `/surgery/${c.id}` : "/surgery/none"; } catch { return null; } }, spec) };
    console.log(`${spec} · ${size}`);
    for (const r of ROUTES) {
      const route = links[r] ?? r;
      if (!route || route.startsWith("@")) { note(`${spec}/${size}`, `no link found for ${r}`); continue; }
      errors.length = 0;
      await page.goto(BASE + route);
      await page.waitForTimeout(500);
      const a = await audit(page);
      const where = `${spec}/${size}${route}`;
      if (a.scrollW > a.W) note(where, `page scrolls sideways (${a.scrollW}px > ${a.W}px): ${a.overflow.join(", ")}`);
      if (a.unlabeled.length) note(where, `controls without an accessible name: ${a.unlabeled.join(" | ")}`);
      if (opts.hasTouch && a.small.length) note(where, `tap targets under 24px: ${a.small.join(", ")}`);
      if (errors.length) note(where, `errors: ${errors.slice(0, 3).join(" | ")}`);
      if (AXE && (size === "phone" || size === "desktop")) { const ax = await axeScan(page); if (ax.length) note(where, `accessibility: ${ax.join(" | ")}`); }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${spec}-${size}-${route.replace(/[/?=&]/g, "_") || "today"}.png` });
    }
    await ctx.close();
  }
}
await browser.close();

console.log(`\n${problems.length ? `${problems.length} problems found` : "No problems found"} across ${SPECIALTIES.length} practice types, ${Object.keys(SIZES).length} screen sizes, ${ROUTES.length} screens.`);
process.exit(problems.length ? 1 : 0);
