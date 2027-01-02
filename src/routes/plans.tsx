import { useEffect, useState } from 'react';
import { createFileRoute, Link, useBlocker } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PageHeader, Panel } from '@/components/app-shell';
import { ArchitecturalEditor } from '@/components/architectural-editor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth, useSubscription } from '@/hooks/use-auth';
import { deletePlan, getPlan, listPlans, planProjects, savePlan } from '@/lib/architecture.functions';
import { EMPTY_PLAN, recordPlan, redoPlan, undoPlan, type Plan, type PlanHistory } from '@/lib/architecture/plan';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/plans')({
  head: () => seo('Plans architecturaux 2D', 'Dessinez vos murs, pièces, portes et fenêtres en unités réelles. Édition gratuite et sauvegarde des plans dans vos projets avec PRO.'),
  component: Page,
});

function Page() {
  const [history, setHistory] = useState<PlanHistory>({ past: [], present: EMPTY_PLAN, future: [] });
  const [saved, setSaved] = useState(JSON.stringify(EMPTY_PLAN));
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [loaded, setLoaded] = useState<{ id: string; revision: number; projectId: string } | null>(null);
  const [generation, setGeneration] = useState(0);
  const [ready, setReady] = useState(false);
  const dirty = JSON.stringify(history.present) !== saved || name !== savedName;
  useEffect(() => setReady(true), []);
  const blocker = useBlocker({ shouldBlockFn: () => dirty, enableBeforeUnload: dirty, withResolver: true });
  const replace = (document: Plan, planName: string, record: typeof loaded) => {
    setHistory({ past: [], present: document, future: [] }); setSaved(JSON.stringify(document)); setName(planName); setSavedName(planName); setLoaded(record); setGeneration(n => n + 1);
  };
  return <div className="space-y-5">
    <PageHeader eyebrow="Deuxième évolution · premier lot" title="Plans architecturaux 2D" description="Un nouveau plan lié à vos projets, sans remplacer les schémas et implantations existants.">
      <Button variant="outline" asChild><Link to="/schemas">Schémas existants</Link></Button>
      <Button variant="outline" disabled={!ready} onClick={() => { if (!dirty || window.confirm('Abandonner les modifications non sauvegardées et créer un plan vide ?')) replace(EMPTY_PLAN, '', null); }}>Nouveau plan</Button>
    </PageHeader>
    {blocker.status === 'blocked' && <Panel><p className="mb-3">Ce plan contient des modifications non sauvegardées. Quitter cette page les effacera.</p><div className="flex flex-wrap gap-2"><Button onClick={() => blocker.reset?.()}>Rester sur le plan</Button><Button variant="outline" onClick={() => blocker.proceed?.()}>Quitter sans enregistrer</Button></div></Panel>}
    <Panel><p className="text-sm">Dessin 2D gratuit. Enregistrement PRO dans Lovable Cloud ; vos plans déjà enregistrés restent consultables avec votre compte. Sans enregistrement, recharger la page efface le dessin.</p><p className="mt-2 text-xs text-muted-foreground">Premier lot architectural : équipements, liaisons, vue 3D et agenda seront ajoutés dans les lots suivants. Aucun bouton ne simule ces fonctions.</p></Panel>
    <p role="status" className="text-sm">{dirty ? 'Modifications non sauvegardées' : loaded ? 'Plan chargé — aucune modification' : 'Plan vide — prêt à dessiner'}</p>
    <ArchitecturalEditor key={generation} plan={history.present} onChange={next => setHistory(h => recordPlan(h, next))} undo={() => setHistory(undoPlan)} redo={() => setHistory(redoPlan)} canUndo={history.past.length > 0} canRedo={history.future.length > 0} />
    <PlanStorage plan={history.present} name={name} setName={setName} loaded={loaded} dirty={dirty} onLoad={(row) => replace(row.document, row.name, { id: row.id, revision: row.revision, projectId: row.project_id })} onSaved={(row, document, planName, projectId) => { setLoaded({ ...row, projectId }); setSaved(JSON.stringify(document)); setSavedName(planName); }} onDelete={id => { if (loaded?.id === id) replace(EMPTY_PLAN, '', null); }} />
  </div>;
}

function PlanStorage({ plan, name, setName, loaded, dirty, onLoad, onSaved, onDelete }: {
  plan: Plan; name: string; setName: (s: string) => void; loaded: { id: string; revision: number; projectId: string } | null; dirty: boolean;
  onLoad: (row: Awaited<ReturnType<typeof getPlan>>) => void;
  onSaved: (row: { id: string; revision: number }, document: Plan, name: string, projectId: string) => void;
  onDelete: (id: string) => void;
}) {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const queryClient = useQueryClient();
  const projectsFn = useServerFn(planProjects), listFn = useServerFn(listPlans), loadFn = useServerFn(getPlan), saveFn = useServerFn(savePlan), deleteFn = useServerFn(deletePlan);
  const [projectId, setProjectId] = useState('');
  const [projectsCursor, setProjectsCursor] = useState<string | undefined>();
  const [plansCursor, setPlansCursor] = useState<string | undefined>();
  const [projectsPast, setProjectsPast] = useState<(string | undefined)[]>([]);
  const [plansPast, setPlansPast] = useState<(string | undefined)[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; revision: number } | null>(null);
  const activeProject = loaded?.projectId ?? projectId;
  const projects = useQuery({ queryKey: ['architectural-projects', user?.id, projectsCursor], enabled: !!user, queryFn: () => projectsFn({ data: projectsCursor ? { after: projectsCursor } : {} }), retry: false });
  const plans = useQuery({ queryKey: ['architectural-plans', user?.id, activeProject, plansCursor], enabled: !!user && !!activeProject, queryFn: () => listFn({ data: { projectId: activeProject, ...(plansCursor ? { after: plansCursor } : {}) } }), retry: false });
  const load = useMutation({ mutationFn: loadFn, onSuccess: row => { onLoad(row); setProjectId(row.project_id); }, onError: e => toast.error(e.message) });
  const save = useMutation({ mutationFn: saveFn, onSuccess: async (row, variables) => { onSaved(row, variables.data.document, variables.data.name, variables.data.projectId); await queryClient.invalidateQueries({ queryKey: ['architectural-plans'] }); toast.success('Plan enregistré et version confirmée.'); }, onError: e => toast.error(e.message) });
  const remove = useMutation({ mutationFn: deleteFn, onSuccess: async row => { onDelete(row.id); setConfirmDelete(null); await queryClient.invalidateQueries({ queryKey: ['architectural-plans'] }); toast.success('Plan supprimé.'); }, onError: e => toast.error(e.message) });
  const busy = save.isPending || load.isPending || remove.isPending;
  const selectedProject = projects.data?.find(p => p.id === activeProject);
  return <Panel>
    <h2 className="mb-3 font-semibold">Plans de mes projets</h2>
    {!user ? <Button variant="outline" asChild><Link to="/auth">Se connecter pour accéder aux plans enregistrés</Link></Button> : <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Projet du plan<select className="field-select" disabled={!!loaded || busy} value={activeProject} onChange={e => { setProjectId(e.target.value); setPlansCursor(undefined); setPlansPast([]); }}><option value="">Choisir un projet existant</option>{activeProject && !selectedProject && <option value={activeProject}>Projet sélectionné</option>}{projects.data?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="text-sm">Nom du plan<Input value={name} maxLength={120} onChange={e => setName(e.target.value)} disabled={busy} /></label>
      </div>
      {projects.isPending && <p className="mt-3 text-sm">Chargement des projets…</p>}
      {projects.isError && <p role="alert" className="mt-3 text-sm">Les projets n’ont pas pu être chargés.<Button size="sm" variant="ghost" onClick={() => void projects.refetch()}>Réessayer les projets</Button></p>}
      <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!projectsPast.length || projects.isFetching} onClick={() => { setProjectsCursor(projectsPast.at(-1)); setProjectsPast(h => h.slice(0, -1)); }}>Projets précédents</Button><Button size="sm" variant="outline" disabled={!projects.data?.length || projects.isFetching} onClick={() => { setProjectsPast(h => [...h, projectsCursor]); setProjectsCursor(projects.data?.at(-1)?.id); }}>Projets suivants</Button><Button size="sm" variant="outline" asChild><Link to="/projets">Gestion des projets existants</Link></Button></div>
      <div className="mt-4 flex flex-wrap gap-3">{isPro ? <Button disabled={busy || !activeProject || !name.trim() || !dirty} onClick={() => save.mutate({ data: { projectId: activeProject, name, document: plan, ...(loaded ? { id: loaded.id, revision: loaded.revision } : {}) } })}>{save.isPending ? 'Enregistrement…' : loaded ? 'Mettre à jour le plan' : 'Enregistrer le plan'}</Button> : <Button variant="outline" asChild><Link to="/abonnement">Sauvegarde des plans : PRO</Link></Button>}{loaded && <p className="self-center text-sm">Version enregistrée : {loaded.revision}</p>}</div>
      <p className="mt-3 text-xs text-muted-foreground">Un nouveau plan s’ajoute à un projet existant ; aucune création automatique de projet. Modifier un plan n’écrase pas les anciens rapports. Les conflits de version sont refusés.</p>
      {activeProject && <>
        <h3 className="mt-5 mb-3 font-semibold">Plans enregistrés du projet</h3>
        {plans.isPending && <p className="text-sm">Chargement des plans…</p>}
        {plans.isError && <p role="alert" className="text-sm">Les plans n’ont pas pu être chargés.<Button size="sm" variant="ghost" onClick={() => void plans.refetch()}>Réessayer les plans</Button></p>}
        {plans.data?.length === 0 && <p className="text-sm text-muted-foreground">Aucun plan sur cette page.</p>}
        <ul className="space-y-3">{plans.data?.map(row => <li key={row.id} className="rounded-lg border p-3"><p className="wrap-break-word font-medium">{row.name} · version {row.revision}</p><div className="mt-2 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => { if (!dirty || window.confirm('Abandonner les modifications non sauvegardées et ouvrir ce plan ?')) load.mutate({ data: { id: row.id } }); }}>Ouvrir {row.name}</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirmDelete({ id: row.id, revision: row.revision })}>Supprimer le plan {row.name}</Button></div></li>)}</ul>
        {confirmDelete && <div role="alert" className="mt-3 rounded-lg border p-3"><p className="mb-3 text-sm">Supprimer définitivement ce plan enregistré ? Les autres documents du projet seront conservés.</p><div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => remove.mutate({ data: confirmDelete })}>Confirmer la suppression du plan</Button><Button variant="outline" disabled={busy} onClick={() => setConfirmDelete(null)}>Conserver le plan</Button></div></div>}
        <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!plansPast.length || plans.isFetching} onClick={() => { setPlansCursor(plansPast.at(-1)); setPlansPast(h => h.slice(0, -1)); }}>Plans précédents</Button><Button size="sm" variant="outline" disabled={!plans.data?.length || plans.isFetching} onClick={() => { setPlansPast(h => [...h, plansCursor]); setPlansCursor(plans.data?.at(-1)?.id); }}>Plans suivants</Button></div>
      </>}
    </>}
  </Panel>;
}