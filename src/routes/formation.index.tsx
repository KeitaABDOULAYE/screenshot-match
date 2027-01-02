import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Clock, Lightbulb } from 'lucide-react';
import { z } from 'zod';
import { PageHeader, Panel } from '@/components/app-shell';
import { FormationNav } from '@/components/formation-nav';
import { RouteError, RouteNotFound } from '@/components/route-states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TIPS } from '@/lib/data/courses';
import { COURSE_CATEGORIES, COURSE_LEVELS, COURSE_PAGE_SIZE, normalizeCourseFilters } from '@/lib/courses';
import { coursesQuery } from '@/lib/courses.queries';
import { seo } from '@/lib/seo';
export const Route = createFileRoute('/formation/')({
  validateSearch: z.object({ q: z.string().optional(), cat: z.string().optional(), niveau: z.string().optional(), page: z.number().optional() }),
  loaderDeps: ({ search }) => normalizeCourseFilters(search),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(coursesQuery(deps)),
  head: () => seo('Cours et formations', 'Cours gratuits et aperçus des cours approfondis PRO en électricité, dimensionnement et commande moteur, avec exercices et quiz gratuits.'),
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Page() {
  const filters = normalizeCourseFilters(Route.useSearch());
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(coursesQuery(filters));
  const search = { q: filters.q || undefined, cat: filters.cat || undefined, niveau: filters.niveau || undefined };
  return <div>
    <PageHeader eyebrow="Formation · FREE et PRO" title="Cours et formations" description="Comprendre, pratiquer puis tester ses connaissances. Les cours existants sont conservés et complétés par des exercices corrigés." />
    <FormationNav />
    <form className="mb-4 flex flex-wrap gap-2" onSubmit={e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      void navigate({ to: '.', search: { ...search, q: String(form.get('q') ?? '').trim().slice(0,120) || undefined } });
    }}>
      <Input key={filters.q} name="q" type="search" maxLength={120} aria-label="Rechercher un cours" placeholder="Notion, formule, moteur…" defaultValue={filters.q} className="max-w-lg bg-card" />
      <Button type="submit">Rechercher</Button>
      <Button variant="outline" asChild><Link to="/formation" search={{}}>Réinitialiser</Link></Button>
    </form>
    <nav aria-label="Catégories des cours" className="mb-3 flex flex-wrap gap-2">
      {[{ id:'', label:'Toutes les catégories' }, ...COURSE_CATEGORIES].map(c => <Button key={c.id} variant={filters.cat === c.id ? 'default' : 'outline'} asChild><Link to="/formation" search={{ ...search, cat:c.id || undefined }} aria-current={filters.cat === c.id ? 'page' : undefined}>{c.label}</Link></Button>)}
    </nav>
    <nav aria-label="Niveaux des cours" className="mb-5 flex flex-wrap gap-2">
      {['Tous les niveaux', ...COURSE_LEVELS].map(l => {
        const value = l === 'Tous les niveaux' ? '' : l;
        return <Button key={l} size="sm" variant={filters.niveau === value ? 'default' : 'outline'} asChild><Link to="/formation" search={{ ...search, niveau:value || undefined }} aria-current={filters.niveau === value ? 'page' : undefined}>{l}</Link></Button>;
      })}
    </nav>
    <p className="mb-3 text-sm text-muted-foreground" role="status">{data.total} cours trouvé(s)</p>
    {!data.items.length && <Panel><p>Aucun cours sur cette page. Modifiez vos filtres ou revenez à la première page.</p><Button variant="outline" className="mt-3" asChild><Link to="/formation" search={search}>Première page</Link></Button></Panel>}
    <ul className="grid gap-4 sm:grid-cols-2">
      {data.items.map(c => <li key={c.slug}>
        <Link to="/formation/cours/$slug" params={{ slug:c.slug }} className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-primary">
          <span className="flex flex-wrap items-center gap-3 text-xs font-semibold text-cyan-deep"><span className="rounded bg-accent px-2 py-0.5">{c.level}</span><span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="size-3.5" /> {c.minutes} min</span><span>{c.access==='PRO'?'Réservé à PRO · aperçu':'Gratuit'}</span></span>
          <h2 className="mt-3 text-lg font-semibold">{c.title}</h2><p className="mt-1 text-sm text-muted-foreground">{c.summary}</p>
          <p className="mt-4 text-xs font-medium text-primary">Exercices corrigés · Quiz associé</p>
        </Link>
      </li>)}
    </ul>
    <nav aria-label="Pages des cours" className="my-6 flex flex-wrap items-center gap-3">
      {filters.page > 1 && <Button variant="outline" asChild><Link to="/formation" search={{ ...search, page:filters.page-1 }}>Page précédente</Link></Button>}
      <span className="text-sm">Page {filters.page}</span>
      {filters.page * COURSE_PAGE_SIZE < data.total && <Button variant="outline" asChild><Link to="/formation" search={{ ...search, page:filters.page+1 }}>Page suivante</Link></Button>}
    </nav>
    <Panel className="mt-6"><h2 className="flex items-center gap-2 text-lg font-semibold"><Lightbulb className="size-5 text-cyan-deep" /> Conseils pratiques</h2><ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{TIPS.map(t => <li key={t}>{t}</li>)}</ul><p className="mt-4 text-sm text-muted-foreground">Formation pédagogique, sans certification ni validation réglementaire. Les cours approfondis PRO affichent un aperçu public ; tous les quiz restent gratuits et illimités.</p></Panel>
  </div>;
}
