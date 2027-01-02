import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

import { PageHeader, Panel } from "@/components/app-shell";
import { Input } from "@/components/ui/input";
import { LIBRARY } from "@/lib/data/library";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/bibliotheque")({
  validateSearch: z.object({ cat: z.string().optional(), q: z.string().optional() }),
  head: () => seo("Bibliothèque de matériels", "Câbles, disjoncteurs, différentiels, parafoudres, contacteurs, relais, transformateurs, moteurs, luminaires, tableaux : caractéristiques et usages."),
  component: Page,
});

function Page() {
  const { cat, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = (q ?? "").trim().toLowerCase();
  const categories = LIBRARY.filter((c) => !cat || c.id === cat)
    .map((c) => ({ ...c, items: c.items.filter((i) => !term || `${i.name} ${i.usage} ${i.specs.join(" ")}`.toLowerCase().includes(term)) }))
    .filter((c) => c.items.length > 0);
  const chip = "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium";
  return (
    <div>
      <PageHeader eyebrow="Bibliothèque technique" title="Bibliothèque de matériels" description="Caractéristiques générales et domaines d'utilisation par famille. Les valeurs exactes sont toujours celles de la fiche du fabricant." />
      <Panel className="mb-5"><h2 className="font-semibold">Tester vos connaissances</h2><p className="mt-2 text-sm text-muted-foreground">Après consultation, lancez une série gratuite de dix questions mélangées. Les corrections renvoient aux cours, modèles et familles de matériels correspondants.</p><Link to="/formation/quiz" className="mt-3 inline-block font-semibold text-primary underline">Ouvrir les quiz de dix questions</Link></Panel>
      <Panel className="mb-6">
        <h2 className="text-lg font-semibold">Normes et référentiels électriques</h2>
        <p className="mt-2 text-sm text-muted-foreground">Fiches fondamentales gratuites : basse tension, HTA, protection foudre et appareillage industriel. Domaines d’application, éditions documentées et sources officielles, sans validation réglementaire.</p>
        <Link to="/normes" className="mt-3 inline-block font-semibold text-primary underline">Consulter la bibliothèque des normes</Link>
      </Panel>
      <Input
        type="search"
        aria-label="Rechercher un matériel"
        placeholder="Rechercher un matériel…"
        className="mb-3 max-w-md bg-card"
        value={q ?? ""}
        onChange={(e) => void navigate({ to: ".", search: (prev) => ({ ...prev, q: e.target.value || undefined }), replace: true })}
      />
      <nav aria-label="Familles de matériel" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <Link to="/bibliotheque" search={(prev) => ({ ...prev, cat: undefined })} className={`${chip} ${!cat ? "border-navy bg-navy text-navy-foreground" : "bg-card"}`}>Tout</Link>
        {LIBRARY.map((c) => (
          <Link key={c.id} to="/bibliotheque" search={(prev) => ({ ...prev, cat: c.id })} className={`${chip} ${cat === c.id ? "border-navy bg-navy text-navy-foreground" : "bg-card"}`}>
            {c.title}
          </Link>
        ))}
      </nav>
      {categories.length === 0 && <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Aucun matériel ne correspond à cette recherche.</p>}
      <div className="space-y-8">
        {categories.map((c) => (
          <section key={c.id}>
            <h2 className="mb-3 text-xl font-bold">{c.title}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {c.items.map((i) => (
                <Panel key={i.name}>
                  <h3 className="text-base font-semibold">{i.name}</h3>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Caractéristiques</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{i.specs.map((s) => <li key={s}>{s}</li>)}</ul>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Domaine d'utilisation</p>
                  <p className="mt-1 text-sm">{i.usage}</p>
                </Panel>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
