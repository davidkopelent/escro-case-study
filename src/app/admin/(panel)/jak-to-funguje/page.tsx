import { ChevronDown, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Jak to funguje — Escro" };

const steps = [
  {
    title: "Založíte případ",
    text: "Vyplníte údaje o nemovitosti a dohodnuté podmínky převodu.",
  },
  {
    title: "Pošlete odkazy stranám",
    text: "Pro prodávajícího a kupujícího vytvoříte vlastní odkaz a pošlete jim ho sami. Odkaz platí 14 dní a zobrazí se jen jednou, proto si ho hned zkopírujte.",
  },
  {
    title: "Strany vyplní údaje",
    text: "Přes odkaz, bez registrace, přibližně za 10 minut. Průběh sledujete v seznamu případů.",
  },
  {
    title: "Zkontrolujete údaje",
    text: "V detailu případu vidíte údaje obou stran vedle sebe, včetně nesrovnalostí, které strany nahlásily.",
  },
  {
    title: "Označte jako zkontrolováno",
    text: "A pokračujete přípravou smlouvy z ověřených údajů.",
  },
];

const faq = [
  {
    q: "Jak dlouho odkaz platí?",
    a: "14 dní. Když vyprší, v detailu případu vygenerujete nový.",
  },
  {
    q: "Co když strana odkaz ztratí?",
    a: "V detailu případu odkaz zrušíte a vytvoříte nový. Starý přestane fungovat okamžitě.",
  },
  {
    q: "Vidí strany údaje té druhé?",
    a: "Ne. Každá strana vidí jen svůj formulář a předvyplněné údaje o nemovitosti.",
  },
  {
    q: "Co když údaje o nemovitosti nesouhlasí?",
    a: "Strana to nahlásí přímo ve formuláři a vy to uvidíte v detailu případu.",
  },
  {
    q: "Posílá aplikace stranám e-maily?",
    a: "Ne, odkazy posíláte vy — e-mailem nebo zprávou, jak jste zvyklí.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Jak to funguje</h1>

      {/* Mobile: timeline, FAQ, button stacked. Desktop: FAQ beside the timeline so the page fits one screen. */}
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <Card className="p-6 lg:col-start-1 lg:row-start-1">
          <ol>
            {steps.map((step, i) => (
              <li
                key={step.title}
                className="relative flex gap-4 pb-4 last:pb-0"
              >
                {/* Connector line from this step's circle down to the next one. */}
                {i < steps.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute top-8 bottom-0 left-4 w-px -translate-x-1/2 bg-border"
                  />
                )}
                <span
                  aria-hidden
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary"
                >
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1 pt-1">
                  <h2 className="text-base font-semibold">
                    <span className="sr-only">Krok {i + 1}: </span>
                    {step.title}
                  </h2>
                  <p className="text-sm text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <section
          aria-labelledby="faq"
          className="flex flex-col gap-2 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <h2 id="faq" className="text-base font-semibold">
            Časté otázky
          </h2>
          <Card className="gap-0 divide-y overflow-hidden py-0">
            {faq.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="px-4 pb-3 text-sm text-muted-foreground">
                  {item.a}
                </p>
              </details>
            ))}
          </Card>
        </section>

        <div className="lg:col-start-1 lg:row-start-2">
          <Link href="/admin/pripady/novy" className={buttonVariants()}>
            <Plus aria-hidden data-icon="inline-start" />
            Založit případ
          </Link>
        </div>
      </div>
    </div>
  );
}
