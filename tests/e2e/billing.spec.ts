import { test, expect, type Page } from "@playwright/test";
import { format } from "date-fns";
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

async function openRangePicker(page: Page) {
  await page.getByRole("button", { name: /Statement period/ }).click();
  await expect(
    page.getByRole("button", { name: "Go to the Previous Month" })
  ).toBeVisible();
}

function dayName(date: Date): RegExp {
  return new RegExp(format(date, "PPPP").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
}

async function pickDay(page: Page, date: Date) {
  await page.getByRole("button", { name: dayName(date) }).click();
}

/** Applies the full previous calendar month through the range picker. */
async function applyPreviousMonthRange(page: Page) {
  await openRangePicker(page);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const last = new Date(now.getFullYear(), now.getMonth(), 0);

  await page.getByRole("button", { name: "Go to the Previous Month" }).click();
  await pickDay(page, first);
  await pickDay(page, last);
  await page.getByRole("button", { name: "Apply range" }).click();

  await expect(page).toHaveURL(
    new RegExp(`from=${format(first, "yyyy-MM-dd")}&to=${format(last, "yyyy-MM-dd")}`)
  );
  return { first, last };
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
    await openRangePicker(page);

    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const first = new Date(prev.getFullYear(), prev.getMonth(), 1);
    const last = new Date(prev.getFullYear(), prev.getMonth() + 1, 0);

    await page.getByRole("button", { name: "Go to the Previous Month" }).click();
    await pickDay(page, first);
    await pickDay(page, last);
    await page.getByRole("button", { name: "Apply range" }).click();

    const from = format(first, "yyyy-MM-dd");
    const to = format(last, "yyyy-MM-dd");
    await expect(page).toHaveURL(new RegExp(`from=${from}&to=${to}`));
    await expect(page.getByText("No card charges in this range.")).toBeVisible();
  });

  test("normalizes a backwards selection into a valid range", async ({ page }) => {
    await login(page, { currency: "USD" });
    await page.goto("/reports/billing");
    await openRangePicker(page);

    const now = new Date();
    const later = new Date(now.getFullYear(), now.getMonth(), 20);
    const earlier = new Date(now.getFullYear(), now.getMonth(), 10);

    await pickDay(page, later);
    await pickDay(page, earlier);
    await page.getByRole("button", { name: "Apply range" }).click();

    const from = format(earlier, "yyyy-MM-dd");
    const to = format(later, "yyyy-MM-dd");
    await expect(page).toHaveURL(new RegExp(`from=${from}&to=${to}`));
  });

  test("remembers the last applied range across visits", async ({ page }) => {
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
    const { first, last } = await applyPreviousMonthRange(page);

    await page.goto("/reports/billing");
    await expect(
      page.getByRole("button", { name: /Statement period/ })
    ).toContainText(`${format(first, "d MMM")} – ${format(last, "d MMM yyyy")}`);
    await expect(page.getByText("No card charges in this range.")).toBeVisible();
  });

  test("explicit URL params win over the saved range", async ({ page }) => {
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
    await applyPreviousMonthRange(page);

    const now = new Date();
    const from = format(new Date(now.getFullYear(), now.getMonth(), 1), "yyyy-MM-dd");
    const to = format(new Date(now.getFullYear(), now.getMonth() + 1, 0), "yyyy-MM-dd");
    await page.goto(`/reports/billing?from=${from}&to=${to}`);

    await expect(page.getByText("$42.50").first()).toBeVisible();
    await expect(page.getByText("No card charges in this range.")).toBeHidden();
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