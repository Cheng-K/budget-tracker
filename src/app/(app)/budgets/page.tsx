import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { getBudgetSummary, getUnbudgetedSpending } from "@/lib/queries/budgets";
import { listCategories } from "@/lib/queries/categories";
import { getMonthRange } from "@/lib/month";
import { MonthSwitcher } from "@/components/month-switcher";
import { BudgetList } from "@/components/budget-list";
import { CopyLastMonthButton } from "@/components/copy-last-month-button";
import { ListSkeleton } from "@/components/skeletons";

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const monthParam = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const { start: monthDate, key: monthKey } = getMonthRange(monthParam);

  // Started eagerly; streamed into the section below.
  const dataPromise = Promise.all([
    getBudgetSummary(user.id, monthDate),
    listCategories(user.id),
    getUnbudgetedSpending(user.id, monthDate),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold tracking-tight">Budgets</h1>
        <CopyLastMonthButton month={monthKey} />
      </div>

      <Suspense>
        <MonthSwitcher />
      </Suspense>

      <Suspense fallback={<ListSkeleton rows={5} />}>
        <BudgetSection
          data={dataPromise}
          month={monthKey}
          currency={user.currencyCode ?? "USD"}
        />
      </Suspense>
    </div>
  );
}

async function BudgetSection({
  data,
  month,
  currency,
}: {
  data: Promise<[
    Awaited<ReturnType<typeof getBudgetSummary>>,
    Awaited<ReturnType<typeof listCategories>>,
    Awaited<ReturnType<typeof getUnbudgetedSpending>>,
  ]>;
  month: string;
  currency: string;
}) {
  const [summary, categories, unbudgetedSpending] = await data;

  // Categories with an expense kind that don't have budgets yet.
  const budgetedIds = new Set(summary.map((s) => s.categoryId));
  const spentIds = new Set(unbudgetedSpending.map((u) => u.categoryId));
  const unbudgeted = categories.filter(
    (c) => c.kind === "EXPENSE" && !budgetedIds.has(c.id) && !spentIds.has(c.id)
  );

  return (
    <BudgetList
      summary={summary}
      unbudgeted={unbudgeted}
      unbudgetedSpending={unbudgetedSpending}
      month={month}
      currency={currency}
    />
  );
}
