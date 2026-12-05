"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function BillingRangePicker({
  fromKey,
  toKey,
}: {
  fromKey: string;
  toKey: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function apply(form: HTMLFormElement) {
    const data = new FormData(form);
    const nextFrom = String(data.get("from") ?? "");
    const nextTo = String(data.get("to") ?? "");

    if (!nextFrom || !nextTo) {
      setError("Choose both dates.");
      return;
    }
    if (nextFrom > nextTo) {
      setError("End date must be on or after start date.");
      return;
    }

    setError(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", nextFrom);
    params.set("to", nextTo);
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
      className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="billing-from"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400"
          >
            From
          </label>
          <input
            id="billing-from"
            name="from"
            type="date"
            defaultValue={fromKey}
            onChange={() => setError(null)}
            required
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "billing-range-error" : undefined}
            className="mt-1 block w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 [color-scheme:light] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:[color-scheme:dark]"
          />
        </div>
        <div>
          <label
            htmlFor="billing-to"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400"
          >
            To
          </label>
          <input
            id="billing-to"
            name="to"
            type="date"
            defaultValue={toKey}
            onChange={() => setError(null)}
            required
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "billing-range-error" : undefined}
            className="mt-1 block w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 [color-scheme:light] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:[color-scheme:dark]"
          />
        </div>
      </div>

      {error && (
        <p
          id="billing-range-error"
          role="alert"
          className="mt-2 text-xs text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-neutral-900"
      >
        {isPending ? "Applying…" : "Apply range"}
      </button>
    </form>
  );
}