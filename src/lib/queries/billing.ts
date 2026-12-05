import type { Decimal } from "decimal.js";
import { prisma } from "@/lib/db";
import { toDecimal, ZERO } from "@/lib/money";

export interface BillingCard {
  paymentMethodId: string;
  name: string;
  expenses: string;
  refunds: string;
  net: string;
  count: number;
  paid: boolean;
  paidAt: string | null;
}

export interface BillingSummary {
  cards: BillingCard[];
  total: string;
  unpaidTotal: string;
  flaggedCardCount: number;
}

export async function getBillingSummary(
  userId: string,
  from: Date,
  to: Date
): Promise<BillingSummary> {
  const cards = await prisma.paymentMethod.findMany({
    where: { userId, isCreditCard: true, isHidden: false },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { id: true, name: true },
  });

  if (cards.length === 0) {
    return {
      cards: [],
      total: "0.00",
      unpaidTotal: "0.00",
      flaggedCardCount: 0,
    };
  }

  const [rows, paidRows] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["paymentMethodId", "type"],
      where: {
        userId,
        paymentMethodId: { in: cards.map((c) => c.id) },
        date: { gte: from, lte: to },
      },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.billingStatement.findMany({
      where: { userId, startDate: from, endDate: to },
      select: { paymentMethodId: true, paidAt: true },
    }),
  ]);

  const paidAtByCard = new Map(paidRows.map((p) => [p.paymentMethodId, p.paidAt]));

  const totals = new Map<
    string,
    { expenses: Decimal; refunds: Decimal; count: number }
  >();
  for (const row of rows) {
    const entry = totals.get(row.paymentMethodId) ?? {
      expenses: ZERO,
      refunds: ZERO,
      count: 0,
    };
    const amount = toDecimal(row._sum.amount?.toString() ?? "0");
    if (row.type === "INCOME") entry.refunds = entry.refunds.add(amount);
    else entry.expenses = entry.expenses.add(amount);
    entry.count += row._count;
    totals.set(row.paymentMethodId, entry);
  }

  const result: BillingCard[] = [];
  let total = ZERO;
  let unpaidTotal = ZERO;

  for (const card of cards) {
    const entry = totals.get(card.id);
    if (!entry) continue;

    const net = entry.expenses.sub(entry.refunds);
    const paidAt = paidAtByCard.get(card.id) ?? null;
    result.push({
      paymentMethodId: card.id,
      name: card.name,
      expenses: entry.expenses.toFixed(2),
      refunds: entry.refunds.toFixed(2),
      net: net.toFixed(2),
      count: entry.count,
      paid: paidAt !== null,
      paidAt: paidAt ? paidAt.toISOString() : null,
    });

    total = total.add(net);
    if (!paidAt) unpaidTotal = unpaidTotal.add(net);
  }

  return {
    cards: result,
    total: total.toFixed(2),
    unpaidTotal: unpaidTotal.toFixed(2),
    flaggedCardCount: cards.length,
  };
}