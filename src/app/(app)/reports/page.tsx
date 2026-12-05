import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/require-user";
import { getMonthlySummary, getTrendSeries } from "@/lib/queries/reports";
import { getMonthRange } from "@/lib/month";
import { MonthSwitcher } from "@/components/month-switcher";
import { SummaryStats } from "@/components/summary-stats";
import { TrendChart } from "@/components/trend-chart-loader";
import { CategoryPieChart } from "@/components/category-pie-chart-loader";
import { StatsRowSkeleton, ChartSkeleton } from "@/components/skeletons";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const monthParam = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const { start: monthDate, key: monthKey, label: monthLabel } = getMonthRange(monthParam);

  const currency = user.currencyCode ?? "USD";
  // Started eagerly; both sections below await the same in-flight query.
  const summaryPromise = getMonthlySummary(user.id, monthDate);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold tracking-tight">Reports</h1>

      <Link
        href="/reports/billing"
        className="group flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 transition hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CreditCardIcon />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">Billing</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Consolidate credit card payments
            </p>
          </div>
        </div>
        <ChevronRightIcon />
      </Link>

      <Suspense>
        <MonthSwitcher />
      </Suspense>

      {/* Monthly summary */}
      <section>
        <h2 className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{monthLabel}</h2>
        <Suspense fallback={<StatsRowSkeleton />}>
          <SummarySection summary={summaryPromise} currency={currency} />
        </Suspense>
      </section>

      {/* Category breakdown */}
      <section>
        <h2 className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Spending by category</h2>
        <Suspense fallback={<ChartSkeleton />}>
          <CategorySection summary={summaryPromise} currency={currency} monthKey={monthKey} />
        </Suspense>
      </section>

      {/* Trend chart */}
      <section>
        <h2 className="text-sm font-medium text-neutral-700 dark:text-neutral-300">12-month trend</h2>
        <Suspense fallback={<ChartSkeleton />}>
          <TrendSection userId={user.id} />
        </Suspense>
      </section>
    </div>
  );
}

type SummaryPromise = ReturnType<typeof getMonthlySummary>;

async function SummarySection({
  summary: summaryPromise,
  currency,
}: {
  summary: SummaryPromise;
  currency: string;
}) {
  const summary = await summaryPromise;

  return (
    <div className="mt-3">
      <SummaryStats
        income={summary.totalIncome}
        expenses={summary.totalExpenses}
        net={summary.net}
        currency={currency}
      />
    </div>
  );
}

async function CategorySection({
  summary: summaryPromise,
  currency,
  monthKey,
}: {
  summary: SummaryPromise;
  currency: string;
  monthKey: string;
}) {
  const summary = await summaryPromise;

  return (
    <CategoryPieChart
      key={monthKey}
      items={summary.categoryBreakdown}
      currency={currency}
      totalExpenses={summary.totalExpenses}
      monthKey={monthKey}
    />
  );
}

async function TrendSection({ userId }: { userId: string }) {
  const trend = await getTrendSeries(userId, 12);

  return (
    <div className="mt-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:border-neutral-800 dark:bg-neutral-900 p-4">
      <TrendChart data={trend} />
    </div>
  );
}

function CreditCardIcon() {
  return (
    <svg
      width="18"
      height="18"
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

function ChevronRightIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-neutral-400 dark:text-neutral-500"
      aria-hidden
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
