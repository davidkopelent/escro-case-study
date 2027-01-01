import { Brand } from "@/components/brand";
import { LoadingRegion } from "@/components/loading-region";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Same column and spacing as the form, so it does not jump when the link is resolved.
export default function PartyFormLoading() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:pt-10 sm:pb-20">
      <LoadingRegion label="Načítám formulář…">
        <div className="flex min-h-11 items-center">
          <Brand />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-1 w-full" />
        </div>
        <Card className="gap-6 p-4 sm:p-6">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </Card>
      </LoadingRegion>
    </main>
  );
}
