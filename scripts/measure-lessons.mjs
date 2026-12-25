// Page height and visible text length of every lesson at phone width (390 px). Usage: node scripts/measure-lessons.mjs [baseURL]
import { readFileSync, readdirSync } from "node:fs";
import { chromium } from "@playwright/test";
const base = process.argv[2] ?? "http://localhost:3112";
const paths = readdirSync("content").flatMap((d) => readdirSync(`content/${d}`).map((f) => { const t = JSON.parse(readFileSync(`content/${d}/${f}`, "utf8")); return `/week-${t.week}/${t.slug}`; }));
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const rows = [];
for (const p of paths) {
  await page.goto(base + p, { waitUntil: "load" });
  await page.waitForTimeout(350);
  rows.push({ p, ...(await page.evaluate(() => ({ h: document.documentElement.scrollHeight, c: document.querySelector("main").innerText.length,
    parts: Object.fromEntries([...document.querySelectorAll("main article > *")].map((e) => [e.id || e.tagName.toLowerCase(), e.offsetHeight])) }))) });
}
await browser.close();
rows.sort((a, b) => b.h - a.h);
const med = (k) => rows.map((r) => r[k]).sort((a, b) => a - b)[rows.length >> 1];
console.log(`${rows.length} lessons | height max ${rows[0].h}, median ${med("h")}, over 9000: ${rows.filter((r) => r.h > 9000).length} | chars max ${Math.max(...rows.map((r) => r.c))}, median ${med("c")}, over 10000: ${rows.filter((r) => r.c > 10000).length}`);
for (const r of rows.slice(0, 4)) console.log(r.p, r.h, r.c, JSON.stringify(r.parts));
