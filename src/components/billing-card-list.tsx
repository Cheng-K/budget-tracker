"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney, toDecimal } from "@/lib/money";
import { setBillingStatementPaidAction } from "@/lib/actions/billing";
import type { BillingCard } from "@/lib/queries/billing";

function formatPaidAt(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function BillingCardList({
  items,
  currency,
  fromKey,
  toKey,
}: {
  items: BillingCard[];
  currency: string;
  fromKey: string;
  toKey: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function togglePaid(card: BillingCard) {
    setError(null);
    startTransition(async () => {
      const result = await setBillingStatementPaidAction(
        card.paymentMethodId,
        fromKey,
        toKey,
        !card.paid
      );
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <div>
      {error && (
        <p
          role="alert"
          className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <ul className="mt-3 divide-y divide-neutral-100 overflow-hidden rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
        {items.map((card) => {
          const hasRefund = toDecimal(card.refunds).gt(0);

          return (
            <li
              key={card.paymentMethodId}
              className="flex items-start justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                  <CreditCardIcon />
                </span>
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium">{card.name}</p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    {card.count} {card.count === 1 ? "charge" : "charges"}
                    {hasRefund && ` · ${formatMoney(card.refunds, currency)} refunded`}
                  </p>
                  {card.paid && card.paidAt && (
                    <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-400">
                      Paid {formatPaidAt(card.paidAt)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <p className="text-sm font-semibold tabular-nums">
                  {formatMoney(card.net, currency)}
                </p>
                <button
                  type="button"
                  onClick={() => togglePaid(card)}
                  disabled={isPending}
                  aria-pressed={card.paid}
                  aria-label={`${card.name}: ${card.paid ? "Paid" : "Mark paid"}`}
                  className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-neutral-900 ${
                    card.paid
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : "border-neutral-300 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  }`}
                >
                  {card.paid && <CheckIcon />}
                  {card.paid ? "Paid" : "Mark paid"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CreditCardIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m20 6-11 11-5-5" />
    </svg>
  );
}