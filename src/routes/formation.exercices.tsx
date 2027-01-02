import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { PageHeader, Panel } from '@/components/app-shell';
import { FormationNav } from '@/components/formation-nav';
import { RouteError, RouteNotFound } from '@/components/route-states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EXERCISES } from '@/lib/data/courses';
import { COURSE_CATEGORIES, COURSE_LEVELS, COURSE_PAGE_SIZE, normalizeCourseFilters } from '@/lib/courses';
import { courseExercisesQuery } from '@/lib/courses.queries';
import { courseQuizTheme } from '@/lib/quiz-themes';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/formation/exercices')({
  validateSearch: z.object({ q: z.string().optional(), cat: z.string().optional(), niveau: z.string().optional(), page: z.number().optional() }),
  loaderDeps: ({ search }) => normalizeCourseFilters(search),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(courseExercisesQuery(deps)),
  head: () => seo('Exercices corrigés', 'Exercices gratuits et aperçus des exercices avancés PRO : recherche, catégories, niveaux et limites pédagogiques.'),
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Correction({ title, solution }: { title: string; solution: string[] }) {
  return <details className="mt-3 rounded-lg border bg-muted/40"><summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-primary">Voir la correction · {title}</summary><ol className="list-decimal space-y-2 border-t px-4 py-3 pl-9 text-sm">{solution.map(s => <li key={s}>{s}</li>)}</ol></details>;
}
function Page() {
  const filters = normalizeCourseFilters(Route.useSearch());
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(courseExercisesQuery(filters));
  const search = { q: filters.q || undefined, cat: filters.cat || undefined, niveau: filters.niveau || undefined };
  return <div>
    <PageHeader eyebrow="Formation · Gratuit" title="Exercices corrigés" description="Cherchez d’abord, puis ouvrez la correction. Retrouvez les exercices regroupés par cours et les cinq exercices initiaux." />
    <FormationNav />
    <Panel className="mb-6"><p className="text-sm">Les valeurs et objectifs sont fictifs. Ces exercices ne certifient pas une installation et ne prescrivent aucun calibre, réglage ou opération réelle.</p><details className="mt-3"><summary className="cursor-pointer font-semibold text-primary">Les 5 exercices initiaux</summary><ol className="mt-4 space-y-5">{EXERCISES.map(e => <li key={e.title}><h2 className="font-semibold">{e.title}</h2><p className="mt-2 text-sm">{e.statement}</p><Correction title={e.title} solution={e.solution} /></li>)}</ol></details></Panel>
    <h2 className="mb-3 text-xl font-bold">Exercices des cours</h2>
    <form className="mb-4 flex flex-wrap gap-2" onSubmit={e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      void navigate({ to: '.', search: { ...search, q: String(form.get('q') ?? '').trim().slice(0,120) || undefined } });
    }}><Input key={filters.q} name="q" type="search" maxLength={120} aria-label="Rechercher un cours avec exercices" placeholder="Sujet du cours : moteur, triphasé…" defaultValue={filters.q} className="max-w-lg bg-card" /><Button type="submit">Rechercher</Button><Button variant="outline" asChild><Link to="/formation/exercices" search={{}}>Réinitialiser</Link></Button></form>
    <p className="mb-3 text-xs text-muted-foreground">La recherche porte sur les titres et résumés des cours, pas sur le texte des corrections. Les filtres ne concernent pas les cinq exercices initiaux.</p>
    <nav aria-label="Catégories des exercices" className="mb-3 flex flex-wrap gap-2">{[{ id:'', label:'Toutes les catégories' }, ...COURSE_CATEGORIES].map(c => <Button key={c.id} variant={filters.cat === c.id ? 'default' : 'outline'} asChild><Link to="/formation/exercices" search={{ ...search, cat:c.id || undefined }} aria-current={filters.cat === c.id ? 'page' : undefined}>{c.label}</Link></Button>)}</nav>
    <nav aria-label="Niveaux des exercices" className="mb-5 flex flex-wrap gap-2">{['Tous les niveaux', ...COURSE_LEVELS].map(l => { const value = l === 'Tous les niveaux' ? '' : l; return <Button key={l} size="sm" variant={filters.niveau === value ? 'default' : 'outline'} asChild><Link to="/formation/exercices" search={{ ...search, niveau:value || undefined }} aria-current={filters.niveau === value ? 'page' : undefined}>{l}</Link></Button>; })}</nav>
    <p role="status" className="mb-4 text-sm text-muted-foreground">{data.total} cours trouvé(s) · exercices regroupés par cours</p>
    {!data.items.length && <Panel><p>Aucun cours sur cette page. Modifiez les filtres ou revenez à la première page.</p><Button className="mt-3" variant="outline" asChild><Link to="/formation/exercices" search={search}>Première page</Link></Button></Panel>}
    <div className="space-y-6">{data.items.map(course => <section key={course.slug} aria-label={`Exercices · ${course.title}`}><Panel>
      <p className="text-xs font-semibold text-cyan-deep">{COURSE_CATEGORIES.find(c => c.id === course.category)?.label} · {course.level} · {course.access==='PRO'?'PRO · aperçu':'Gratuit'}</p>
      <h2 className="mt-2 text-lg font-bold">{course.title}</h2>
      {course.access==='PRO'&&<p className="mt-3 text-sm">Exercices avancés réservés à PRO : ouvrez le cours pour vérifier votre accès. Le texte complet n’est pas transmis sur cette page publique.</p>}
      <ol className="mt-4 space-y-5">{course.exercises.map(e => <li key={e.title}><h3 className="font-semibold">{e.title}</h3><p className="mt-2 text-sm leading-relaxed">{e.statement}</p><Correction title={e.title} solution={e.solution} /></li>)}</ol>
      <details className="mt-4 rounded-lg border p-3"><summary className="cursor-pointer text-sm font-semibold">Limites et références · {course.title}</summary><ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{[...course.limits,...course.references].map(line => <li key={line}>{line}</li>)}</ul></details>
      <div className="mt-4 flex flex-wrap gap-3"><Button variant="outline" asChild><Link to="/formation/cours/$slug" params={{slug:course.slug}}>Lire le cours</Link></Button><Button variant="outline" asChild><Link to="/formation/quiz" search={{theme:courseQuizTheme(course.slug, course.category) || undefined}}>Quiz du thème · 10 questions</Link></Button></div>
    </Panel></section>)}</div>
    <nav aria-label="Pages des exercices" className="my-6 flex flex-wrap items-center gap-3">{filters.page > 1 && <Button variant="outline" asChild><Link to="/formation/exercices" search={{...search,page:filters.page-1}}>Page précédente</Link></Button>}<span className="text-sm">Page {filters.page}</span>{filters.page * COURSE_PAGE_SIZE < data.total && <Button variant="outline" asChild><Link to="/formation/exercices" search={{...search,page:filters.page+1}}>Page suivante</Link></Button>}</nav>
    <p className="text-xs text-muted-foreground">Les quiz portent sur un thème, pas uniquement sur l’exercice choisi. Aucune réponse saisie ni progression n’est enregistrée sur cette page.</p>
  </div>;
}
