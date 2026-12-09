import { createFileRoute } from "@tanstack/react-router";

import { PageHeader, Panel } from "@/components/app-shell";
import { FormationNav, FormulaBox } from "@/components/formation-nav";
import { FORMULAS } from "@/lib/data/courses";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/formation/formules")({
  head: () => seo("Formules électriques", "Le formulaire de l'électricien : loi d'Ohm, puissances, chute de tension, moteurs, terre, éclairage, avec les unités."),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader eyebrow="Formation" title="Formules électriques" description="Les formules utilisées dans l'application, avec leurs unités." />
      <FormationNav />
      <div className="space-y-6">
        {FORMULAS.map((g) => (
          <section key={g.group}>
            <h2 className="mb-3 text-lg font-semibold">{g.group}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {g.items.map((f) => (
                <Panel key={f.name} className="p-4">
                  <h3 className="text-sm font-semibold">{f.name}</h3>
                  <div className="my-2"><FormulaBox>{f.formula}</FormulaBox></div>
                  <p className="text-xs text-muted-foreground">{f.note}</p>
                </Panel>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
