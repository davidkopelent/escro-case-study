import { LoadingRegion } from "@/components/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewCaseLoading() {
  return (
    <LoadingRegion label="Načítám průvodce…">
      <Skeleton className="h-8 w-48" />
      <Card className="gap-6 p-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-1 w-full" />
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
        <Skeleton className="h-11 w-32" />
      </Card>
    </LoadingRegion>
  );
}
