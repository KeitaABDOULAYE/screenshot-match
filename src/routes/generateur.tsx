import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app-shell";
import { SaveDialog } from "@/components/calc/calc-page";
import { ReportView } from "@/components/calc/report-view";
import { GeneratorQuotePreview } from '@/components/generator-quote-preview';
import type { GeneratorQuoteProposal } from '@/lib/calc/generator-quote';
import { GeneratorEditor } from "@/components/generator-editor";
import { GeneratorSchemaPreview } from '@/components/generator-schema-preview';
import type { GeneratorSchemaProposal } from '@/lib/calc/generator-schema';
import { GeneratorCoffretPreview } from '@/components/generator-coffret-preview';
import type { GeneratorCoffretProposal } from '@/lib/calc/generator-coffret';
import { Button } from "@/components/ui/button";
import { useAuth, useSubscription } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { Report } from "@/lib/calc/types";
import { EMPTY_GENERATOR, generatorInputSchema, type GeneratorInput } from "@/lib/generator-input";
import { generateProposal } from "@/lib/generator.functions";
import { takePendingCalc, type PendingCalc } from "@/lib/pending-calc";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/generateur")({
  head: () => seo("Générateur d’installation", "XYNERGIX CI PRO : besoins par pièce, bilan, câbles, schéma et coffret modifiables avec données documentées et limites explicites."),
  component: Page,
});
function Page() {
  const { user } = useAuth();
  const { isPro, loading } = useSubscription();
  return <div>
    <PageHeader eyebrow="Conception · XYNERGIX CI PRO" title="Générateur d’installation" description="Décrire les pièces et équipements, préparer les départs de travail, calculer le bilan et pré-dimensionner les câbles avec vos données de pose." />
    <p className="mb-4 text-sm text-muted-foreground">Référentiel d’étude choisi : série NF C 15-100 révisée 2024. Les propositions restent à vérifier ; les guides fabricants ne remplacent pas la norme et les tables existantes ne sont pas certifiées pour cette édition.</p>
    <Panel className="mb-5"><h2 className="font-semibold">Une proposition à vérifier, sans choix arbitraire</h2><p className="mt-2 text-sm text-muted-foreground">Aucun nombre minimum de prises, puissance recommandée ou prix inventé. Les données manquantes sont signalées : bilan complet uniquement avec toutes les puissances ; section et calibre indicatifs uniquement avec les données de pose du départ. Les câbles réutilisent le calcul existant, à pleine charge, dans le domaine TT/TN-S. Le schéma nécessite vos différentiels, notices et affectations ; le coffret nécessite sa capacité, la réserve choisie et les largeurs documentées. Le quantitatif reprend les données disponibles dans un nouveau devis ; prix, métrés, accessoires et forfaits restent à compléter.</p></Panel>
    {loading ? <p role="status">Vérification de l’accès…</p> : isPro && user ? <Workspace key={user.id} /> : <Panel><h2 className="font-semibold">Réservé à XYNERGIX CI PRO</h2><p className="mt-2 text-sm text-muted-foreground">Le générateur et l’enregistrement dans les projets nécessitent un accès PRO actif ou la période d’essai. Les calculs existants restent gratuits. La génération vérifie aussi vos droits côté Lovable Cloud.</p><div className="mt-4 flex flex-wrap gap-3"><Button asChild><Link to={user ? '/abonnement' : '/auth'}>{user ? 'Découvrir l’abonnement PRO' : 'Se connecter'}</Link></Button><Button variant="outline" asChild><Link to="/dimensionnement">Ouvrir les calculs gratuits</Link></Button></div></Panel>}
  </div>;
}
function Workspace() {
  const [values, setValues] = useState<GeneratorInput>(EMPTY_GENERATOR);
  const [report, setReport] = useState<Report | null>(null);
  const [schema, setSchema] = useState<GeneratorSchemaProposal | null>(null);
  const [coffret, setCoffret] = useState<GeneratorCoffretProposal | null>(null);
  const [quote, setQuote] = useState<GeneratorQuoteProposal | null>(null);
  const [message, setMessage] = useState('');
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<PendingCalc | null>(null);
  const queryClient = useQueryClient();
  const callGenerate = useServerFn(generateProposal);
  useEffect(() => {
    const p = takePendingCalc('generateur');
    if (!p) return;
    const parsed = generatorInputSchema.safeParse(p.inputs);
    if (parsed.success) { setValues(parsed.data); setEditing(p); }
    else setMessage('Les données enregistrées sont incompatibles : vérifiez le projet.');
  }, []);
  const generate = useMutation({ mutationFn: callGenerate,
    onSuccess: result => { if (!result.allowed) { setReport(null); setSchema(null); setCoffret(null); setQuote(null); setMessage('Accès PRO inactif : génération refusée par Lovable Cloud.'); return; } setReport(result.report); setSchema(result.schema); setCoffret(result.coffret); setQuote(result.quote); setMessage(''); },
    onError: () => { setReport(null); setSchema(null); setCoffret(null); setQuote(null); setMessage('La génération a échoué. Vérifiez votre connexion, votre session et votre accès PRO.'); },
  });
  const update = (v: GeneratorInput) => { setValues(v); setReport(null); setSchema(null); setCoffret(null); setQuote(null); setMessage('Données modifiées : générez à nouveau avant d’enregistrer.'); };
  const saveUpdate = useMutation({ mutationFn: async () => {
    if (!report || !editing) throw new Error('Proposition absente.');
    const { error } = await supabase.from('calculations').update({ inputs: values as unknown as NonNullable<Json>, report: { ...report, title: editing.title } as unknown as NonNullable<Json> }).eq('id', editing.id).select('id').single();
    if (error) throw error;
  }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['projects'] }); toast.success('Proposition mise à jour dans le projet.'); }, onError: () => toast.error('La mise à jour a échoué. Vérifiez votre accès PRO.') });
  return <div>
    {editing && <Panel className="mb-5"><p>Modification de <strong>{editing.title}</strong> · {editing.projectName}</p><Button variant="outline" className="mt-3" asChild><Link to="/projets/$id" params={{ id: editing.projectId }}>Retour au projet</Link></Button></Panel>}
    <form onSubmit={e => { e.preventDefault(); const parsed = generatorInputSchema.safeParse(values); if (!parsed.success) { setMessage('Ajoutez au moins une pièce et vérifiez noms, quantités et valeurs positives.'); return; } setReport(null); setSchema(null); setCoffret(null); setQuote(null); generate.mutate({ data: parsed.data }); }}>
      <GeneratorEditor value={values} onChange={update} disabled={generate.isPending || saveUpdate.isPending} />
      <div className="my-5 flex flex-wrap gap-3"><Button type="submit" disabled={generate.isPending}>{generate.isPending ? 'Génération en cours…' : 'Générer la proposition'}</Button><Button type="button" variant="outline" disabled={generate.isPending || saveUpdate.isPending} onClick={() => update(EMPTY_GENERATOR)}>Réinitialiser</Button></div>
    </form>
    {message && <p role="alert" className="mb-5 rounded-lg border bg-card p-4 text-sm">{message}</p>}
    {report && <section aria-label="Proposition générée"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Proposition générée</h2><div className="flex flex-wrap gap-2"><Button disabled={saveUpdate.isPending} onClick={() => setDialog(true)}>Enregistrer dans un projet</Button>{editing && <Button variant="outline" disabled={saveUpdate.isPending} onClick={() => saveUpdate.mutate()}>Mettre à jour la proposition</Button>}</div></div>{schema && <GeneratorSchemaPreview proposal={schema} />}{coffret && <GeneratorCoffretPreview proposal={coffret} />}{quote && <GeneratorQuotePreview proposal={quote} />}<ReportView report={report} showInputs /><Panel className="mt-5"><h2 className="font-semibold">Poursuivre l’étude dans les outils existants</h2><p className="mt-2 text-sm text-muted-foreground">Ces liens ouvrent les outils sans transfert. Utilisez les boutons « Modifier dans l’éditeur » des propositions de schéma et de coffret pour reprendre leurs données.</p><nav aria-label="Poursuivre l’étude" className="mt-3 flex flex-wrap gap-3"><Button variant="outline" asChild><Link to="/dimensionnement">Dimensionner les circuits</Link></Button><Button variant="outline" asChild><Link to="/schemas">Schémas de distribution</Link></Button><Button variant="outline" asChild><Link to="/coffrets">Vue de face des coffrets</Link></Button><Button variant="outline" asChild><Link to="/normes">Normes et références</Link></Button></nav></Panel></section>}
    {report && dialog && <SaveDialog kind="generateur" inputs={values} report={report} onClose={() => setDialog(false)} />}
  </div>;
}
