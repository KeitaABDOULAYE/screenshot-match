import { createFileRoute, Link, useHydrated } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { queryOptions, useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { PageHeader, Panel } from '@/components/app-shell';
import { FormationNav } from '@/components/formation-nav';
import { Button } from '@/components/ui/button';
import { RouteError, RouteNotFound } from '@/components/route-states';
import { useAuth } from '@/hooks/use-auth';
import { getQuizCounts, pickQuizRound, correctQuizRound, saveQuizRound, getQuizHistory, getQuizAttempt } from '@/lib/quiz.functions';
import { quizChoiceLabels, toggleQuizChoice, quizCorrectionSchema, quizExclusions, quizResource, type QuizCorrection, type QuizQuestion, type QuizSubmission } from '@/lib/quiz';
import { QUIZ_THEMES, QUIZ_LEVELS, normalizeQuizFilters, quizSelectionCount, type QuizLevel, type QuizTheme } from '@/lib/quiz-themes';
import { seo } from '@/lib/seo';
const countsQuery = queryOptions({ queryKey: ['quiz-theme-counts'], queryFn: () => getQuizCounts(), staleTime: 60000 });
export const Route = createFileRoute('/formation/quiz')({
  validateSearch: z.object({ niveau: z.string().optional(), theme:z.string().optional(), page: z.number().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(countsQuery),
  head: () => seo('Quiz d’électricité · séries de dix', 'Questions par thème et niveau, corrections expliquées et historique personnel connecté. Quiz pédagogique gratuit sans certification.'),
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Resources({ resource }: { resource: string }) {
  const target = quizResource(resource);
  return <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-primary">
    {target.course && <Link to="/formation/cours/$slug" params={{ slug: target.course }}>Revoir le cours associé</Link>}
    {target.tool && <Link to={target.tool}>Revoir le modèle associé</Link>}
    {resource === 'normes' ? <Link to="/normes">Consulter les normes et sources</Link> : <Link to="/bibliotheque" search={{ q: target.q }}>Consulter la bibliothèque</Link>}
  </div>;
}
function QuizDiagram({question:q}:{question:QuizQuestion}) {if(!q.diagram)return null;return <figure className="my-3 rounded-lg border bg-card p-3"><svg viewBox="-20 -10 640 250" role="img" aria-label={q.diagram.caption} className="h-auto w-full" fontFamily="sans-serif" fontSize={12}>{q.diagram.edges.map((e,i)=>{const a=q.diagram?.nodes.find(n=>n.id===e.fromId),b=q.diagram?.nodes.find(n=>n.id===e.toId);if(!a||!b)return null;return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor"/><text x={(a.x+b.x)/2} y={(a.y+b.y)/2-8} textAnchor="middle" fill="currentColor">{e.label}</text></g>;})}{q.diagram.nodes.map(n=><g key={n.id}><rect x={n.x-58} y={n.y-18} width={116} height={36} rx={4} fill="white" stroke="currentColor"/><text x={n.x} y={n.y+4} textAnchor="middle" fill="currentColor" textLength={n.label.length>18?106:undefined} lengthAdjust="spacingAndGlyphs">{n.label}</text></g>)}</svg><figcaption className="mt-2 text-xs text-muted-foreground">{q.diagram.caption} · diagramme fonctionnel, pas un plan d’exécution.</figcaption></figure>;}
function Corrections({ rows }: { rows: QuizCorrection[] }) {
  return <ol className="space-y-4">{rows.map((q,i) => <li key={q.id}><Panel>
    <p className={`mb-2 text-sm font-semibold ${q.correct ? 'text-success' : 'text-destructive'}`}>{q.correct ? 'Bonne réponse' : 'Réponse incorrecte'}</p>
    <h3 className="font-semibold">{i+1}. {q.question}</h3>
    <QuizDiagram question={q}/><p className="mt-2 text-sm">Votre réponse : {quizChoiceLabels(q.choices,q.selected,q.multiple===true)}</p>
    <p className="mt-1 text-sm font-semibold">Bonne réponse : {quizChoiceLabels(q.choices,q.answer_mask??q.answer,q.multiple===true)}</p>
    <p className="mt-3 text-sm text-muted-foreground">{q.why}</p><Resources resource={q.resource} />
  </Panel></li>)}</ol>;
}
function Page() {
  const counts = useSuspenseQuery(countsQuery).data;
  const { user, ready: authReady } = useAuth();
  const { niveau, theme:rawTheme, page: rawPage } = Route.useSearch();
  const page = Math.min(10000,Math.max(1,Math.floor(rawPage ?? 1) || 1));
  const { level, theme } = normalizeQuizFilters({niveau,theme:rawTheme});
  const available = quizSelectionCount(counts,{level,theme});
  const navigate = Route.useNavigate();
  const [visited,setVisited] = useState<{owner:string;rounds:string[][]}>({owner:'',rounds:[]});
  const owner = user?.id ?? 'public';
  const seen = visited.owner === owner ? visited.rounds : [];
  const recordSeen = (ids:string[]) => setVisited(prev=>({owner,rounds:[ids,...(prev.owner===owner?prev.rounds:[])].slice(0,20)}));
  const ready = useHydrated();
  return <div>
    <PageHeader eyebrow="Formation · Quiz gratuits" title="Quiz" description="Tous les quiz sont gratuits, sans limite de durée ni de parties. Chaque partie comporte exactement dix questions mélangées ; réponses et explications apparaissent après validation, sans certification." />
    <FormationNav />
    <Panel className="mb-5"><h2 className="font-semibold">Choisissez votre série</h2><p className="mt-2 text-sm text-muted-foreground">{counts.reduce((n,c)=>n+c.count,0)} questions gratuites sur quatre niveaux. Les questions non encore vues sont prioritaires ; après épuisement, certaines reviennent. Les quatre niveaux couvrent les trois thèmes. Interprétations graphiques et questions à plusieurs réponses complètent les calculs et situations pratiques.</p>
      <nav aria-label="Niveau du quiz" className="mt-4 flex flex-wrap gap-2">{QUIZ_LEVELS.map(l => <Button key={l.id} variant={level===l.id?'default':'outline'} asChild><Link to="/formation/quiz" search={{ niveau:l.id || undefined, theme:theme || undefined }} aria-current={level===l.id?'page':undefined}>{l.label}</Link></Button>)}</nav>
      <nav aria-label="Thème du quiz" className="mt-3 flex flex-wrap gap-2">{[{id:'',label:'Tous les thèmes'},...QUIZ_THEMES].map(t=><Button key={t.id} variant={theme===t.id?'default':'outline'} asChild><Link to="/formation/quiz" search={{niveau:level || undefined,theme:t.id || undefined}} aria-current={theme===t.id?'page':undefined}>{t.label}</Link></Button>)}</nav>
      <p role="status" className="mt-4 text-sm font-semibold">{available} question(s) pour cette sélection</p>
      {available < 10 && <p role="alert" className="mt-2 text-sm text-muted-foreground">Il faut au moins dix questions. Choisissez tous les niveaux ou un autre thème ; aucune question hors sélection ne sera ajoutée.</p>}
      <p className="mt-3 text-xs text-muted-foreground">Changer de thème, de niveau ou recharger abandonne une partie non validée. Sans connexion, la limitation des répétitions dure uniquement pendant cette visite.</p>
    </Panel>
    {!authReady ? <p role="status">Vérification de la session…</p> : <Workspace key={`${user?.id ?? 'public'}-${level}-${theme}`} level={level} theme={theme} available={available} seen={seen} recordSeen={recordSeen} page={page} ready={ready} userId={user?.id} onPage={n=>void navigate({to:'.',search:{niveau:level || undefined,theme:theme || undefined,page:n}})} />}
  </div>;
}
function Workspace({ level, theme, available, seen, recordSeen, page, ready, userId, onPage }: { level:QuizLevel; theme:QuizTheme; available:number; seen:string[][]; recordSeen:(ids:string[])=>void; page:number; ready:boolean; userId:string|undefined; onPage:(page:number)=>void }) {
  const [questions,setQuestions] = useState<QuizQuestion[]>([]);
  const [answers,setAnswers] = useState<Record<string,number>>({});
  const [roundId,setRoundId] = useState('');
  const [result,setResult] = useState<{ score:number; corrections:QuizCorrection[] }|null>(null);
  const [repeated,setRepeated] = useState(0);
  const [detail,setDetail] = useState<QuizCorrection[]|null>(null);
  const queryClient = useQueryClient();
  const historyFn = useServerFn(getQuizHistory);
  const pickFn = useServerFn(pickQuizRound);
  const saveFn = useServerFn(saveQuizRound);
  const correctFn = useServerFn(correctQuizRound);
  const attemptFn = useServerFn(getQuizAttempt);
  const history = useQuery({queryKey:['quiz-history',userId,page],queryFn:()=>historyFn({data:{page}}),enabled:!!userId});
  const recent = useQuery({queryKey:['quiz-recent',userId],queryFn:()=>historyFn({data:{page:1}}),enabled:!!userId});
  const pick = useMutation({mutationFn:(args:{data:{excluded:string[];level:QuizLevel;theme:QuizTheme}})=>pickFn(args),onSuccess:r=>{setQuestions(r.questions);setAnswers({});setResult(null);setRoundId(crypto.randomUUID());setRepeated(r.repeated);recordSeen(r.questions.map(q=>q.id));save.reset();}});
  const save = useMutation({mutationFn:(args:{data:QuizSubmission})=>saveFn(args),onSuccess:async()=>{await queryClient.invalidateQueries({queryKey:['quiz-history']});await queryClient.invalidateQueries({queryKey:['quiz-recent']});}});
  const correct = useMutation({mutationFn:(args:{data:QuizSubmission})=>correctFn(args),onSuccess:r=>{setResult(r);if(userId)save.mutate({data:submission()});}});
  const readDetail = useMutation({mutationFn:(args:{data:{id:string}})=>attemptFn(args),onSuccess:r=>setDetail(r?z.array(quizCorrectionSchema).length(10).parse(r.corrections):null)});
  function submission(): QuizSubmission {return {id:roundId,questionIds:questions.map(q=>q.id),answers:questions.map(q=>answers[q.id] ?? -1)};}
  const complete = questions.length===10 && questions.every(q=>answers[q.id]!==undefined&&(!q.multiple||answers[q.id]!>0));
  const next = () => {correct.reset();pick.mutate({data:{level,theme,excluded:quizExclusions([...seen,...(recent.data?.items.map(r=>r.question_ids) ?? [])])}});};
  return <>
    {pick.isError && <p role="alert" className="mb-4 text-destructive">La série n’a pas pu être chargée. Réessayez.</p>}
    {!questions.length ? <Button disabled={available<10 || !ready || pick.isPending || (!!userId && recent.isPending)} onClick={next}>{pick.isPending?'Chargement…':'Commencer une partie de 10 questions'}</Button> : <>
      <p className="mb-4 text-sm text-muted-foreground">{repeated ? `${repeated} question(s) déjà rencontrée(s) : la banque disponible ne permet plus dix nouvelles questions avec votre sélection.` : 'Cette série privilégie dix questions non encore rencontrées.'}</p>
      {!result ? <form data-testid="quiz-round" data-round-id={roundId} onSubmit={e=>{e.preventDefault();if(complete)correct.mutate({data:submission()});}}><ol className="space-y-4">{questions.map((q,i)=><li key={q.id}><Panel><p className="mb-2 text-xs font-semibold text-cyan-deep">{QUIZ_LEVELS.find(l=>l.id===q.level)?.label} · {q.kind}</p><fieldset disabled={correct.isPending}><legend className="font-semibold">{i+1}. {q.question}</legend><QuizDiagram question={q}/>{q.multiple&&<p className="mt-2 text-sm font-semibold">Plusieurs réponses possibles : cochez toutes les réponses exactes. Le point est attribué uniquement à l’ensemble exact.</p>}<div className="mt-3 space-y-2">{q.choices.map((choice,j)=><label key={choice} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${(q.multiple?((answers[q.id]??0)&(1<<j))!==0:answers[q.id]===j)?'border-primary bg-primary/5':''}`}><input type={q.multiple?"checkbox":"radio"} className="mt-0.5 accent-primary" name={q.id} checked={q.multiple?((answers[q.id]??0)&(1<<j))!==0:answers[q.id]===j} onChange={()=>setAnswers(prev=>({...prev,[q.id]:q.multiple?toggleQuizChoice(prev[q.id],j):j}))} />{choice}</label>)}</div></fieldset></Panel></li>)}</ol>
      <div className="my-5 flex flex-wrap items-center gap-3"><Button type="submit" disabled={!complete||correct.isPending}>{correct.isPending?'Correction…':'Valider mes réponses'}</Button><span className="text-sm text-muted-foreground">{questions.filter(q=>answers[q.id]!==undefined&&(!q.multiple||answers[q.id]!>0)).length} / 10 réponses</span></div>{correct.isError&&<p role="alert" className="text-destructive">La correction a échoué. Vos réponses restent affichées ; réessayez.</p>}</form> : <>
        <p role="status" className="mb-4 rounded-xl bg-navy p-5 text-lg font-semibold text-navy-foreground">Votre score : {result.score} / 10</p>
        {userId ? <div className="mb-5 text-sm">{save.isPending?<p role="status">Enregistrement du résultat…</p>:save.isSuccess?<p role="status" className="text-success">Résultat enregistré dans votre historique personnel.</p>:save.isError?<><p role="alert" className="text-destructive">Le résultat n’a pas été enregistré. Vérifiez la connexion et réessayez avant de continuer.</p><Button variant="outline" className="mt-2" onClick={()=>save.mutate({data:submission()})}>Réessayer l’enregistrement</Button></>:null}</div>:<p className="mb-5 text-sm text-muted-foreground">Résultat non enregistré : connectez-vous avant une prochaine partie pour conserver votre historique.</p>}
        <Corrections rows={result.corrections} />
        <Button className="my-5" disabled={pick.isPending||save.isPending|| (!!userId&&!save.isSuccess)} onClick={next}>{pick.isPending?'Chargement…':'Nouvelle partie de 10 questions'}</Button>
      </>}
    </>}
    <Panel className="mt-6"><h2 className="text-lg font-semibold">Mon historique de quiz</h2>{!userId?<><p className="mt-2 text-sm text-muted-foreground">L’historique personnel des quiz gratuits est conservé après connexion, indépendamment des projets PRO.</p><Button variant="outline" className="mt-3" asChild><Link to="/auth">Se connecter</Link></Button></>:<>
      {history.isPending?<p role="status" className="mt-3">Chargement de l’historique…</p>:history.isError?<><p role="alert" className="mt-3 text-destructive">L’historique n’a pas pu être chargé.</p><Button variant="outline" onClick={()=>void history.refetch()}>Réessayer</Button></>:<>
        <p className="mt-3 text-sm text-muted-foreground">{history.data?.total ?? 0} partie(s) enregistrée(s)</p>
        <ul className="mt-3 space-y-2">{history.data?.items.map(r=><li key={r.id} data-testid={`quiz-attempt-${r.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><span>{r.created_at.slice(0,10)} · Score : {r.score} / 10</span><Button size="sm" variant="outline" disabled={readDetail.isPending} onClick={()=>{setDetail(null);readDetail.mutate({data:{id:r.id}});}}>Voir la correction</Button></li>)}</ul>
        <div className="mt-4 flex flex-wrap gap-3">{page>1&&<Button variant="outline" onClick={()=>onPage(page-1)}>Page précédente</Button>}<span className="self-center text-sm">Page {page}</span>{page*10<(history.data?.total??0)&&<Button variant="outline" onClick={()=>onPage(page+1)}>Page suivante</Button>}</div>
        {recent.isError&&<p role="alert" className="mt-3 text-sm">Les parties récentes sont indisponibles : seules les questions vues pendant cette visite sont évitées.</p>}
      </>}
      {readDetail.isError&&<p role="alert" className="mt-3 text-destructive">Cette correction n’a pas pu être chargée.</p>}
      {detail&&<section className="mt-5" aria-label="Correction enregistrée"><h3 className="mb-3 font-semibold">Correction enregistrée</h3><Button variant="outline" className="mb-4" onClick={()=>setDetail(null)}>Fermer la correction</Button><Corrections rows={detail}/></section>}
    </>}</Panel>
  </>;
}
