import { expect, test } from "@playwright/test";

test("holding makes days pass, and a house opens its deal", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await expect(page.locator(".scene-stage.ready canvas")).toBeVisible();

  // The answer shows for a moment only, so the page itself watches for it.
  const called = page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const look = () => document.querySelector(".hold-words")?.textContent?.includes("You called.") && resolve();
        new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true });
      }),
  );
  // With the keyboard, because a mouse is not the only way to hold.
  await page.getByRole("button", { name: "Hold to see what silence does" }).focus();
  await page.keyboard.down("Space");
  await expect(page.getByText(/^Day [2-6]\. Nobody has called\.$/)).toBeVisible();
  await page.keyboard.up("Space");
  await called;

  await page.getByRole("button", { name: "Open as Daniel" }).first().click();
  await page.waitForURL("**/today");
  await expect(page.locator(".scene-stage.ready canvas")).toBeVisible();
  await expect(page.getByRole("list", { name: "Deals on the strips" }).getByRole("link")).toHaveCount(27);

  await page.getByRole("button", { name: "Hold to look ahead" }).focus();
  await page.keyboard.down("Space");
  await expect(page.getByText(/more deals? pass(es)? the limit/)).toBeVisible();
  await page.keyboard.up("Space");
  await expect(page.getByText("Lower means quieter")).toBeVisible();

  await page.getByRole("link", { name: /^3240 Elm Ct, Daniel\. 4 of 3 quiet days used/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("3240 Elm Ct");
  expect(problems).toEqual([]);
});
