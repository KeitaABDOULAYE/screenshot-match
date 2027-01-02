import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app-shell";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { relatedStandards, standardQuery } from "@/lib/standards";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/normes/$slug")({
  loader: async ({ context, params }) => {
    const row = await context.queryClient.ensureQueryData(standardQuery(params.slug));
    if (!row) throw notFound();
    return { designation: row.designation, scope: row.scope };
  },
  head: ({ loaderData }) => seo(loaderData?.designation ?? "Référence normative", loaderData?.scope ?? "Résumé pédagogique sourcé d’un référentiel électrique."),
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Page() {
  const { slug } = Route.useParams();
  const { data: s } = useSuspenseQuery(standardQuery(slug));
  if (!s) return <RouteNotFound />;
  const related = relatedStandards(s.slug);
  return <div>
    <Button variant="outline" className="mb-6" asChild><Link to="/normes">Toutes les normes</Link></Button>
    <PageHeader eyebrow="Fiche fondamentale · FREE" title={s.designation} description={s.title} />
    <Panel className="mb-5"><h2 className="font-semibold">Édition et source</h2><p className="mt-2 text-sm">Édition documentée : {s.edition}</p><p className="mt-2 text-sm text-muted-foreground">Notice consultée le {s.checked_on.split("-").reverse().join("/")}. Vérifiez auprès de l’éditeur les évolutions et l’édition exigée pour votre projet.</p><a className="mt-3 inline-block text-sm font-semibold text-primary underline" href={s.source_url} target="_blank" rel="noopener noreferrer">Consulter la source officielle · {s.source_name}</a><p className="mt-2 text-xs text-muted-foreground">La notice publique et le texte complet sont distincts ; l’éditeur peut facturer l’accès au texte intégral.</p></Panel>
    <div className="grid gap-5 md:grid-cols-2"><Panel><h2 className="font-semibold">Domaine d’application</h2><p className="mt-3 text-sm">{s.scope}</p><h2 className="mt-5 font-semibold">Objectif</h2><p className="mt-3 text-sm">{s.objective}</p></Panel><Panel><h2 className="font-semibold">Notions à connaître</h2><ul className="mt-3 list-disc space-y-3 pl-5 text-sm">{s.notions.map((n) => <li key={n}>{n}</li>)}</ul></Panel></div>
    <Panel className="mt-5"><h2 className="font-semibold">Limites et applicabilité</h2><p className="mt-3 text-sm">{s.limits}</p><p className="mt-3 text-sm text-muted-foreground">Cette fiche est un résumé pédagogique de la notice officielle, pas le texte normatif. Elle ne valide ni une installation ni sa conformité et ne crée aucune obligation réglementaire locale.</p></Panel>
    {s.category === "tableaux" && <Button className="mt-5" variant="outline" asChild><Link to="/coffrets">Ouvrir la vue de face des coffrets</Link></Button>}
    {related.length > 0 && <Panel className="mt-5"><h2 className="font-semibold">Références à consulter ensemble</h2><p className="mt-2 text-sm text-muted-foreground">Des domaines complémentaires ou distincts, pas des normes interchangeables.</p><nav aria-label="Références liées" className="mt-3 flex flex-wrap gap-2">{related.map((r) => <Button key={r.slug} variant="outline" asChild><Link to="/normes/$slug" params={{ slug: r.slug }}>Consulter {r.label}</Link></Button>)}</nav></Panel>}
    {["iec-60898-1", "iec-61008-1", "iec-61009-1", "iec-60947-2"].includes(s.slug) && <Button className="mt-5" variant="outline" asChild><Link to="/dimensionnement/protections">Ouvrir le calcul des protections</Link></Button>}
    {s.slug === "iec-60947-4-1" && <Button className="mt-5" variant="outline" asChild><Link to="/schemas-industriels">Ouvrir le démarrage direct</Link></Button>}
  </div>;
}
