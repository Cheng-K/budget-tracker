import { test, expect, type Page } from "@playwright/test";
import { login } from "./helpers";

async function addTransaction(
  page: Page,
  opts: {
    type: "Expense" | "Income";
    category: string;
    digits: string;
    paymentMethod: string;
  }
) {
  await page.getByRole("link", { name: "Add transaction" }).click();
  await expect(page).toHaveURL(/\/transactions\/new/);
  if (opts.type === "Income") {
    await page.getByRole("button", { name: "Income", exact: true }).click();
  }
  await page.locator("#amount-amount").click();
  await page.keyboard.type(opts.digits);
  await page.locator("#categoryId").selectOption({ label: opts.category });
  await page.locator("#paymentMethodId").selectOption({ label: opts.paymentMethod });
  await page.getByRole("button", { name: "Add transaction" }).click();
  await expect(page).toHaveURL(/\/transactions$/);
}

async function flagCard(page: Page, name: string) {
  await page.goto("/settings");
  await page.getByRole("button", { name: `Mark ${name} as credit card` }).click();
  await expect(
    page.getByRole("button", { name: `Mark ${name} as not a credit card` })
  ).toBeVisible();
}

test.describe("billing", () => {
  test("consolidates a flagged card and persists paid state", async ({ page }) => {
    await login(page, { currency: "USD" });
    await flagCard(page, "Debit Card");

    await page.goto("/");
    await addTransaction(page, {
      type: "Expense",
      category: "Groceries",
      digits: "4250",
      paymentMethod: "Debit Card",
    });

    await page.goto("/reports");
    await page.getByRole("link", { name: /Billing/ }).click();
    await expect(page).toHaveURL(/\/reports\/billing/);
    await expect(page.getByRole("heading", { name: "Billing" })).toBeVisible();
    await expect(page.getByText("Total card bills")).toBeVisible();
    await expect(page.getByText("$42.50").first()).toBeVisible();
    await expect(page.getByText("Debit Card")).toBeVisible();

    await page.getByRole("button", { name: "Debit Card: Mark paid" }).click();
    await expect(
      page.getByRole("button", { name: "Debit Card: Paid" })
    ).toBeVisible();
    await expect(page.getByText("All bills marked paid")).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("button", { name: "Debit Card: Paid" })
    ).toBeVisible();

    await page.getByRole("link", { name: "Back", exact: true }).click();
    await expect(page).toHaveURL(/\/reports$/);
  });

  test("subtracts refunds from the card bill", async ({ page }) => {
    await login(page, { currency: "USD" });
    await flagCard(page, "Debit Card");

    await page.goto("/");
    await addTransaction(page, {
      type: "Expense",
      category: "Groceries",
      digits: "10000",
      paymentMethod: "Debit Card",
    });
    await page.goto("/");
    await addTransaction(page, {
      type: "Income",
      category: "Other Income",
      digits: "2000",
      paymentMethod: "Debit Card",
    });

    await page.goto("/reports/billing");
    await expect(page.getByText("$80.00").first()).toBeVisible();
    await expect(page.getByText("$20.00 refunded")).toBeVisible();
  });

  test("uses a custom range and shows no activity outside it", async ({ page }) => {
    await login(page, { currency: "USD" });
    await flagCard(page, "Debit Card");

    await page.goto("/");
    await addTransaction(page, {
      type: "Expense",
      category: "Groceries",
      digits: "4250",
      paymentMethod: "Debit Card",
    });

    await page.goto("/reports/billing");

    const now = new Date();
    const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const from = prev.toISOString().slice(0, 10);
    const to = new Date(
      Date.UTC(prev.getUTCFullYear(), prev.getUTCMonth() + 1, 0)
    )
      .toISOString()
      .slice(0, 10);

    await page.locator("#billing-from").fill(from);
    await expect(page.locator("#billing-from")).toHaveValue(from);
    await page.locator("#billing-to").fill(to);
    await expect(page.locator("#billing-to")).toHaveValue(to);
    await page.getByRole("button", { name: "Apply range" }).click();

    await expect(page).toHaveURL(new RegExp(`from=${from}`));
    await expect(page.getByText("No card charges in this range.")).toBeVisible();
  });

  test("rejects an end date before the start date", async ({ page }) => {
    await login(page, { currency: "USD" });
    await page.goto("/reports/billing");

    await page.locator("#billing-from").fill("2026-12-31");
    await expect(page.locator("#billing-from")).toHaveValue("2026-12-31");
    await page.locator("#billing-to").fill("2026-12-01");
    await expect(page.locator("#billing-to")).toHaveValue("2026-12-01");
    await page.getByRole("button", { name: "Apply range" }).click();

    await expect(
      page.getByText("End date must be on or after start date.")
    ).toBeVisible();
  });

  test("empty state points to settings when no cards are flagged", async ({
    page,
  }) => {
    await login(page, { currency: "USD" });
    await page.goto("/settings");
    await page
      .getByRole("button", { name: "Mark Credit Card as not a credit card" })
      .click();
    await expect(
      page.getByRole("button", { name: "Mark Credit Card as credit card" })
    ).toBeVisible();

    await page.goto("/reports/billing");
    await expect(page.getByText("No credit cards set up yet.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open Settings" })).toBeVisible();
  });
});