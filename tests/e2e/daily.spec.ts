import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, who: "Daniel" | "Priya") => {
  await page.goto("/");
  await page.getByRole("button", { name: `Open as ${who}` }).click();
  await page.waitForURL(who === "Daniel" ? "**/today" : "**/team");
};

test("Daniel handles a deal, it stays handled after a refresh, and he can undo it", async ({ page }) => {
  await open(page, "Daniel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("16 deals need you.");

  const row = page.getByRole("listitem").filter({ hasText: "2245 Sycamore Blvd" }).first();
  await row.getByRole("button", { name: "Log it" }).click();
  await row.getByRole("button", { name: "Reached them" }).click();
  await row.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("15 deals need you.");

  await page.reload();
  await expect(page.getByRole("heading", { name: /Handled today/ })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("16 deals need you.");
});

test("Daniel signs a deal, and is told exactly what is missing first", async ({ page }) => {
  await open(page, "Daniel");
  await page.goto("/deal/P027");
  await page.getByLabel("Move to").selectOption("under_contract");
  await page.getByRole("button", { name: "Move to Under contract" }).click();
  await expect(page.getByText("Enter the agreed price.")).toBeVisible();
  await expect(page.getByText("Set a closing date.")).toBeVisible();

  const closing = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Agreed price").fill("$250,000");
  await page.getByLabel("Closing date").fill(closing);
  await page.getByRole("button", { name: "Move to Under contract" }).click();
  await expect(page.getByText("Moved to Under contract at $250,000")).toBeVisible();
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
  await expect(page.getByText("Priya asked: Is the accountant the real hold up?")).toBeVisible();
});

test("a visitor cannot see another visitor's changes", async ({ page, browser }) => {
  await open(page, "Daniel");
  await page.goto("/deal/P002");
  await page.getByText("Add a note").click();
  await page.getByLabel("Note. Sellers never see these").fill("Only mine");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Only mine")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await open(other, "Daniel");
  await other.goto("/deal/P002");
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("2716 Willow Ln");
  await expect(other.getByText("Only mine")).toHaveCount(0);
});
