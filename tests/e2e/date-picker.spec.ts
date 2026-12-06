import { test, expect, type Page } from "@playwright/test";
import { format } from "date-fns";
import { login } from "./helpers";

function dayThisMonth(day: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), day);
}

function dayAriaLabel(date: Date): RegExp {
  return new RegExp(format(date, "PPPP").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
}

function dateTrigger(page: Page) {
  return page.getByRole("button", { name: /^Date\b/ });
}

function dateDialog(page: Page) {
  return page.getByRole("dialog", { name: "Choose date" });
}

async function fillTransactionForm(page: Page, note: string) {
  await page.locator("#amount-amount").click();
  await page.keyboard.type("1234");
  await page.locator("#categoryId").selectOption({ label: "Groceries" });
  await page.locator("#paymentMethodId").selectOption({ label: "Cash" });
  await page.locator("#note").fill(note);
}

test.describe("transaction date picker", () => {
  test("defaults to today and saves the picked date", async ({ page }) => {
    await login(page, { currency: "USD" });
    await page.goto("/transactions/new");

    await expect(dateTrigger(page)).toContainText(format(new Date(), "d MMM yyyy"));

    const picked = dayThisMonth(new Date().getDate() === 15 ? 16 : 15);
    await dateTrigger(page).click();
    await expect(dateDialog(page)).toBeVisible();
    await page.getByRole("button", { name: dayAriaLabel(picked) }).click();
    await expect(dateDialog(page)).toBeHidden();
    await expect(dateTrigger(page)).toContainText(format(picked, "d MMM yyyy"));

    const note = `picked date ${Date.now()}`;
    await fillTransactionForm(page, note);
    await page.getByRole("button", { name: "Add transaction" }).click();
    await expect(page).toHaveURL(/\/transactions$/);

    await page.getByText(note).click();
    await expect(page).toHaveURL(/\/transactions\/[^/]+$/);
    await expect(
      page.getByText(format(picked, "EEEE, MMMM d, yyyy"))
    ).toBeVisible();
  });

  test("edit shows the saved date and saves a newly picked one", async ({ page }) => {
    await login(page, { currency: "USD" });

    const note = `edit date ${Date.now()}`;
    await page.goto("/transactions/new");
    await fillTransactionForm(page, note);
    await page.getByRole("button", { name: "Add transaction" }).click();
    await expect(page).toHaveURL(/\/transactions$/);

    await page.getByText(note).click();
    await expect(page).toHaveURL(/\/transactions\/[^/]+$/);
    await page.getByRole("link", { name: "Edit", exact: true }).click();
    await expect(page).toHaveURL(/\/transactions\/[^/]+\/edit$/);
    await expect(dateTrigger(page)).toContainText(format(new Date(), "d MMM yyyy"));

    const picked = dayThisMonth(new Date().getDate() === 15 ? 16 : 15);
    await dateTrigger(page).click();
    await page.getByRole("button", { name: dayAriaLabel(picked) }).click();

    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByText(format(picked, "EEEE, MMMM d, yyyy"))
    ).toBeVisible();
  });

  test("Escape closes the calendar and returns focus to the field", async ({ page }) => {
    await login(page, { currency: "USD" });
    await page.goto("/transactions/new");

    await dateTrigger(page).click();
    await expect(dateDialog(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dateDialog(page)).toBeHidden();
    await expect(dateTrigger(page)).toBeFocused();
  });
});