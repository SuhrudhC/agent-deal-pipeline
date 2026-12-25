import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, who: "Daniel" | "Priya") => {
  await page.goto("/");
  await page.getByRole("button", { name: `Open as ${who}` }).first().click();
  await page.waitForURL(who === "Daniel" ? "**/today" : "**/team");
};

test("Daniel handles a deal, it stays handled after a refresh, and he can undo it", async ({ page }) => {
  await open(page, "Daniel");
  const headline = page.getByRole("heading", { level: 1 });
  await expect(headline).toHaveText("15 deals need you.");

  const row = page.getByRole("listitem").filter({ hasText: "2245 Sycamore Blvd" }).first();
  await row.getByRole("button", { name: "Log a call" }).click();
  await row.getByRole("button", { name: "Reached them" }).click();
  await row.getByRole("button", { name: "Save" }).click();
  await expect(headline).toHaveText("14 deals need you.");
  await expect(page.getByRole("status").filter({ hasText: "Saved. 2245 Sycamore Blvd is off your list." })).toBeFocused();

  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await expect(headline).toHaveText("15 deals need you.");
  await expect(page.getByText("Saved.")).toHaveCount(0);

  await row.getByRole("button", { name: "Log a call" }).click();
  await row.getByRole("button", { name: "Reached them" }).click();
  await row.getByRole("button", { name: "Save" }).click();
  await expect(headline).toHaveText("14 deals need you.");
  await page.reload();
  await expect(page.getByRole("heading", { name: /Handled today/ })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(headline).toHaveText("15 deals need you.");
});

test("the most urgent deal is open and can be fixed on the spot", async ({ page }) => {
  await open(page, "Daniel");
  const row = page.getByRole("listitem").filter({ hasText: "Title clearance is 2 days late" }).first();
  await row.getByLabel("Title clearance", { exact: true }).click();
  await expect(page.getByText("Title clearance is 2 days late")).toHaveCount(0);
  await expect(page.getByText("1 of 15 done")).toBeVisible();
});

test("a price typed the way people say it is understood, and nonsense is questioned", async ({ page }) => {
  await open(page, "Daniel");
  await page.getByRole("button", { name: "Add a lead" }).click();
  await page.getByLabel("Seller").fill("Test Seller");
  await page.getByLabel("Phone").fill("214-555-0188");
  await page.getByLabel("Address").fill("12 Trial Ln");
  await page.getByLabel("Asking price").fill("around 210");
  await page.getByRole("button", { name: "Add lead" }).click();
  await expect(page.getByText("Use figures, like 150000 or 150k.")).toBeVisible();
  await page.getByLabel("Asking price").fill("210k");
  await page.getByRole("button", { name: "Add lead" }).click();
  await page.waitForURL("**/deal/**");
  await expect(page.getByText("$210,000")).toBeVisible();
});

test("Daniel signs a deal, and is told exactly what is missing first", async ({ page }) => {
  await open(page, "Daniel");
  await page.goto("/deal/P027");
  await page.getByRole("tab", { name: "Move stage" }).click();
  await page.getByLabel("Move to").selectOption("under_contract");
  await page.getByRole("button", { name: "Move to Under contract" }).click();
  await expect(page.getByText("Enter the agreed price.")).toBeVisible();
  await expect(page.getByText("Set a closing date.")).toBeVisible();

  const closing = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Agreed price").fill("$250,000");
  await page.getByLabel("Closing date").fill(closing);
  await page.getByRole("button", { name: "Move to Under contract" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved. Moved to Under contract at $250,000." })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Contract" })).toBeVisible();
});

test("Priya sees the jam, asks a question, and Daniel finds it in his morning", async ({ page }) => {
  await open(page, "Priya");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The jam is at Offer out.");

  await page.goto("/deal/P011");
  await expect(page.getByLabel("Move to")).toHaveCount(0);
  await page.getByLabel("Lands in Daniel’s morning").fill("Is the accountant the real hold up?");
  await page.getByRole("button", { name: "Ask" }).click();
  await expect(page.getByText("Waiting for an answer to:")).toBeVisible();

  await page.getByRole("button", { name: "Switch to Daniel" }).click();
  await page.waitForURL("**/today");
  const row = page.getByRole("listitem").filter({ hasText: "Priya asked: Is the accountant the real hold up?" });
  await row.getByRole("button", { name: "Answer" }).click();
  await row.getByLabel("Your answer").fill("Yes. She sees him Monday.");
  await row.getByRole("button", { name: "Answer Priya" }).click();
  await expect(page.getByText("Priya asked: Is the accountant")).toHaveCount(0);
});

test("Priya goes from the jam to the deals in it", async ({ page }) => {
  await open(page, "Priya");
  await page.getByRole("link", { name: "See the 4 stuck deals" }).click();
  await page.waitForURL("**/deals?stage=offer_out&stuck=1");
  await expect(page.locator(".rows > li")).toHaveCount(4);
  await expect(page.getByRole("button", { name: /^Offer out/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
  await expect(page.getByRole("listitem").filter({ hasText: "Marcus" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("4 stuck in Offer out.");
  await page.locator(".rows > li a").first().click();
  await page.getByRole("link", { name: "Back to the stuck deals" }).click();
  await expect(page.locator(".rows > li")).toHaveCount(4);
});

test("an overdue offer can be sent without fixing the old next step first", async ({ page }) => {
  await open(page, "Daniel");
  await page.getByRole("link", { name: "3240 Elm Ct" }).first().click();
  await page.waitForURL("**/deal/**");
  await page.getByRole("tab", { name: "Move stage" }).click();
  await page.getByLabel("Move to").selectOption("offer_out");
  const move = page.locator("form").filter({ has: page.getByLabel("Move to") });
  await expect(move.getByLabel("Next step", { exact: true })).toHaveValue("Call for an answer");
  await move.getByLabel("Our offer").fill("180k");
  await page.getByRole("button", { name: "Move to Offer out" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved. Moved to Offer out at $180,000." })).toBeFocused();
});

test("the guide says what to do, and stays closed once closed", async ({ page }) => {
  await open(page, "Daniel");
  await expect(page.getByRole("heading", { name: "Start at the top" })).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "How this works" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Start at the top" })).toHaveCount(0);
});

test("the logo goes home, and the same copy is still there on the way back", async ({ page }) => {
  await open(page, "Daniel");
  await page.getByLabel("Title clearance", { exact: true }).first().click();
  await expect(page.getByText("1 of 15 done")).toBeVisible();
  await page.getByRole("link", { name: "Slipmat, home" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Never lose a deal to silence.");
  await page.getByRole("button", { name: "Open as Daniel" }).first().click();
  await expect(page.getByText("1 of 15 done")).toBeVisible();
});

test("a text is ready at once, and the AI's version never overwrites what Daniel typed", async ({ page }) => {
  let finish = () => {};
  await page.route("**/api/draft", async (route) => {
    await new Promise<void>((done) => (finish = done));
    await route.fulfill({ json: { text: "Hi Priscilla, it's Daniel. Free to talk?" } });
  });
  await open(page, "Daniel");
  await page.goto("/deal/P011?show=text");
  const box = page.getByLabel("Text to Priscilla");

  await page.getByRole("button", { name: "Write a draft" }).click();
  await expect(box).toHaveValue(/wanted to check in/);
  await expect(page.getByText("The AI is writing its own")).toBeVisible();
  finish();
  await expect(box).toHaveValue("Hi Priscilla, it's Daniel. Free to talk?");
  await expect(page.getByText("Drafted by AI.")).toBeVisible();

  await page.getByRole("button", { name: "Write another" }).click();
  await expect(box).toHaveValue(/wanted to check in/);
  await box.fill("My own words");
  finish();
  await expect(page.getByText("Yours is still here")).toBeVisible();
  await expect(box).toHaveValue("My own words");
  await page.getByRole("button", { name: "Use the AI version" }).click();
  await expect(box).toHaveValue("Hi Priscilla, it's Daniel. Free to talk?");
});

test("when the AI says something the record does not back up, Daniel is told what", async ({ page }) => {
  await page.route("**/api/draft", (route) =>
    route.fulfill({ json: { text: null, stopped: ['"this week" is a date nobody has agreed to'] } }),
  );
  await open(page, "Daniel");
  await page.goto("/deal/P011?show=text");
  await page.getByRole("button", { name: "Write a draft" }).click();
  await expect(page.getByText('"this week" is a date nobody has agreed to')).toBeVisible();
  await expect(page.getByLabel("Text to Priscilla")).toHaveValue(/wanted to check in/);
});

test("a visitor cannot see another visitor's changes", async ({ page, browser }) => {
  await open(page, "Daniel");
  await page.goto("/deal/P002");
  await page.getByRole("tab", { name: "Add a note" }).click();
  await page.getByLabel("Note. Sellers never see these").fill("Only mine");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Only mine")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await open(other, "Daniel");
  await other.goto("/deal/P002");
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("2716 Willow Ln");
  await expect(other.getByText("Only mine")).toHaveCount(0);
});
