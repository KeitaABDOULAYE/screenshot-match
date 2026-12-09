import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Lightbulb } from "lucide-react";

import { PageHeader, Panel } from "@/components/app-shell";
import { FormationNav } from "@/components/formation-nav";
import { COURSES, TIPS } from "@/lib/data/courses";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/formation/")({
  head: () => seo("Cours et formations", "Cours d'électricité, formules, exercices corrigés et quiz pour maîtriser le dimensionnement des installations."),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader eyebrow="Formation" title="Cours et formations" description="Les notions utiles pour comprendre chaque calcul de dimensionnement." />
      <FormationNav />
      <ul className="grid gap-4 sm:grid-cols-2">
        {COURSES.map((c) => (
          <li key={c.slug}>
            <Link to="/formation/cours/$slug" params={{ slug: c.slug }} className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-primary">
              <span className="flex items-center gap-3 text-xs font-semibold text-cyan-deep">
                <span className="rounded bg-accent px-2 py-0.5">{c.level}</span>
                <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="size-3.5" /> {c.minutes} min</span>
              </span>
              <h2 className="mt-3 text-lg font-semibold">{c.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{c.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
      <Panel className="mt-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Lightbulb className="size-5 text-cyan-deep" /> Conseils pratiques</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
      </Panel>
    </div>
  );
}
