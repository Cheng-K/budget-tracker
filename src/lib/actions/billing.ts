"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/require-user";
import { prisma } from "@/lib/db";
import { billingRangeSchema } from "@/lib/validation";

export type SetBillingPaidResult = { ok: true } | { ok: false; error: string };

/**
 * Paid state is keyed to the exact date range, so changing either date
 * intentionally starts a fresh, unpaid statement.
 */
export async function setBillingStatementPaidAction(
  paymentMethodId: string,
  from: string,
  to: string,
  paid: boolean
): Promise<SetBillingPaidResult> {
  const user = await requireUser();

  const range = billingRangeSchema.safeParse({ from, to });
  if (!range.success) return { ok: false, error: "Invalid date range" };

  const card = await prisma.paymentMethod.findFirst({
    where: { id: paymentMethodId, userId: user.id, isCreditCard: true },
    select: { id: true },
  });
  if (!card) return { ok: false, error: "Credit card not found" };

  const startDate = new Date(`${range.data.from}T00:00:00Z`);
  const endDate = new Date(`${range.data.to}T00:00:00Z`);

  if (paid) {
    await prisma.billingStatement.upsert({
      where: {
        userId_paymentMethodId_startDate_endDate: {
          userId: user.id,
          paymentMethodId: card.id,
          startDate,
          endDate,
        },
      },
      create: {
        userId: user.id,
        paymentMethodId: card.id,
        startDate,
        endDate,
      },
      update: {},
    });
  } else {
    await prisma.billingStatement.deleteMany({
      where: {
        userId: user.id,
        paymentMethodId: card.id,
        startDate,
        endDate,
      },
    });
  }

  revalidatePath("/reports/billing");
  revalidatePath("/reports");
  return { ok: true };
}