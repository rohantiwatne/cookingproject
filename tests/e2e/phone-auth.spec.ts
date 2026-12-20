import { expect, test, type Page } from "@playwright/test";

async function enterLocalOtp(page: Page) {
  await page.getByLabel("OTP digit 1 of 6").fill("123456");
}

test("customer can register, keep a session, sign out, and sign back in", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/register");
  await page.getByLabel("Your name").fill("Local OTP Test Customer");
  await page.getByLabel("Mobile number").fill("9876500002");
  await page.getByRole("button", { name: "Continue with WhatsApp" }).click();

  await expect(page.getByText(/We sent a 6-digit WhatsApp code/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Send code again/ }),
  ).toBeDisabled();
  await expect(
    page.getByText(/request another code in \d+ seconds/i),
  ).toBeVisible();
  await enterLocalOtp(page);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await expect(page).toHaveURL(/\/customer\/profile$/);

  await page.reload();
  await expect(page).toHaveURL(/\/customer\/profile$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.waitForTimeout(60_000);
  await page.getByLabel("Mobile number").fill("9876500002");
  await page.getByRole("button", { name: "Send WhatsApp code" }).click();
  await expect(page.getByText(/We sent a 6-digit WhatsApp code/)).toBeVisible();
  await enterLocalOtp(page);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await expect(page).toHaveURL(/\/customer\/dashboard$/);

  await page.reload();
  await expect(page).toHaveURL(/\/customer\/dashboard$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/customer/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
