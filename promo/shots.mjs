// Plays a solo game on a phone-sized screen and saves a screenshot of each stage.
// Usage: node promo/shots.mjs <output-dir> [base-url]
import { chromium, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "promo/shots";
const base = process.argv[3] ?? "http://localhost:3000";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 14"], baseURL: base });
const page = await ctx.newPage();
let n = 0;
const shot = async (name) => {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${String(++n).padStart(2, "0")}-${name}.png` });
};
const tab = (name) => page.locator('[role="tab"]:visible', { hasText: name }).first();

await page.goto("/");
await shot("landing");
await page.getByRole("button", { name: "Host this case" }).first().click();
await page.getByLabel("Your name at the table").fill("Ada");
await shot("host-sheet");
await page.getByRole("button", { name: "Open the table" }).click();
await page.waitForURL(/\/play\//);
await shot("lobby");
await page.getByRole("button", { name: /Start the case/ }).click();
await shot("briefing");
await page.getByRole("button", { name: "Start round 1" }).click();
await shot("round-dealt");
await page.getByRole("button", { name: "Turn over your new card" }).click();
await shot("round-card");
await tab("Investigate").click();
await shot("investigate");
await page.getByRole("button", { name: "Search the Dining room" }).click();
await shot("found");
await tab("Investigate").click();
const row = page.getByRole("listitem").filter({ hasText: "Mrs Agnes Pryce" });
await row.getByRole("button", { name: "Question" }).click();
await row.getByRole("button", { name: "What did you see?" }).click();
await shot("question");
await row.getByRole("button", { name: "Ask", exact: true }).click();
await shot("answer");
await tab("Cards").click();
await shot("cards");
await page.getByRole("button", { name: "Put on the board" }).first().click();
await tab("Table").click();
await shot("table");
await page.getByRole("button", { name: "Start round 2" }).click();
for (const label of ["End this round for everyone", "End the round and call for accusations"]) {
  await tab("Investigate").click();
  await page.getByRole("button", { name: label }).click();
  await page.waitForTimeout(600);
}
await tab("Accuse").click();
await page.getByRole("radio", { name: /Marcus Bell/ }).check();
await page.getByRole("radio", { name: /audit/ }).check();
await page.getByRole("radio", { name: /silver cup/ }).check();
await shot("accuse");
await page.getByRole("button", { name: "Seal my answer" }).click();
await shot("reveal");
await page.screenshot({ path: `${out}/${String(++n).padStart(2, "0")}-reveal-full.png`, fullPage: true });
await browser.close();
console.log(`${n} screenshots in ${out}`);
