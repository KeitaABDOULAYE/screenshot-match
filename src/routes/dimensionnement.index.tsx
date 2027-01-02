import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/app-shell";
import { CALCS } from "@/lib/calc";
import { DISCLAIMER } from "@/lib/calc/types";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dimensionnement/")({
  head: () => seo("Dimensionnement électrique", "Bilan de puissance, câbles, protections, chute de tension, moteurs, mise à la terre et éclairage : tous les modules de calcul."),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader
        eyebrow="Cœur de l'application"
        title="Dimensionnement électrique"
        description="Chaque module affiche ses hypothèses, ses formules, ses unités et ses limites. Monophasé et triphasé."
      />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <li><Link to="/generateur" className="flex h-full flex-col rounded-xl border border-primary/30 bg-card p-5 shadow-card"><span className="text-xs font-semibold text-cyan-deep">XYNERGIX CI PRO · PREMIER LOT</span><h2 className="mt-2 text-lg font-semibold">Générateur d’installation</h2><p className="mt-1 flex-1 text-sm text-muted-foreground">Pièces, équipements, départs de travail et bilan documenté. Aucun choix arbitraire de matériel.</p><span className="mt-4 text-sm font-semibold text-primary">Ouvrir le générateur</span></Link></li>
        {CALCS.map((c, i) => (
          <li key={c.kind}>
            <Link to={c.path} className="group flex h-full flex-col rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-primary">
              <span className="font-mono text-xs font-semibold text-cyan-deep">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="mt-2 text-lg font-semibold">{c.title}</h2>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{c.description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                Ouvrir le module <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-lg border border-warning/30 bg-warning-soft p-3 text-xs">{DISCLAIMER}</p>
    </div>
  );
}
