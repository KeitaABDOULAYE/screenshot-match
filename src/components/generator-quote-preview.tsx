import { useNavigate } from '@tanstack/react-router';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import type { GeneratorQuoteProposal } from '@/lib/calc/generator-quote';
import { money, quoteTotals } from '@/lib/calc/devis';
import { setPendingQuoteDraft } from '@/lib/pending-calc';

export function GeneratorQuotePreview({ proposal }: { proposal: GeneratorQuoteProposal }) {
  const navigate = useNavigate();
  const v = proposal.values;
  const totals = v ? quoteTotals(v) : null;
  return <Panel className="my-5"><h2 className="text-lg font-semibold">Quantitatif et devis prévisionnels</h2>
    <ul className="my-3 list-disc space-y-2 pl-5 text-sm">{proposal.issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul>
    {v && totals && <><dl className="my-4 grid gap-3 sm:grid-cols-2"><div><dt className="text-sm text-muted-foreground">Matériel des articles renseignés</dt><dd className="font-mono font-semibold">{money(totals.material)}</dd></div><div><dt className="text-sm text-muted-foreground">{totals.complete ? 'Total des articles et forfaits listés' : 'Sous-total des montants renseignés'}</dt><dd className="font-mono text-xl font-semibold text-primary">{money(totals.total)}</dd></div></dl><p className="text-sm">{totals.complete ? 'Chiffrage des articles listés complet ; exhaustivité technique et commerciale à vérifier.' : `Chiffrage incomplet : ${totals.missing.join(' ; ')}.`}</p><p className="text-sm">{v.lines.length} article(s) · sous-total des prix renseignés : {money(totals.material)} · pas un budget complet.</p><p className="my-3 text-sm text-muted-foreground">Les prix des équipements sont repris tels que saisis ; les prix/m des métrés documentés sont repris ; les prix des appareils, compléments et forfaits déclarés sont aussi repris, sans montant par défaut. Le transfert crée un nouveau brouillon indépendant, sans écraser un devis existant.</p><Button variant="outline" onClick={() => { setPendingQuoteDraft(v); void navigate({ to: '/devis-generateur' }); }}>Modifier dans l’éditeur de devis</Button></>}
  </Panel>;
}
