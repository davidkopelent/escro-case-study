"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type CaseTab = "prehled" | "historie";

/**
 * Overview (warnings, parties, property) and the change history as two tabs. The open tab is kept in the URL
 * (?zalozka=historie), so a reload or a shared link opens the same one.
 */
export function CaseTabs({
  initialTab,
  historyCount,
  overview,
  history,
}: {
  initialTab: CaseTab;
  historyCount: number;
  overview: React.ReactNode;
  history: React.ReactNode;
}) {
  return (
    <Tabs
      defaultValue={initialTab}
      onValueChange={(value) => {
        const url = new URL(window.location.href);
        if (value === "historie") url.searchParams.set("zalozka", "historie");
        else url.searchParams.delete("zalozka");
        window.history.replaceState(null, "", url);
      }}
    >
      <TabsList aria-label="Části případu">
        <TabsTrigger value="prehled">Přehled</TabsTrigger>
        <TabsTrigger value="historie">
          Historie změn <span className="text-muted-foreground tabular-nums">{historyCount}</span>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="prehled">{overview}</TabsContent>
      <TabsContent value="historie">{history}</TabsContent>
    </Tabs>
  );
}
