import { expect, test } from "@playwright/test";

test("home page introduces RasoiGo and links to core pages", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: /your home\. your kitchen\. your cook\./i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /how it works/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /become a cook/i }).first(),
  ).toBeVisible();
});
