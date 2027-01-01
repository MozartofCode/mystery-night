// Plays a whole three-player game on a deployed site through the real screens, and saves a
// screenshot of each stage. The live site only lets a real browser open a table, so open one
// by hand first, then pass its code and the host's seat token (localStorage "mn:seat:CODE"):
//   MN_CODE=ABCDE MN_TOKEN=... node tests/live.mjs https://your-site [screenshot-folder]
import { chromium, devices, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2];
const out = process.argv[3] ?? "test-results/live";
const code = process.env.MN_CODE;
const token = process.env.MN_TOKEN;
if (!base || !code || !token) throw new Error("Need a site address, MN_CODE and MN_TOKEN.");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const problems = [];
let shots = 0;

async function open(name, phone) {
  const ctx = await browser.newContext({ baseURL: base, ...(phone ? devices["Pixel 7"] : { viewport: { width: 1280, height: 800 } }) });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && problems.push(`${name} console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`${name} page error: ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${name} ${r.status()} ${r.request().method()} ${r.url()}`));
  return page;
}
const shot = async (page, label) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${String(++shots).padStart(2, "0")}-${label}.png` });
};
const step = (s) => console.log(`ok  ${s}`);
const tab = (page, name) => page.locator('[role="tab"]:visible', { hasText: name }).first();

async function turnCards(page) {
  await tab(page, "Story").click();
  const backs = page.getByRole("button", { name: "Turn over your new card" });
  while (await backs.count()) await backs.first().click();
}
async function search(page, room) {
  await tab(page, "Investigate").click();
  await page.getByRole("button", { name: `Search the ${room}` }).click();
  await expect(page.getByText(`You search the ${room.toLowerCase()}.`).last()).toBeVisible();
}
async function ask(page, person, typed) {
  await tab(page, "Investigate").click();
  const row = page.getByRole("listitem").filter({ hasText: person });
  await row.getByRole("button", { name: "Question" }).click();
  await row.getByLabel(`Your question for ${person}`).fill(typed);
  await row.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(`You asked ${person}`).last()).toBeVisible({ timeout: 20_000 });
}
async function accuse(page, who, why, how) {
  await tab(page, "Accuse").click();
  await page.getByRole("radio", { name: new RegExp(who) }).check();
  await page.getByRole("radio", { name: why }).check();
  await page.getByRole("radio", { name: how }).check();
  await page.getByRole("button", { name: "Seal my answer" }).click();
}
async function seat(name, phone) {
  const page = await open(name, phone);
  await page.goto(`/play/${code}`);
  await page.getByLabel("Your name at the table").fill(name);
  await page.getByRole("button", { name: "Take a seat" }).click();
  await expect(page.getByTestId("room-code")).toHaveText(code);
  return page;
}

// The host takes the seat that was opened by hand; friends join from the link.
const ada = await open("Ada", false);
await ada.addInitScript(([k, v]) => window.localStorage.setItem(k, v), [`mn:seat:${code}`, token]);
await ada.goto(`/play/${code}`);
await expect(ada.getByTestId("room-code")).toHaveText(code);
const ben = await seat("Ben", true);
await shot(ben, "lobby-phone");
const cy = await seat("Cy", true);
await expect(ada.getByText("At the table (3 of 8)")).toBeVisible();
await shot(ada, "lobby-desktop");
step("three players seated, host sees them arrive");

await expect(ben.getByRole("button", { name: /Start the case/ })).toHaveCount(0);
await ada.getByRole("button", { name: "Start the case" }).click();
await expect(cy.getByText("Halloran House, an October night in 1934.", { exact: false })).toBeVisible();
await shot(cy, "briefing-phone");
await shot(ada, "briefing-desktop");
await ada.getByRole("button", { name: "Start round 1" }).click();
step("briefing reaches everyone, only the host can start");

for (const p of [ada, ben, cy]) {
  await expect(p.getByTestId("guide")).toContainText("2 actions left");
  await turnCards(p);
}
await shot(ben, "round1-card-phone");
await search(ada, "Dining room");
await search(ben, "Cloakroom");
await tab(cy, "Investigate").click();
await shot(cy, "investigate-phone");
await ask(cy, "Mrs Agnes Pryce", "Who laid the table tonight, and was the cup clean?");
await expect(cy.getByText("I polished the cup myself", { exact: false })).toBeVisible();
await shot(cy, "answer-with-clue-phone");
step("searching and questioning work; the suspect's clue arrives");

const cup = "A bitter-smelling film clings to the inside";
await expect(ada.getByText(cup, { exact: false }).first()).toBeVisible();
if ((await ben.content()).includes(cup)) problems.push("Ben can see Ada's private card before she shared it");
await tab(ada, "Cards").click();
await shot(ada, "cards-desktop");
await ada.getByRole("listitem").filter({ hasText: "The Halloran cup" }).getByRole("button", { name: "Put on the board" }).click();
if (await tab(ben, "Table").count()) await tab(ben, "Table").click();
await expect(ben.getByText(cup, { exact: false }).first()).toBeVisible();
await ben.getByLabel("Say something to the table").locator("visible=true").fill("The doctor's bag was forced.");
await ben.getByRole("button", { name: "Send" }).locator("visible=true").click();
if (await tab(cy, "Table").count()) await tab(cy, "Table").click();
await expect(cy.getByText("The doctor's bag was forced.").first()).toBeVisible();
await shot(cy, "table-talk-phone");
step("private cards stay private until shared; board and table talk reach everyone");

await search(ada, "Drawing room");
await expect(ada.getByTestId("guide")).toContainText("out of actions");
await tab(ada, "Investigate").click();
await expect(ada.getByRole("button", { name: "Search the Cloakroom" })).toBeDisabled();
step("the two-action limit holds");

await ada.getByRole("button", { name: "Start round 2" }).click();
await expect(ben.getByRole("heading", { name: "Round 2" })).toBeVisible();
for (const p of [ada, ben, cy]) await turnCards(p);
await search(ada, "Study");
await search(ada, "Study");
await expect(ada.getByText("M. has had his last chance", { exact: false }).first()).toBeVisible();
await ask(ben, "Mrs Agnes Pryce", "Did you see anyone near the cloakroom?");
await ask(ben, "Mrs Agnes Pryce", "Are you sure? Who was it?");
await expect(ben.getByText("I saw Mr Bell come out of the cloakroom", { exact: false })).toBeVisible();
await ask(cy, "Marcus Bell", "What is your favourite football team?");
await shot(cy, "off-topic-answer-phone");
await shot(ada, "round2-story-desktop");
step("round 2: deeper searches and card-gated testimony work");

await ada.getByRole("button", { name: "Start round 3" }).click();
await expect(cy.getByRole("heading", { name: "Round 3" })).toBeVisible();
for (const p of [ada, ben, cy]) await turnCards(p);
await search(ada, "Conservatory");
await search(ada, "Conservatory");
await ada.getByRole("button", { name: "Call for accusations" }).click();
await tab(ben, "Accuse").click();
await shot(ben, "accuse-phone");
await accuse(ada, "Marcus Bell", "To stop Monday's audit of the firm", "Heart medicine poured into the silver cup");
await accuse(ben, "Marcus Bell", "To inherit before the will was changed", "Poison in the port decanter");
await expect(ada.getByTestId("guide")).toContainText("Waiting for 1 more");
if ((await ben.content()).includes("What really happened")) problems.push("The solution leaked before the last accusation");
await shot(ada, "waiting-desktop");
await accuse(cy, "Mrs Agnes Pryce", "To settle an old grudge from below stairs", "Something in the dinner itself");
step("accusations stay sealed until the last one is in");

for (const p of [ada, ben, cy]) await expect(p.getByTestId("culprit")).toHaveText("Marcus Bell");
await expect(ada.getByText("You named the killer, the reason and the means.")).toBeVisible();
await expect(ben.getByText("You named the killer.", { exact: true })).toBeVisible();
await expect(cy.getByText("The killer got past you this time.")).toBeVisible();
await shot(ada, "reveal-desktop");
await ada.screenshot({ path: `${out}/${String(++shots).padStart(2, "0")}-reveal-desktop-full.png`, fullPage: true });
await ben.screenshot({ path: `${out}/${String(++shots).padStart(2, "0")}-reveal-phone-full.png`, fullPage: true });
step("reveal and scores are right for all three");

await ada.getByRole("button", { name: /Dead Air/ }).click();
for (const p of [ada, ben, cy]) {
  await expect(p.getByRole("heading", { name: "Dead Air" })).toBeVisible();
  await expect(p.getByText("At the table (3 of 8)")).toBeVisible();
}
await ada.getByRole("button", { name: "Start the case" }).click();
await ada.getByRole("button", { name: "Start round 1" }).click();
for (const p of [ada, ben, cy]) await turnCards(p);
await shot(ben, "dead-air-round1-phone");
await tab(ada, "Investigate").click();
await shot(ada, "dead-air-investigate-desktop");
step("the same table deals a second case");

await ada.goto("/");
await expect(ada.getByText("100 of 100")).toBeVisible();
await shot(ada, "home-with-record-desktop");
for (const path of ["/how-to-play", "/privacy", "/terms", "/play/ZZZZZ"]) {
  await ben.goto(path);
  await shot(ben, `page${path.replaceAll("/", "-")}-phone`);
}
step("record kept on the device; side pages load");

await browser.close();
// A made-up table code is meant to answer 404.
const real = problems.filter((p) => !p.includes("ZZZZZ"));
console.log(real.length ? `\nPROBLEMS\n${real.join("\n")}` : "\nNo console errors or failed requests.");
process.exit(real.length ? 1 : 0);
