import { expect, test, type Browser, type Page } from "@playwright/test";

// A whole evening: three people, one case, lobby to reveal, then a second case at the same table.

async function seat(browser: Browser, code: string, name: string): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`/play/${code}`);
  await page.getByLabel("Your name at the table").fill(name);
  await page.getByRole("button", { name: "Take a seat" }).click();
  await expect(page.getByTestId("room-code")).toHaveText(code);
  return page;
}

const tab = (page: Page, name: string) => page.locator('[role="tab"]:visible', { hasText: name }).first();

async function turnCards(page: Page) {
  await tab(page, "Story").click();
  const backs = page.getByRole("button", { name: "Turn over your new card" });
  while (await backs.count()) await backs.first().click();
}

async function search(page: Page, room: string) {
  await tab(page, "Investigate").click();
  await page.getByRole("button", { name: `Search the ${room}` }).click();
  await expect(page.getByText(`You search the ${room.toLowerCase()}.`).last()).toBeVisible();
}

async function ask(page: Page, person: string, question: string) {
  await tab(page, "Investigate").click();
  const row = page.getByRole("listitem").filter({ hasText: person });
  await row.getByRole("button", { name: "Question" }).click();
  await row.getByRole("button", { name: question }).click();
  await row.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(`You asked ${person}`).last()).toBeVisible();
}

async function accuse(page: Page, who: string, why: string, how: string) {
  await tab(page, "Accuse").click();
  await page.getByRole("radio", { name: new RegExp(who) }).check();
  await page.getByRole("radio", { name: why }).check();
  await page.getByRole("radio", { name: how }).check();
  await page.getByRole("button", { name: "Seal my answer" }).click();
}

test("three players solve Halloran House, then deal a second case", async ({ browser, page: ada }) => {
  // Host opens a table from the front page.
  await ada.goto("/");
  await expect(ada.getByRole("heading", { name: /You are invited/ })).toBeVisible();
  await ada.getByRole("button", { name: "Host this case" }).first().click();
  await ada.getByLabel("Your name at the table").fill("Ada");
  await ada.getByRole("button", { name: "Open the table" }).click();
  await ada.waitForURL(/\/play\/[A-Z]{5}$/);
  const code = ada.url().split("/").pop()!;
  await expect(ada.getByTestId("room-code")).toHaveText(code);

  const ben = await seat(browser, code, "Ben");
  const cy = await seat(browser, code, "Cy");
  await expect(ada.getByText("At the table (3 of 8)")).toBeVisible();

  // A stranger without a seat learns the case title and nothing else.
  const anon = await (await browser.newContext()).newPage();
  const peek = await anon.request.get(`/api/rooms/${code}`);
  expect(await peek.json()).toMatchObject({ joined: false });
  const denied = await anon.request.post(`/api/rooms/${code}/act`, { data: { type: "advance" } });
  expect(denied.status()).toBe(403);

  // Only the host can start.
  await expect(ben.getByRole("button", { name: /Start the case/ })).toHaveCount(0);
  await ada.getByRole("button", { name: "Start the case" }).click();
  await expect(cy.getByText("Halloran House, an October night in 1934.", { exact: false })).toBeVisible();
  await ada.getByRole("button", { name: "Start round 1" }).click();

  // Round 1.
  for (const p of [ada, ben, cy]) {
    await expect(p.getByTestId("guide")).toContainText("2 actions left");
    await turnCards(p);
  }
  await search(ada, "Dining room");
  await search(ben, "Cloakroom");
  await ask(cy, "Mrs Agnes Pryce", "What did you see?");
  await expect(cy.getByText("I polished the cup myself", { exact: false })).toBeVisible();

  // What Ada found is hers alone until she shares it.
  const cup = "A bitter-smelling film clings to the inside";
  await expect(ada.getByText(cup, { exact: false }).first()).toBeVisible();
  expect(await ben.content()).not.toContain(cup);
  await tab(ada, "Cards").click();
  await ada
    .getByRole("listitem")
    .filter({ hasText: "The Halloran cup" })
    .getByRole("button", { name: "Put on the board" })
    .click();
  if (await tab(ben, "Table").count()) await tab(ben, "Table").click();
  await expect(ben.getByText(cup, { exact: false }).first()).toBeVisible();

  // Table talk reaches everyone.
  await ben.getByLabel("Say something to the table").locator("visible=true").fill("The doctor's bag was forced.");
  await ben.getByRole("button", { name: "Send" }).locator("visible=true").click();
  if (await tab(cy, "Table").count()) await tab(cy, "Table").click();
  await expect(cy.getByText("The doctor's bag was forced.").first()).toBeVisible();

  // The action limit holds.
  await search(ada, "Drawing room");
  await expect(ada.getByTestId("guide")).toContainText("out of actions");
  await tab(ada, "Investigate").click();
  await expect(ada.getByRole("button", { name: "Search the Cloakroom" })).toBeDisabled();

  // Rounds 2 and 3.
  await ada.getByRole("button", { name: "Start round 2" }).click();
  await expect(ben.getByRole("heading", { name: "Round 2" })).toBeVisible();
  await turnCards(ada);
  await search(ada, "Study");
  await search(ada, "Study");
  await expect(ada.getByText("M. has had his last chance", { exact: false }).first()).toBeVisible();
  // Agnes only talks about the cloakroom to someone who holds the bag card: Ben does.
  await ask(ben, "Mrs Agnes Pryce", "What did you see?");
  await ask(ben, "Mrs Agnes Pryce", "What did you see?");
  await expect(ben.getByText("I saw Mr Bell come out of the cloakroom", { exact: false })).toBeVisible();
  await ada.getByRole("button", { name: "Start round 3" }).click();
  await expect(cy.getByRole("heading", { name: "Round 3" })).toBeVisible();
  await ada.getByRole("button", { name: /Investigate|Call for accusations/ }).first().waitFor();
  await search(ada, "Conservatory");
  await search(ada, "Conservatory");
  await ada.getByRole("button", { name: "Call for accusations" }).click();

  // Accusations stay sealed until the last one is in.
  await accuse(ada, "Marcus Bell", "To stop Monday's audit of the firm", "Heart medicine poured into the silver cup");
  await accuse(ben, "Marcus Bell", "To inherit before the will was changed", "Poison in the port decanter");
  await expect(ada.getByTestId("guide")).toContainText("Waiting for 1 more");
  expect(await ben.content()).not.toContain("What really happened");
  await accuse(cy, "Mrs Agnes Pryce", "To settle an old grudge from below stairs", "Something in the dinner itself");

  // The reveal.
  for (const p of [ada, ben, cy]) await expect(p.getByTestId("culprit")).toHaveText("Marcus Bell");
  await expect(ada.getByText("You named the killer, the reason and the means.")).toBeVisible();
  await expect(ben.getByText("You named the killer.", { exact: true })).toBeVisible();
  await expect(cy.getByText("The killer got past you this time.")).toBeVisible();
  await expect(ada.getByText("The Magpie file: 1 of 3 feathers found.")).toBeVisible();

  // Same table, next case.
  await ada.getByRole("button", { name: /Dead Air/ }).click();
  for (const p of [ada, ben, cy]) {
    await expect(p.getByRole("heading", { name: "Dead Air" })).toBeVisible();
    await expect(p.getByText("At the table (3 of 8)")).toBeVisible();
  }

  // The record is kept on the device.
  await ada.goto("/");
  await expect(ada.getByText("100 of 100")).toBeVisible();
});

test("a late arrival watches, and a wrong code is handled", async ({ browser, page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Host this case" }).nth(1).click();
  await page.getByLabel("Your name at the table").fill("Solo");
  await page.getByRole("button", { name: "Open the table" }).click();
  await page.waitForURL(/\/play\/[A-Z]{5}$/);
  const code = page.url().split("/").pop()!;
  await page.getByRole("button", { name: "Start the case alone" }).click();
  await page.getByRole("button", { name: "Start round 1" }).click();
  await expect(page.getByRole("heading", { name: "Round 1" })).toBeVisible();

  const late = await (await browser.newContext()).newPage();
  await late.goto(`/play/${code}`);
  await expect(late.getByText("you will join as a spectator")).toBeVisible();
  await late.getByLabel("Your name at the table").fill("Zed");
  await late.getByRole("button", { name: "Watch this table" }).click();
  await expect(late.getByTestId("guide")).toContainText("You are watching");
  await expect(late.locator('[role="tab"]:visible', { hasText: "Investigate" })).toHaveCount(0);

  const lost = await (await browser.newContext()).newPage();
  await lost.goto("/play/ZZZZZ");
  await expect(lost.getByRole("heading", { name: "This table has closed" })).toBeVisible();
});
