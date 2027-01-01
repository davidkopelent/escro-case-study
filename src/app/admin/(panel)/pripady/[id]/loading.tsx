import { LoadingRegion } from "@/components/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Outline of the detail: heading, action bar, party cards side by side, property summary.
export default function CaseDetailLoading() {
  return (
    <LoadingRegion label="Načítám případ…">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-full max-w-md" />
        <Skeleton className="h-5 w-48" />
      </div>
      <Card className="flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-5 w-full max-w-sm" />
        <Skeleton className="h-11 w-56" />
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <Card key={i} className="gap-3 p-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-8 w-40" />
          </Card>
        ))}
      </div>
      <Card className="gap-2 p-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-full max-w-md" />
        ))}
      </Card>
    </LoadingRegion>
  );
}
