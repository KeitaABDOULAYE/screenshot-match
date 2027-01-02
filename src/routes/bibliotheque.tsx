import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from "zod";

import { PageHeader, Panel } from "@/components/app-shell";
import { Input } from "@/components/ui/input";
import { Button } from '@/components/ui/button';
import { MATERIAL_CATEGORIES, MATERIAL_PAGE_SIZE, normalizeMaterialFilters } from '@/lib/materials';
import { materialsQuery } from '@/lib/materials.queries';
import { ProMaterialDetails } from '@/components/pro-material-details';
import { seo } from "@/lib/seo";
import { materialQuizTheme } from '@/lib/quiz-themes';
import { useState } from 'react';
import { MaterialComparison } from '@/components/material-comparison';

export const Route = createFileRoute("/bibliotheque")({
  validateSearch: z.object({ cat: z.string().optional(), q: z.string().optional(), type:z.string().optional(),page:z.number().optional() }),
  loaderDeps:({search})=>normalizeMaterialFilters(search),
  loader:({context,deps})=>context.queryClient.ensureQueryData(materialsQuery(deps)),
  head: () => seo("Bibliothèque de matériels", "Matériels essentiels gratuits et guides approfondis PRO : câbles, protections, commande, énergie, mesure, terre et accessoires."),
  component: Page,
  pendingComponent:()=> <p className="p-6">Chargement du catalogue…</p>,
  errorComponent:CatalogError,
  notFoundComponent:()=> <p>Catalogue introuvable.</p>,
});
function CatalogError({reset}: ErrorComponentProps) {const router=useRouter();return <Panel><p role="alert">Le catalogue n’a pas pu être chargé.</p><Button className="mt-3" onClick={()=>void router.invalidate().then(reset)}>Réessayer</Button></Panel>;}

function Page() {
  const [selected,setSelected]=useState<{slug:string;name:string}[]>([]);
  const search = Route.useSearch();
  const filters = normalizeMaterialFilters(search);
  const {cat,q}=search;
  const {data}=useSuspenseQuery(materialsQuery(filters));
  const navigate = Route.useNavigate();
  const categories = MATERIAL_CATEGORIES.map(c=>({...c,items:data.items.filter(i=>i.category===c.id)})).filter(c=>c.items.length>0);
  const pages=Math.max(1,Math.ceil(data.total/MATERIAL_PAGE_SIZE));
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
        onChange={(e) => void navigate({ to: ".", search: (prev) => ({ ...prev, q: e.target.value || undefined,page:undefined }), replace: true })}
      />
      <nav aria-label="Familles de matériel" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <Link to="/bibliotheque" search={(prev) => ({ ...prev, cat: undefined,page:undefined })} className={`${chip} ${!cat ? "border-navy bg-navy text-navy-foreground" : "bg-card"}`}>Tout</Link>
        {MATERIAL_CATEGORIES.map((c) => (
          <Link key={c.id} to="/bibliotheque" search={(prev) => ({ ...prev, cat: c.id,page:undefined })} className={`${chip} ${cat === c.id ? "border-navy bg-navy text-navy-foreground" : "bg-card"}`}>
            {c.title}
          </Link>
        ))}
      </nav>
      <label className="mb-4 block max-w-md text-sm">Type de fiche<select className="field-select mt-1" value={filters.type} onChange={e=>void navigate({to:'.',search:prev=>({...prev,type:e.target.value||undefined,page:undefined})})}><option value="">Toutes les fiches</option><option value="famille">Caractéristiques générales</option><option value="reference">Références constructeur</option></select></label>
      <p role="status" className="mb-4 text-sm">{data.total} fiche(s) trouvée(s) · page {filters.page} sur {pages}</p>
      <p className="mb-5 text-xs text-muted-foreground">Fiches générales et références exactes distinctes. Les références constructeur sont documentaires, sans recommandation d’achat ni sélection automatique. Aucune photographie n’est reproduite sans autorisation ; les photos et notices se consultent chez le fabricant. Les anciens documents datés ne remplacent pas la révision en vigueur.</p>
      <MaterialComparison selected={selected} onRemove={slug=>setSelected(prev=>prev.filter(i=>i.slug!==slug))} onClear={()=>setSelected([])}/>
      {categories.length === 0 && <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Aucun matériel ne correspond à cette recherche.</p>}
      <div className="space-y-8">
        {categories.map((c) => (
          <section key={c.id}>
            <h2 className="mb-3 text-xl font-bold">{c.title}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {c.items.map((i) => (
                <Panel key={i.slug}>
                  <h3 className="text-base font-semibold">{i.name}</h3>
                  <Button className="mt-3 h-auto max-w-full whitespace-normal py-2" size="sm" variant="outline" disabled={!selected.some(s=>s.slug===i.slug)&&selected.length>=4} aria-pressed={selected.some(s=>s.slug===i.slug)} onClick={()=>setSelected(prev=>prev.some(s=>s.slug===i.slug)?prev.filter(s=>s.slug!==i.slug):prev.length<4?[...prev,{slug:i.slug,name:i.name}]:prev)}>{selected.some(s=>s.slug===i.slug)?'Retirer de la comparaison':'Ajouter à la comparaison'} · {i.name}</Button>
                  <p className="mt-2 text-xs font-semibold text-primary">{i.scope==='reference'?'Référence constructeur documentée':'Caractéristiques générales par famille'} · {i.access}</p>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Caractéristiques</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{i.specs.map((s) => <li key={s}>{s}</li>)}</ul>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Domaine d'utilisation</p>
                  <p className="mt-1 text-sm">{i.usage}</p>
                  <Link to="/formation/quiz" search={{theme:materialQuizTheme(i.category) || undefined}} className="mt-3 inline-block text-sm font-semibold text-primary underline">Quiz du thème · {i.name}</Link>
                  {i.access==='PRO'&&<ProMaterialDetails slug={i.slug} name={i.name}/>}
                  {i.sources.length>0&&<div className="mt-4"><h4 className="text-sm font-semibold">Documentation officielle</h4><ul className="mt-2 space-y-2 text-sm">{i.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">{source.label}</a></li>)}</ul><p className="mt-2 text-xs text-muted-foreground">Dimensions, disponibilité locale, version et conditions d’emploi à confirmer auprès du fabricant.</p></div>}
                </Panel>
              ))}
            </div>
          </section>
        ))}
      </div>
      <nav aria-label="Pages du catalogue" className="mt-6 flex flex-wrap gap-2">{filters.page>1&&<Button variant="outline" asChild><Link to="/bibliotheque" search={prev=>({...prev,page:filters.page-1})}>Page précédente</Link></Button>}{filters.page<pages&&<Button variant="outline" asChild><Link to="/bibliotheque" search={prev=>({...prev,page:filters.page+1})}>Page suivante</Link></Button>}{filters.page>pages&&<Button variant="outline" asChild><Link to="/bibliotheque" search={prev=>({...prev,page:undefined})}>Première page</Link></Button>}<Button variant="outline" asChild><Link to="/bibliotheque" search={{}}>Réinitialiser la recherche</Link></Button></nav>
    </div>
  );
}
