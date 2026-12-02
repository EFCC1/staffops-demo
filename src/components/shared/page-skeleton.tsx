import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shown by each route's loading.tsx while the page loads. */
export function PageSkeleton({ variant = "table" }: { variant?: "overview" | "table" | "cards" | "report" }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-7 w-full max-w-lg" />
      </div>
      {variant === "overview" && (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Skeleton className="h-[360px] rounded-xl xl:col-span-2" />
            <Skeleton className="h-[360px] rounded-xl" />
          </div>
        </>
      )}
      {variant === "table" && (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <Skeleton className="h-9 w-full max-w-md" />
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      )}
      {variant === "cards" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      )}
      {variant === "report" && <Skeleton className="mx-auto h-[520px] max-w-3xl rounded-xl" />}
    </div>
  );
}
