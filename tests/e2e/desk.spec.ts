import { expect, test } from "@playwright/test";

test("the 3D desk draws, and a house opens its deal", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await expect(page.locator(".scene-stage.ready canvas")).toBeVisible();
  await page.getByRole("button", { name: "Open as Daniel" }).first().click();
  await page.waitForURL("**/today");
  await expect(page.locator(".scene-stage.ready canvas")).toBeVisible();

  const houses = page.getByRole("list", { name: "Deals on the mat" }).getByRole("link");
  await expect(houses).toHaveCount(27);
  await page.getByRole("link", { name: /^3240 Elm Ct, Daniel\. 4 of 3 quiet days used/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("3240 Elm Ct");
  expect(problems).toEqual([]);
});
