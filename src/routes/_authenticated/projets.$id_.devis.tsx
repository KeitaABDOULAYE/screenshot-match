import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader, Panel } from '@/components/app-shell';
import { QuoteEditor } from '@/components/quote-editor';
import { RouteError, RouteNotFound } from '@/components/route-states';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/hooks/use-auth';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { EMPTY_QUOTE, quoteDef, type QuoteValues } from '@/lib/calc/devis';
import { projectQuery } from '@/lib/projects';
import { exportQuotePdf } from '@/lib/quote-pdf';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/_authenticated/projets/$id_/devis')({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const project = await context.queryClient.ensureQueryData(projectQuery(params.id));
    if (!project) throw notFound();
  },
  head: () => ({ ...seo('Devis du projet', 'Préparez le quantitatif, les prix, la main-d’œuvre et les frais du projet.'), meta: [...seo('Devis du projet', 'Chiffrage modifiable du projet.').meta, { name: 'robots', content: 'noindex' }] }),
  component: Page, errorComponent: RouteError, notFoundComponent: RouteNotFound,
});
function Page() {
  const { id } = Route.useParams();
  const { data: project } = useSuspenseQuery(projectQuery(id));
  const { isPro, loading } = useSubscription();
  const queryClient = useQueryClient();
  const saved = project?.calculations.filter(c => c.kind === 'devis').at(-1);
  const [recordId, setRecordId] = useState(saved?.id ?? '');
  const [version, setVersion] = useState(0);
  const [lastSaved, setLastSaved] = useState<QuoteValues | null>(null);
  const save = useMutation({
    mutationFn: async (v: QuoteValues) => {
      if (!isPro || !project) throw new Error('Accès PRO requis.');
      const report = { title: 'Devis électrique', inputs: [{ label: 'Projet', value: project.name }, { label: 'Référence', value: v.reference }, { label: 'Client', value: v.client }, { label: 'Émetteur', value: v.issuer }, { label: 'Date', value: v.date }], ...quoteDef.compute(v) };
      const payload = { title: 'Devis électrique', inputs: v as unknown as NonNullable<Json>, report: report as unknown as NonNullable<Json> };
      const request = recordId ? supabase.from('calculations').update(payload).eq('id', recordId).eq('project_id', id) : supabase.from('calculations').insert({ ...payload, kind: 'devis', project_id: id });
      const { data, error } = await request.select('id').single();
      if (error) throw error;
      return { id: data.id, values: v };
    },
    onSuccess: async result => { setRecordId(result.id); setLastSaved(result.values); setVersion(n => n + 1); await queryClient.invalidateQueries({ queryKey: ['projects'] }); toast.success('Devis enregistré dans le projet.'); },
    onError: () => toast.error('Le devis n’a pas pu être enregistré. Vos saisies restent affichées ; vérifiez votre connexion et votre accès PRO.'),
  });
  if (!project) return <RouteNotFound />;
  return <div className="space-y-5">
    <Link to="/projets/$id" params={{ id }} className="text-sm font-medium text-primary hover:underline">← Retour au projet</Link>
    <PageHeader eyebrow="Projet · étape 8" title="Devis électrique" description={`${project.name} · Saisissez votre quantitatif et vos prix, enregistrez le devis puis reprenez-le depuis ce projet.`} />
    {loading ? <Panel>Vérification de votre accès…</Panel> : isPro ? <QuoteEditor key={`${id}-${version}`} initial={lastSaved ?? (saved?.inputs as unknown as QuoteValues | undefined) ?? EMPTY_QUOTE} saving={save.isPending} onSave={v => save.mutate(v)} onExport={v => void exportQuotePdf(v, project.name).catch(e => toast.error(e instanceof Error ? e.message : 'L’export PDF a échoué.'))} /> : <Panel><p className="mb-4 text-sm">La création, la modification et l’export des devis sont réservés à XYNERGIX CI PRO. Les devis déjà enregistrés restent consultables dans le projet.</p><Button asChild><Link to="/abonnement">Voir l’abonnement PRO</Link></Button></Panel>}
  </div>;
}
