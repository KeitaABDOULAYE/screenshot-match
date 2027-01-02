import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { PageHeader, Panel } from "@/components/app-shell";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STANDARD_CATEGORIES, STANDARDS_PAGE_SIZE, normalizeStandardFilters, standardsQuery } from "@/lib/standards";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/normes/")({
  validateSearch: z.object({ q: z.string().optional(), cat: z.string().optional(), page: z.number().optional() }),
  loaderDeps: ({ search }) => normalizeStandardFilters(search),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(standardsQuery(deps)),
  head: () => seo("Bibliothèque des normes", "Références NF C 15-100, NF C 13-100/200 et IEC : basse tension, HTA, foudre, appareillage industriel et tableaux, avec sources officielles."),
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Page() {
  const search = Route.useSearch();
  const filters = normalizeStandardFilters(search);
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(standardsQuery(filters));
  return <div>
    <PageHeader eyebrow="Bibliothèque technique · FREE" title="Bibliothèque des normes" description="Comprendre le domaine d’un référentiel et retrouver sa source officielle. Ces fiches fondamentales sont gratuites." />
    <Panel className="mb-6">
      <h2 className="font-semibold">Des repères, pas une validation réglementaire</h2>
      <p className="mt-2 text-sm text-muted-foreground">Résumés pédagogiques des notices publiques, sans reproduction intégrale. Une norme, une recommandation et une obligation réglementaire ne sont pas interchangeables. Vérifiez les textes locaux et contractuels applicables, notamment en Côte d’Ivoire.</p>
    </Panel>
    <form className="mb-4 flex flex-wrap gap-2" onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      void navigate({ to: ".", search: { q: String(form.get("q") ?? "").trim().slice(0, 120) || undefined, cat: filters.cat || undefined } });
    }}>
      <Input key={filters.q} type="search" name="q" maxLength={120} aria-label="Rechercher une norme" placeholder="Référence, fonction ou domaine…" defaultValue={filters.q} className="max-w-lg bg-card" />
      <Button type="submit">Rechercher</Button>
      <Button variant="outline" asChild><Link to="/normes" search={{}}>Réinitialiser</Link></Button>
    </form>
    <nav aria-label="Domaines des normes" className="mb-5 flex flex-wrap gap-2">
      {[{ id: "", label: "Tous les domaines" }, ...STANDARD_CATEGORIES].map((c) => <Button key={c.id} variant={filters.cat === c.id ? "default" : "outline"} asChild><Link to="/normes" search={{ q: filters.q || undefined, cat: c.id || undefined }} aria-current={filters.cat === c.id ? "page" : undefined}>{c.label}</Link></Button>)}
    </nav>
    <p className="mb-3 text-sm text-muted-foreground" role="status">{data.total} référence(s) trouvée(s)</p>
    {!data.items.length && <Panel><p>Aucune référence sur cette page. Modifiez la recherche ou revenez à la première page.</p><Button variant="outline" className="mt-3" asChild><Link to="/normes" search={{ q: filters.q || undefined, cat: filters.cat || undefined }}>Première page</Link></Button></Panel>}
    <div className="grid gap-4 md:grid-cols-2">
      {data.items.map((s) => <Panel key={s.slug}>
        <div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-bold">{s.designation}</h2><span className="rounded-full bg-muted px-2 py-1 text-xs">FREE</span></div>
        <p className="mt-2 font-medium">{s.title}</p><p className="mt-2 text-xs text-muted-foreground">Édition documentée : {s.edition}</p><p className="mt-3 text-sm">{s.scope}</p>
        <Button className="mt-4" variant="outline" asChild><Link to="/normes/$slug" params={{ slug: s.slug }}>Consulter {s.designation}</Link></Button>
      </Panel>)}
    </div>
    <nav aria-label="Pages des normes" className="my-6 flex items-center gap-3">
      {filters.page > 1 && <Button variant="outline" asChild><Link to="/normes" search={{ ...search, page: filters.page - 1 }}>Page précédente</Link></Button>}
      <span className="text-sm">Page {filters.page}</span>
      {filters.page * STANDARDS_PAGE_SIZE < data.total && <Button variant="outline" asChild><Link to="/normes" search={{ ...search, page: filters.page + 1 }}>Page suivante</Link></Button>}
    </nav>
    <Button variant="outline" asChild><Link to="/bibliotheque">Retour aux matériels</Link></Button>
  </div>;
}
