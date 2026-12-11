import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { PageHeader, Panel } from "@/components/app-shell";
import { PlanStatus } from "@/components/plan-status";
import { FREE_FEATURES, PRO_FEATURES, PRO_PRICE_FCFA, TRIAL_DAYS } from "@/lib/plan";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/abonnement")({
  head: () => seo("Abonnement PRO", "XYNERGIX CI PRO : 1 000 FCFA par mois, essai gratuit de 7 jours. Gestion des projets, historique et export PDF."),
  component: Page,
});

function List({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2 text-sm">
      {items.map((f) => (
        <li key={f} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <Check className="mt-0.5 size-4 text-cyan-deep" /> {f}
        </li>
      ))}
    </ul>
  );
}

function Page() {
  return (
    <div>
      <PageHeader eyebrow="Offres" title="Abonnement PRO" description="Tous les calculs sont gratuits. La version PRO ajoute la gestion des projets, l'historique et l'export PDF." />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel>
          <h2 className="text-lg font-semibold">Version gratuite</h2>
          <p className="mt-2 font-mono text-3xl font-semibold">0 FCFA</p>
          <List items={FREE_FEATURES} />
        </Panel>
        <Panel className="border-primary">
          <h2 className="text-lg font-semibold">XYNERGIX CI PRO</h2>
          <p className="mt-2 font-mono text-3xl font-semibold">
            {PRO_PRICE_FCFA.toLocaleString("fr-FR")} FCFA <span className="font-sans text-sm font-normal text-muted-foreground">par mois</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Essai gratuit de {TRIAL_DAYS} jours, sans paiement.</p>
          <List items={["Tout le contenu de la version gratuite", ...PRO_FEATURES]} />
          <div className="mt-5"><PlanStatus /></div>
        </Panel>
      </div>
      <p className="mt-5 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        Le paiement par Wave et Orange Money sera proposé prochainement. Aucun paiement n'est demandé ni encaissé pour le moment.
      </p>
    </div>
  );
}
