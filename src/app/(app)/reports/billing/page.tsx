import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/require-user";
import { getBillingSummary } from "@/lib/queries/billing";
import { parseSavedBillingRange, resolveBillingRange } from "@/lib/billing";
import { SAVED_BILLING_RANGE_COOKIE } from "@/lib/billing-cookie";
import { BillingRangePicker } from "@/components/billing-range-picker";
import { BillingTotals } from "@/components/billing-totals";
import { BillingCardList } from "@/components/billing-card-list";
import { ListSkeleton, StatsRowSkeleton } from "@/components/skeletons";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const single = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;

  const saved = parseSavedBillingRange(
    (await cookies()).get(SAVED_BILLING_RANGE_COOKIE)?.value
  );
  // Both params or neither: a lone param must not mix with the saved range.
  const hasParams = Boolean(single(sp.from) || single(sp.to));
  const range = resolveBillingRange(
    hasParams ? single(sp.from) : saved?.from,
    hasParams ? single(sp.to) : saved?.to
  );
  const currency = user.currencyCode ?? "USD";
  const summaryPromise = getBillingSummary(user.id, range.from, range.to);

  return (
    <div className="flex flex-col gap-4">
      <Suspense>
        <BillingRangePicker
          key={`${range.fromKey}:${range.toKey}`}
          fromKey={range.fromKey}
          toKey={range.toKey}
        />
      </Suspense>

      <Suspense fallback={<BillingSkeleton />}>
        <BillingContent
          summary={summaryPromise}
          currency={currency}
          fromKey={range.fromKey}
          toKey={range.toKey}
        />
      </Suspense>
    </div>
  );
}

type SummaryPromise = ReturnType<typeof getBillingSummary>;

async function BillingContent({
  summary: summaryPromise,
  currency,
  fromKey,
  toKey,
}: {
  summary: SummaryPromise;
  currency: string;
  fromKey: string;
  toKey: string;
}) {
  const summary = await summaryPromise;

  if (summary.flaggedCardCount === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center dark:border-neutral-700 dark:bg-neutral-900">
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          No credit cards set up yet.
        </p>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Flag your cards in Settings so their bills appear here.
        </p>
        <Link
          href="/settings#payment-methods"
          className="mt-3 inline-block text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
        >
          Open Settings
        </Link>
      </div>
    );
  }

  if (summary.cards.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center dark:border-neutral-700 dark:bg-neutral-900">
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          No card charges in this range.
        </p>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Try a different date range.
        </p>
      </div>
    );
  }

  const paidCount = summary.cards.filter((c) => c.paid).length;

  return (
    <div className="flex flex-col gap-4">
      <BillingTotals
        total={summary.total}
        unpaidTotal={summary.unpaidTotal}
        paidCount={paidCount}
        cardCount={summary.cards.length}
        currency={currency}
      />

      <section>
        <h2 className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Card bills
        </h2>
        <BillingCardList
          items={summary.cards}
          currency={currency}
          fromKey={fromKey}
          toKey={toKey}
        />
      </section>
    </div>
  );
}

function BillingSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <StatsRowSkeleton />
      <ListSkeleton rows={3} />
    </div>
  );
}