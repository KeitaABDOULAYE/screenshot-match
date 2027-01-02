import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useAuth,useSubscription } from '@/hooks/use-auth';
import { getProCourse } from '@/lib/courses.functions';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Panel } from '@/components/app-shell';
import { FormulaBox } from '@/components/formation-nav';
import { RouteError, RouteNotFound } from '@/components/route-states';
import { Button } from '@/components/ui/button';
import { COURSE_CATEGORIES } from '@/lib/courses';
import { courseQuery } from '@/lib/courses.queries';
import { courseQuizTheme } from '@/lib/quiz-themes';
import { seo } from '@/lib/seo';
export const Route = createFileRoute('/formation/cours/$slug')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(courseQuery(params.slug)),
  head: ({ loaderData }) => loaderData ? seo(loaderData.title, loaderData.summary) : { meta: [{ title:'Cours — XYNERGIX CI' }, { name:'robots', content:'noindex' }] },
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Page() {
  const { slug } = Route.useParams();
  const { data:preview } = useSuspenseQuery(courseQuery(slug));
  const {user}=useAuth();const {isPro,loading}=useSubscription();
  const fetchPro=useServerFn(getProCourse);
  const full=useQuery({queryKey:['pro-course',slug,user?.id],queryFn:()=>fetchPro({data:{slug}}),enabled:preview.access==='PRO'&&!!user&&isPro,retry:false});
  const course=preview.access==='PRO'&&isPro&&full.data?.course?full.data.course:preview;
  const locked=course.access==='PRO'&&(!isPro||!full.data?.course);

  return <article className="mx-auto max-w-3xl">
    <Link to="/formation" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"><ArrowLeft className="size-4" /> Tous les cours</Link>
    <p className="text-xs font-semibold uppercase tracking-widest text-cyan-deep">{COURSE_CATEGORIES.find(c => c.id === course.category)?.label} · {course.level} · {course.minutes} min · {course.access==='PRO'?'XYNERGIX CI PRO':'Gratuit'}</p>
    <h1 className="mt-1 text-3xl font-bold">{course.title}</h1><p className="mt-2 text-muted-foreground">{course.summary}</p>
    {locked&&<Panel className="mt-5"><h2 className="text-lg font-semibold">Réservé à XYNERGIX CI PRO</h2><p className="mt-2 text-sm">Cet aperçu présente le sujet. Le cours détaillé, ses méthodes et les exercices avancés sont réservés aux abonnés actifs et aux essais en cours ; les cours gratuits restent accessibles.</p>{(loading||full.isFetching)&&<p role="status" className="my-3">Vérification de l’accès et chargement du cours…</p>}{full.isError&&<><p role="alert" className="my-3">Le cours approfondi n’a pas pu être chargé.</p><Button variant="outline" onClick={()=>void full.refetch()}>Réessayer le cours PRO</Button></>}{full.data?.denied&&<p role="alert" className="my-3">Votre accès PRO n’est pas actif. Le contenu complet n’a pas été transmis.</p>}<Button asChild className="mt-3"><Link to="/abonnement">Découvrir l’abonnement PRO</Link></Button><p className="mt-3 text-sm">Tous les quiz, y compris les niveaux avancé et professionnel, restent gratuits et illimités.</p></Panel>}
    {!locked&&<><nav aria-label="Plan du cours" className="mt-5 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Dans ce cours</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{course.sections.map((s,i) => <li key={s.heading}><a href={`#section-${i+1}`} className="text-primary hover:underline">{s.heading}</a></li>)}<li><a href="#exercices" className="text-primary hover:underline">Exercices corrigés</a></li><li><a href="#limites" className="text-primary hover:underline">Limites et références</a></li></ol>
    </nav>
    <div className="mt-6 space-y-4">{course.sections.map((s,i) => <div key={s.heading} id={`section-${i+1}`} className="scroll-mt-6"><Panel>
      <h2 className="text-lg font-semibold">{s.heading}</h2><div className="mt-2 space-y-2 text-sm leading-relaxed">{s.paragraphs.map(p => <p key={p}>{p}</p>)}{s.diagram&&<figure className="my-4 rounded-lg border bg-muted/30 p-3"><figcaption className="mb-3 text-sm font-semibold">{s.diagram.title}</figcaption><ol aria-label={s.diagram.title} className="flex flex-wrap items-center gap-2">{s.diagram.labels.map((label,j)=><li key={label} className="flex items-center gap-2"><span className="rounded-lg border bg-card p-3 text-sm">{label}</span>{j<s.diagram!.labels.length-1&&<span aria-hidden="true">→</span>}</li>)}</ol><p className="mt-2 text-xs text-muted-foreground">Illustration fonctionnelle originale XYNERGIX CI, sans dimensions ni symbole normatif revendiqué.</p></figure>}{s.formula && <FormulaBox>{s.formula}</FormulaBox>}</div>
    </Panel></div>)}</div>
    <section id="exercices" className="mt-6 scroll-mt-6">
      <h2 className="mb-3 text-xl font-bold">Exercices corrigés</h2>
      <p className="mb-4 text-sm text-muted-foreground">Essayez de répondre avant d’ouvrir la correction. Les valeurs sont des exemples fictifs, pas les données de votre installation.</p>
      <div className="space-y-3">{course.exercises.map(e => <Panel key={e.title}><h3 className="font-semibold">{e.title}</h3><p className="mt-2 text-sm leading-relaxed">{e.statement}</p><details className="mt-3 rounded-lg border p-3"><summary className="cursor-pointer text-sm font-semibold text-primary">Voir la correction · {e.title}</summary><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">{e.solution.map(line => <li key={line}>{line}</li>)}</ol></details></Panel>)}</div>
    </section>
    <div id="limites" className="mt-6 scroll-mt-6"><Panel><h2 className="text-lg font-semibold">Limites et références</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{course.limits.map(l => <li key={l}>{l}</li>)}</ul><h3 className="mt-4 font-semibold">Repères de lecture</h3><ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-muted-foreground">{course.references.map(r => <li key={r}>{r}</li>)}</ul><p className="mt-3 text-sm">Aucune certification ni autorisation de travaux n’est délivrée par ce cours.</p><Link to="/normes" className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">Consulter les normes et leurs sources</Link></Panel></div>
    </>}
    <div className="mt-6 flex flex-wrap gap-3">{course.tool && <Button asChild><Link to={course.tool.path}>{course.tool.label} <ArrowRight /></Link></Button>}<Button variant="outline" asChild><Link to="/formation/quiz" search={{ theme:courseQuizTheme(course.slug, course.category) || undefined }}>Tester mes connaissances · 10 questions</Link></Button></div>
    <p className="mt-3 text-xs text-muted-foreground">Le quiz porte sur le thème du cours, avec les niveaux gratuits disponibles mélangés : il ne se limite pas à cette leçon.</p>
  </article>;
}
