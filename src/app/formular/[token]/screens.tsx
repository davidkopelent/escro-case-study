// Link state screens, shared by the server page and the client form (after submit or when a save finds the link gone).
import { CircleCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/labels";

function Screen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-3 p-6">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {children}
    </Card>
  );
}

export function SubmittedScreen({ lawyerName, submittedAt }: { lawyerName: string; submittedAt: Date | null }) {
  return (
    <Screen title="Údaje jsou odeslané">
      <p role="status" className="flex items-start gap-2 rounded-md bg-success p-3 text-sm text-success-foreground">
        <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          Údaje jsme odeslali vašemu advokátovi.
          {submittedAt && ` Odesláno ${formatDateTime(submittedAt)}.`}
        </span>
      </p>
      <p className="text-sm">
        Údaje teď zkontroluje {lawyerName} a ozve se vám, pokud bude potřeba něco doplnit. Potom se připraví kupní
        smlouva.
      </p>
      <p className="text-sm text-muted-foreground">
        Odeslané údaje už přes tento odkaz upravit nelze. Pokud chcete něco změnit, kontaktujte prosím {lawyerName}.
        Stránku můžete zavřít.
      </p>
    </Screen>
  );
}

export function ExpiredScreen() {
  return (
    <Screen title="Platnost odkazu vypršela">
      <p className="text-sm">Odkaz platí 14 dní. Požádejte advokáta, který vám ho poslal, o nový odkaz.</p>
      <p className="text-sm text-muted-foreground">
        Údaje, které jste už vyplnili, zůstanou uložené a po otevření nového odkazu budete pokračovat tam, kde jste
        skončili.
      </p>
    </Screen>
  );
}

export function InvalidScreen() {
  return (
    <Screen title="Odkaz není platný">
      <p className="text-sm">
        Odkaz je neplatný, nebo ho advokát zrušil. Zkontrolujte, zda jste odkaz zkopírovali celý.
      </p>
      <p className="text-sm text-muted-foreground">
        Pokud to nepomůže, požádejte advokáta, který vám odkaz poslal, o nový.
      </p>
    </Screen>
  );
}
