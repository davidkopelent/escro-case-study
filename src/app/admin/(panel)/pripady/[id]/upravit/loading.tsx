import { LoadingRegion } from "@/components/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Outline of the edit form, so the detail's skeleton does not flash in between.
export default function EditCaseLoading() {
  return (
    <LoadingRegion label="Načítám případ…">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <Card className="max-w-3xl gap-6 p-6">
        <Skeleton className="h-6 w-32" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
        <Skeleton className="h-11 w-32" />
      </Card>
    </LoadingRegion>
  );
}
