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

type Lawyer = { lawyerName: string; lawyerEmail: string };

/** Who to contact, with the e-mail as a link, so every dead end has a next step. */
function LawyerContact({ lawyerName, lawyerEmail }: Lawyer) {
  return (
    <p className="text-sm">
      Obraťte se na advokáta, který vám odkaz poslal: {lawyerName},{" "}
      <a href={`mailto:${lawyerEmail}`} className="whitespace-nowrap text-accent underline underline-offset-4">
        {lawyerEmail}
      </a>
      .
    </p>
  );
}

export function ExpiredScreen(lawyer: Lawyer) {
  return (
    <Screen title="Platnost odkazu vypršela">
      <p className="text-sm">Odkaz pro vyplnění údajů platí 14 dní a tento už neplatí.</p>
      <LawyerContact {...lawyer} />
      <p className="text-sm text-muted-foreground">
        Požádejte o nový odkaz. Údaje, které jste už vyplnili, zůstávají uložené a po otevření nového odkazu budete
        pokračovat tam, kde jste skončili.
      </p>
    </Screen>
  );
}

export function RevokedScreen(lawyer: Lawyer) {
  return (
    <Screen title="Odkaz byl zrušen">
      <p className="text-sm">Advokát tento odkaz zrušil, proto přes něj formulář už otevřít nejde.</p>
      <LawyerContact {...lawyer} />
      <p className="text-sm text-muted-foreground">
        Pokud máte údaje ještě vyplnit, advokát vám pošle nový odkaz. Co jste už vyplnili, zůstává uložené.
      </p>
    </Screen>
  );
}

export function InvalidScreen() {
  return (
    <Screen title="Odkaz není platný">
      <p className="text-sm">
        Takový odkaz neznáme. Nejčastěji se při kopírování ztratí jeho část — zkontrolujte, že jste otevřeli celý odkaz
        z e-mailu nebo zprávy.
      </p>
      <p className="text-sm">
        Pokud to nepomůže, obraťte se na advokáta, který vám odkaz poslal. Mohl vám mezitím poslat novější odkaz, který
        ten starší nahradil.
      </p>
    </Screen>
  );
}
