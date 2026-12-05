import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/db";
import { getBillingSummary } from "@/lib/queries/billing";
import { setBillingStatementPaidAction } from "@/lib/actions/billing";
import {
  addTransaction,
  createTestUser,
  cleanupTestUsers,
  actAs,
  type TestUser,
} from "./helpers";

const FROM = new Date("2026-11-01T00:00:00Z");
const TO = new Date("2026-11-30T00:00:00Z");

let t: TestUser;

beforeEach(async () => {
  t = await createTestUser();
  await prisma.paymentMethod.updateMany({
    where: { userId: t.user.id },
    data: { isCreditCard: false },
  });
  actAs(t);
});

afterEach(async () => {
  await cleanupTestUsers();
});

async function makeCard(name: string, overrides: { isCreditCard?: boolean; isHidden?: boolean } = {}) {
  return prisma.paymentMethod.create({
    data: {
      userId: t.user.id,
      name,
      isCreditCard: overrides.isCreditCard ?? true,
      isHidden: overrides.isHidden ?? false,
    },
  });
}

describe("getBillingSummary", () => {
  it("nets refunds against expenses for flagged cards only", async () => {
    const card = await makeCard("Visa");
    const debit = await makeCard("Debit", { isCreditCard: false });
    const hidden = await makeCard("Old Visa", { isHidden: true });

    await addTransaction(t, {
      amount: "100.00",
      paymentMethodId: card.id,
      date: new Date("2026-11-05T00:00:00Z"),
    });
    await addTransaction(t, {
      type: "INCOME",
      categoryId: t.incomeCategory.id,
      amount: "20.00",
      paymentMethodId: card.id,
      date: new Date("2026-11-06T00:00:00Z"),
    });
    await addTransaction(t, {
      amount: "50.00",
      paymentMethodId: debit.id,
      date: new Date("2026-11-07T00:00:00Z"),
    });
    await addTransaction(t, {
      amount: "30.00",
      paymentMethodId: hidden.id,
      date: new Date("2026-11-08T00:00:00Z"),
    });

    const summary = await getBillingSummary(t.user.id, FROM, TO);

    expect(summary.cards).toEqual([
      {
        paymentMethodId: card.id,
        name: "Visa",
        expenses: "100.00",
        refunds: "20.00",
        net: "80.00",
        count: 2,
        paid: false,
        paidAt: null,
      },
    ]);
    expect(summary.total).toBe("80.00");
    expect(summary.unpaidTotal).toBe("80.00");
    expect(summary.flaggedCardCount).toBe(1);
  });

  it("uses inclusive date boundaries", async () => {
    const card = await makeCard("Visa");

    await addTransaction(t, {
      amount: "10.00",
      paymentMethodId: card.id,
      date: new Date("2026-10-31T00:00:00Z"),
    });
    await addTransaction(t, {
      amount: "1.00",
      paymentMethodId: card.id,
      date: FROM,
    });
    await addTransaction(t, {
      amount: "2.00",
      paymentMethodId: card.id,
      date: TO,
    });

    const summary = await getBillingSummary(t.user.id, FROM, TO);
    expect(summary.cards[0].expenses).toBe("3.00");
    expect(summary.cards[0].count).toBe(2);
  });

  it("marks a card paid only for the exact range", async () => {
    const card = await makeCard("Visa");
    await addTransaction(t, {
      amount: "40.00",
      paymentMethodId: card.id,
      date: new Date("2026-11-05T00:00:00Z"),
    });
    await prisma.billingStatement.create({
      data: {
        userId: t.user.id,
        paymentMethodId: card.id,
        startDate: FROM,
        endDate: TO,
      },
    });

    const exact = await getBillingSummary(t.user.id, FROM, TO);
    expect(exact.cards[0].paid).toBe(true);
    expect(exact.cards[0].paidAt).toBeTruthy();
    expect(exact.unpaidTotal).toBe("0.00");

    const narrower = await getBillingSummary(
      t.user.id,
      FROM,
      new Date("2026-11-29T00:00:00Z")
    );
    expect(narrower.cards[0].paid).toBe(false);
    expect(narrower.unpaidTotal).toBe("40.00");
  });

  it("sums the grand total across active cards", async () => {
    const visa = await makeCard("Visa");
    const amex = await makeCard("Amex");

    await addTransaction(t, {
      amount: "100.00",
      paymentMethodId: visa.id,
      date: new Date("2026-11-05T00:00:00Z"),
    });
    await addTransaction(t, {
      amount: "50.00",
      paymentMethodId: amex.id,
      date: new Date("2026-11-06T00:00:00Z"),
    });

    const summary = await getBillingSummary(t.user.id, FROM, TO);
    expect(summary.cards).toHaveLength(2);
    expect(summary.total).toBe("150.00");
  });

  it("omits flagged cards with no activity in the range", async () => {
    await makeCard("Unused Visa");

    const summary = await getBillingSummary(t.user.id, FROM, TO);
    expect(summary.cards).toEqual([]);
    expect(summary.total).toBe("0.00");
    expect(summary.unpaidTotal).toBe("0.00");
    expect(summary.flaggedCardCount).toBe(1);
  });

  it("reports zero flagged cards separately from zero activity", async () => {
    const summary = await getBillingSummary(t.user.id, FROM, TO);
    expect(summary.flaggedCardCount).toBe(0);
    expect(summary.cards).toEqual([]);
  });
});

describe("setBillingStatementPaidAction", () => {
  it("creates and removes a paid marker for the exact range", async () => {
    const card = await makeCard("Visa");

    expect(
      await setBillingStatementPaidAction(card.id, "2026-11-01", "2026-11-30", true)
    ).toEqual({ ok: true });

    const row = await prisma.billingStatement.findFirst({
      where: { userId: t.user.id, paymentMethodId: card.id },
    });
    expect(row?.startDate.toISOString()).toBe(FROM.toISOString());
    expect(row?.endDate.toISOString()).toBe(TO.toISOString());

    expect(
      await setBillingStatementPaidAction(card.id, "2026-11-01", "2026-11-30", false)
    ).toEqual({ ok: true });
    expect(await prisma.billingStatement.count({ where: { userId: t.user.id } })).toBe(0);
  });

  it("rejects a reversed range", async () => {
    const card = await makeCard("Visa");

    expect(
      await setBillingStatementPaidAction(card.id, "2026-11-30", "2026-11-01", true)
    ).toEqual({ ok: false, error: "Invalid date range" });
    expect(await prisma.billingStatement.count({ where: { userId: t.user.id } })).toBe(0);
  });

  it("rejects a card that is not flagged as a credit card", async () => {
    const debit = await makeCard("Debit", { isCreditCard: false });

    expect(
      await setBillingStatementPaidAction(debit.id, "2026-11-01", "2026-11-30", true)
    ).toEqual({ ok: false, error: "Credit card not found" });
  });

  it("rejects another user's card", async () => {
    const other = await createTestUser();
    const otherCard = await prisma.paymentMethod.create({
      data: {
        userId: other.user.id,
        name: "Their Visa",
        isCreditCard: true,
      },
    });

    expect(
      await setBillingStatementPaidAction(
        otherCard.id,
        "2026-11-01",
        "2026-11-30",
        true
      )
    ).toEqual({ ok: false, error: "Credit card not found" });
    expect(
      await prisma.billingStatement.count({ where: { userId: other.user.id } })
    ).toBe(0);
  });
});