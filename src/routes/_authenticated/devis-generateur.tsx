import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader, Panel } from '@/components/app-shell';
import { SaveDialog } from '@/components/calc/calc-page';
import { QuoteEditor } from '@/components/quote-editor';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/hooks/use-auth';
import { quoteReport, type QuoteValues } from '@/lib/calc/devis';
import { takePendingQuoteDraft } from '@/lib/pending-calc';
import { exportQuotePdf } from '@/lib/quote-pdf';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/_authenticated/devis-generateur')({
  head: () => ({ ...seo('Devis issu du générateur', 'Reprenez le quantitatif prévisionnel, complétez vos prix et enregistrez un nouveau devis dans un projet.'), meta: [...seo('Devis issu du générateur', 'Quantitatif et chiffrage modifiables.').meta, { name: 'robots', content: 'noindex' }] }),
  component: Page,
});
function Page() {
  const { isPro, loading } = useSubscription();
  const [draft, setDraft] = useState<QuoteValues | null>(null);
  const [saving, setSaving] = useState<QuoteValues | null>(null);
  useEffect(() => {
    if (!isPro || loading) return;
    const pending = takePendingQuoteDraft();
    if (pending) setDraft(pending);
  }, [isPro, loading]);
  return <div className="space-y-5"><Link to="/generateur" className="text-sm font-medium text-primary hover:underline">← Retour au générateur</Link><PageHeader eyebrow="Générateur · XYNERGIX CI PRO" title="Devis issu du générateur" description="Nouveau brouillon indépendant : vérifiez les métrés, complétez le matériel et renseignez vos prix fournisseurs." />
    {loading ? <Panel>Vérification de votre accès…</Panel> : !isPro ? <Panel><p>La modification et l’enregistrement du devis nécessitent un accès PRO actif.</p><Button asChild className="mt-3"><Link to="/abonnement">Voir l’abonnement PRO</Link></Button></Panel> : !draft ? <Panel><p>Aucun brouillon transmis. Préparez la proposition puis utilisez « Modifier dans l’éditeur de devis ». Un brouillon non enregistré est perdu au rechargement.</p></Panel> : <><Panel><p className="text-sm">Les appareils ne sont pas choisis définitivement. Les mètres repris correspondent à un parcours simple ou au métré d’achat documenté, pas à une somme automatique de conducteurs. Vérifiez la composition et les accessoires avant de chiffrer. L’enregistrement ajoute un nouveau devis ; aucun devis existant n’est remplacé.</p></Panel><QuoteEditor initial={draft} saving={false} onSave={setSaving} onExport={v => void exportQuotePdf(v, 'Proposition du générateur · projet à préciser').catch(e => toast.error(e instanceof Error ? e.message : 'L’export PDF a échoué.'))} /></>}
    {isPro && saving && <SaveDialog kind="devis" inputs={saving} report={{ title: 'Devis électrique', inputs: [{ label: 'Origine', value: 'Générateur · quantitatif prévisionnel' }], ...quoteReport(saving) }} onClose={() => setSaving(null)} />}
  </div>;
}
