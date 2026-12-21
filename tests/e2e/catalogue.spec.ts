import { expect, test } from "@playwright/test";

test("customers can filter dishes and select a canonical dish across meals", async ({
  page,
}) => {
  await page.goto("/menu");

  await expect(
    page.getByRole("heading", {
      name: "Choose the dishes that feel like home.",
    }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Menu categories" })
      .getByRole("button", { name: "All" }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Lunch" }).click();
  await page.getByRole("button", { name: "Egg", exact: true }).click();
  const eggBhurji = page.getByRole("button", {
    name: "Add Egg Bhurji to your menu",
  });
  await expect(eggBhurji).toBeVisible();
  await eggBhurji.click();
  const selectedEggBhurji = page.getByRole("button", {
    name: "Remove Egg Bhurji from your menu",
  });
  await expect(selectedEggBhurji).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Dinner" }).click();
  await page.getByRole("button", { name: "Egg", exact: true }).click();
  await expect(selectedEggBhurji).toBeVisible();
});

test("catalogue fits narrow mobile viewports without horizontal scrolling", async ({
  page,
}) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/menu");

    const documentWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(documentWidth).toBeLessThanOrEqual(width);
    await expect(
      page.getByRole("combobox", { name: "Filter by subcategory" }),
    ).toBeVisible();
  }
});
