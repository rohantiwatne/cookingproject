import { expect, test } from "@playwright/test";

test("home page introduces RasoiGo and links to core pages", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: /good food feels closer to home\./i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /how it works/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /become a cook/i }).first(),
  ).toBeVisible();
});

test("customer registration page collects account details", async ({
  page,
}) => {
  await page.goto("/register");

  await expect(
    page.getByRole("heading", {
      name: "Let’s find what works for your home.",
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Your name")).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toBeVisible();
});

test("customer sign-in page collects credentials", async ({ page }) => {
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "Welcome back to RasoiGo." }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Create an account" }),
  ).toHaveAttribute("href", "/register");
});

test("anonymous visitors are redirected from customer routes to sign-in", async ({
  page,
}) => {
  await page.goto("/customer/dashboard");

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back to RasoiGo." }),
  ).toBeVisible();

  for (const route of ["/customer/profile", "/customer/addresses"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});
