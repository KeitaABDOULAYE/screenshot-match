import { createFileRoute } from "@tanstack/react-router";

import { PageHeader, Panel } from "@/components/app-shell";
import { FormationNav } from "@/components/formation-nav";
import { EXERCISES } from "@/lib/data/courses";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/formation/exercices")({
  head: () => seo("Exercices corrigés", "Exercices d'électricité avec correction détaillée : courant, chute de tension, moteur, prise de terre, éclairage."),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader eyebrow="Formation" title="Exercices corrigés" description="Cherchez d'abord, puis affichez la correction détaillée." />
      <FormationNav />
      <ol className="space-y-4">
        {EXERCISES.map((e, i) => (
          <li key={e.title}>
            <Panel>
              <h2 className="text-lg font-semibold">{i + 1}. {e.title}</h2>
              <p className="mt-2 text-sm">{e.statement}</p>
              <details className="mt-3 rounded-lg border bg-muted/40">
                <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-primary">Voir la correction</summary>
                <ol className="list-decimal space-y-1 border-t px-4 py-3 pl-9 text-sm">{e.solution.map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            </Panel>
          </li>
        ))}
      </ol>
    </div>
  );
}
