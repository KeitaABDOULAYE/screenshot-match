import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { getPlanDocumentCircuits, listPlanDocuments } from '@/lib/architecture.functions';
import { nextId, planSchema, type Plan } from '@/lib/architecture/plan';

export function ArchitecturalReferences({ plan, projectId, onChange }: { plan: Plan; projectId: string; onChange: (p: Plan) => void }) {
  const { user } = useAuth();
  const listFn = useServerFn(listPlanDocuments), readFn = useServerFn(getPlanDocumentCircuits);
  const [cursor, setCursor] = useState<string | undefined>();
  const [error, setError] = useState('');
  const documents = useQuery({ queryKey: ['plan-documents', user?.id, projectId, cursor], enabled: !!user && !!projectId, queryFn: () => listFn({ data: { projectId, ...(cursor ? { after: cursor } : {}) } }), retry: false });
  const read = useMutation({ mutationFn: readFn, onError: e => setError(e.message) });
  const attach = (sourceId: string, name: string, category: Plan['circuits'][number]['category']) => {
    const row = read.data; if (!row || row.id !== read.variables?.data.id) return;
    if (plan.circuits.some(c => c.source?.documentId === row.id && c.source.circuitId === sourceId)) { setError('Ce départ possède déjà une référence dans ce plan.'); return; }
    onChange(planSchema.parse({ ...plan, circuits: [...plan.circuits, { id: nextId(plan, 'C'), name: name || sourceId, category, source: { documentId: row.id, circuitId: sourceId, updatedAt: row.updatedAt } }] }));
    setError('');
  };
  return <Panel><h2 className="mb-3 font-semibold">Références aux schémas existants</h2><p className="mb-3 text-sm text-muted-foreground">Ces échanges sont en lecture seule. Vous pouvez référencer un départ dans le nouveau plan ; aucun schéma, calcul, protection, coffret ou résultat existant n’est modifié. Les paramètres électriques restent dans leur document d’origine.</p>
    {!user || !projectId ? <p className="text-sm">Connectez-vous et choisissez le projet dans « Plans de mes projets » pour consulter ses schémas.</p> : <>
      <Button variant="outline" asChild><Link to="/projets/$id" params={{ id: projectId }}>Consulter les documents du projet</Link></Button>
      {documents.isError && <p role="alert" className="mt-3 text-sm">Les références n’ont pas pu être chargées.<Button variant="ghost" onClick={() => void documents.refetch()}>Réessayer les références</Button></p>}
      {documents.data?.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Aucun schéma de distribution sur cette page.</p>}
      <ul className="mt-3 space-y-2">{documents.data?.map(doc => <li key={doc.id}><Button className="h-auto max-w-full whitespace-normal" variant="outline" disabled={read.isPending} onClick={() => { setError(''); read.mutate({ data: { projectId, id: doc.id } }); }}>Lire les départs de {doc.title}</Button></li>)}</ul>
      <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" disabled={!cursor} onClick={() => setCursor(undefined)}>Premiers schémas</Button><Button variant="outline" disabled={!documents.data?.length || documents.isFetching} onClick={() => setCursor(documents.data?.at(-1)?.id)}>Schémas suivants</Button></div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {read.data && read.variables?.data.projectId === projectId && <div className="mt-4"><h3 className="mb-3 font-medium">Départs de {read.data.title}</h3><div className="flex flex-wrap gap-2">{read.data.circuits.map(c => <Button className="h-auto max-w-full whitespace-normal" key={c.id} variant="outline" onClick={() => attach(c.id, c.name, c.type)}>Référencer le départ {c.id} · {c.name}</Button>)}</div></div>}
      {plan.circuits.filter(c => c.source).map(c => { const doc = documents.data?.find(d => d.id === c.source?.documentId); return <p className="mt-3 text-sm" key={c.id}>{c.id} : {doc ? doc.updated_at === c.source?.updatedAt ? 'référence inchangée sur cette page' : 'document source modifié : vérifier le circuit du plan' : 'source à contrôler dans les documents du projet'}.</p>; })}
    </>}
  </Panel>;
}