import { formatMoney } from "@/lib/money";

export function BillingTotals({
  total,
  unpaidTotal,
  paidCount,
  cardCount,
  currency,
}: {
  total: string;
  unpaidTotal: string;
  paidCount: number;
  cardCount: number;
  currency: string;
}) {
  const allPaid = paidCount === cardCount;
  const nothingLeft = unpaidTotal === "0.00";

  return (
    <div className="rounded-xl border border-neutral-200 bg-white px-4 py-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Total card bills
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {formatMoney(total, currency)}
          </p>
        </div>
        <div className="text-right" aria-live="polite">
          <p className="text-[12px] uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Remaining
          </p>
          <p
            className={`mt-1 text-sm font-semibold tabular-nums ${
              nothingLeft
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-amber-700 dark:text-amber-400"
            }`}
          >
            {formatMoney(unpaidTotal, currency)}
          </p>
        </div>
      </div>
      <p className="mt-3 border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
        {allPaid
          ? "All bills marked paid"
          : `${paidCount} of ${cardCount} ${cardCount === 1 ? "bill" : "bills"} paid`}
      </p>
    </div>
  );
}