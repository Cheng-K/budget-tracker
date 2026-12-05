import { ListSkeleton, StatsRowSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-36 animate-pulse rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
      <StatsRowSkeleton />
      <ListSkeleton rows={3} />
    </div>
  );
}