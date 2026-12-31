// Records a real three-player game of Halloran House, one video per player.
// Run against a production build with written suspect lines so every take is identical:
//   npm run build && MN_SCRIPTED=1 npx next start -p 3100
//   node promo/record.mjs http://localhost:3100
import { chromium } from "@playwright/test";
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3100";
const raw = "promo/raw";
rmSync(raw, { recursive: true, force: true });
mkdirSync(raw, { recursive: true });

const W = 390;
const H = 844;
const browser = await chromium.launch();
const names = ["ada", "ben", "cy"];
const pages = {};
const t0 = Date.now();
for (const n of names) {
  const ctx = await browser.newContext({
    baseURL: base,
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
    recordVideo: { dir: `${raw}/${n}`, size: { width: W * 2, height: H * 2 } },
  });
  pages[n] = await ctx.newPage();
}
const { ada, ben, cy } = pages;
const marks = {};
const mark = (name) => (marks[name] = (Date.now() - t0) / 1000);
const beat = (ms = 1100) => ada.waitForTimeout(ms);
const tab = (p, name) => p.locator('[role="tab"]:visible', { hasText: name }).first();
const type = (loc, text) => loc.pressSequentially(text, { delay: 70 });

await Promise.all(names.map((n) => pages[n].goto("/")));
await beat(1500);

// Ada opens a table.
mark("host");
await beat(1800);
await ada.getByRole("button", { name: "Host this case" }).first().click();
await beat(700);
await type(ada.getByLabel("Your name at the table"), "Ada");
await beat(600);
await ada.getByRole("button", { name: "Open the table" }).click();
await ada.waitForURL(/\/play\//);
const code = ada.url().split("/").pop();
await beat(2200);

// Friends join from the link.
mark("join");
for (const [p, name] of [
  [ben, "Ben"],
  [cy, "Cy"],
]) {
  await p.goto(`/play/${code}`);
  await beat(500);
  await type(p.getByLabel("Your name at the table"), name);
  await beat(300);
  await p.getByRole("button", { name: "Take a seat" }).click();
  await beat(700);
}
await beat(1800);

// The case begins; everyone is dealt a private card.
await ada.getByRole("button", { name: "Start the case" }).click();
mark("briefing");
await beat(2600);
await ada.getByRole("button", { name: "Start round 1" }).click();
await beat(1500);
mark("deal");
await beat(900);
for (const p of [ada, ben, cy]) {
  await p.getByRole("button", { name: "Turn over your new card" }).click();
  await beat(600);
}
await beat(2200);

// Investigate: search a room, question a suspect.
mark("search");
await tab(ada, "Investigate").click();
await tab(ben, "Investigate").click();
await tab(cy, "Investigate").click();
await beat(1300);
await ada.getByRole("button", { name: "Search the Dining room" }).click();
await beat(500);
await ben.getByRole("button", { name: "Search the Cloakroom" }).click();
await beat(3200);
mark("question");
for (const p of [ada, cy]) {
  await tab(p, "Investigate").click();
  await p.getByRole("listitem").filter({ hasText: "Mrs Agnes Pryce" }).getByRole("button", { name: "Question" }).click();
}
await beat(600);
for (const p of [ada, cy]) {
  const box = p.getByRole("listitem").filter({ hasText: "Mrs Agnes Pryce" }).getByRole("textbox");
  await box.scrollIntoViewIfNeeded();
}
await type(ada.getByRole("listitem").filter({ hasText: "Mrs Agnes Pryce" }).getByRole("textbox"), "Was the cup clean?");
await cy.getByRole("listitem").filter({ hasText: "Mrs Agnes Pryce" }).getByRole("button", { name: "What did you see?" }).click();
await beat(500);
for (const p of [ada, cy])
  await p.getByRole("listitem").filter({ hasText: "Mrs Agnes Pryce" }).getByRole("button", { name: "Ask", exact: true }).click();
await beat(4200);

// Share: put a card on the board, talk it over.
mark("share");
await tab(ada, "Cards").click();
await beat(1200);
await ada.getByRole("listitem").filter({ hasText: "The Halloran cup" }).getByRole("button", { name: "Put on the board" }).click();
await tab(ben, "Table").click();
await tab(cy, "Table").click();
await tab(ada, "Table").click();
await beat(1600);
await type(ben.getByLabel("Say something to the table").locator("visible=true"), "The doctor's bag was forced open.");
await ben.getByRole("button", { name: "Send" }).locator("visible=true").click();
await beat(900);
await type(cy.getByLabel("Say something to the table").locator("visible=true"), "So who went into the cloakroom?");
await cy.getByRole("button", { name: "Send" }).locator("visible=true").click();
await beat(2600);
mark("shareEnd");

// Skip ahead through rounds 2 and 3 (not shown in the cut).
await ben.getByRole("button", { name: /Search the Drawing room/ }).click({ trial: true }).catch(() => {});
await tab(ben, "Investigate").click();
await ben.getByRole("button", { name: "Search the Drawing room" }).click();
await beat(400);
await ada.getByRole("button", { name: "Start round 2" }).click();
await beat(600);
for (const label of ["End this round for everyone", "End the round and call for accusations"]) {
  await tab(ada, "Investigate").click();
  await ada.getByRole("button", { name: label }).click();
  await beat(700);
}

// Accuse.
for (const p of [ada, ben, cy]) await tab(p, "Accuse").click();
await beat(800);
mark("accuse");
const pick = async (p, who, why, how) => {
  await p.getByRole("radio", { name: new RegExp(who) }).check();
  await beat(350);
  await p.getByRole("radio", { name: why }).check();
  await beat(350);
  await p.getByRole("radio", { name: how }).check();
  await beat(350);
};
await pick(ben, "Marcus Bell", "To inherit before the will was changed", "Poison in the port decanter");
await pick(cy, "Mrs Agnes Pryce", "To settle an old grudge from below stairs", "Something in the dinner itself");
await pick(ada, "Marcus Bell", "To stop Monday's audit of the firm", "Heart medicine poured into the silver cup");
await beat(700);
await ben.getByRole("button", { name: "Seal my answer" }).click();
await beat(500);
await cy.getByRole("button", { name: "Seal my answer" }).click();
await beat(1400);
mark("reveal");
await ada.getByRole("button", { name: "Seal my answer" }).click();
await beat(6500);
mark("end");

for (const n of names) await pages[n].context().close();
await browser.close();
for (const n of names) {
  const f = readdirSync(`${raw}/${n}`)[0];
  renameSync(`${raw}/${n}/${f}`, `${raw}/${n}.webm`);
  rmSync(`${raw}/${n}`, { recursive: true });
}
writeFileSync(`${raw}/marks.json`, JSON.stringify(marks, null, 2));
console.log(marks);
