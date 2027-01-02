import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { money, quoteTotals, type QuoteValues } from '@/lib/calc/devis';

export function QuoteEditor({ initial, saving, onSave, onExport }: { initial: QuoteValues; saving: boolean; onSave: (v: QuoteValues) => void; onExport: (v: QuoteValues) => void }) {
  const [v, setV] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const change = (next: QuoteValues) => { setV(next); setDirty(true); };
  let totals: ReturnType<typeof quoteTotals> | null = null;
  let error = '';
  try { totals = quoteTotals(v); } catch (e) { error = e instanceof Error ? e.message : 'Données invalides.'; }
  return <fieldset disabled={saving} className="min-w-0 space-y-5">
    <Panel>
      <h2 className="mb-4 font-semibold">Informations du devis</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Référence du devis<Input maxLength={80} value={v.reference} onChange={e => change({ ...v, reference: e.target.value })} /></label>
        <label className="text-sm font-medium">Date du devis<Input type="date" value={v.date} onChange={e => change({ ...v, date: e.target.value })} /></label>
        <label className="text-sm font-medium">Émetteur du devis<Input maxLength={200} value={v.issuer} onChange={e => change({ ...v, issuer: e.target.value })} /></label>
        <label className="text-sm font-medium">Client du devis<Input maxLength={200} value={v.client} onChange={e => change({ ...v, client: e.target.value })} /></label>
      </div>
    </Panel>
    <Panel>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Matériel et quantités ({v.lines.length})</h2><Button variant="outline" disabled={v.lines.length >= 200} onClick={() => change({ ...v, lines: [...v.lines, { id: crypto.randomUUID(), designation: '', quantity: 1, unit: 'u', unitPrice: null }] })}><Plus /> Ajouter un article</Button></div>
      <p className="mb-4 text-sm text-muted-foreground">Saisissez vos quantités et prix fournisseurs. Aucun prix n’est proposé automatiquement ; un champ vide n’équivaut pas à zéro.</p>
      {v.lines.length === 0 && <p className="rounded-lg bg-muted p-4 text-sm">Devis vide : ajoutez votre premier article.</p>}
      <ul className="space-y-3">{v.lines.map((l, i) => {
        const patch = (p: Partial<typeof l>) => change({ ...v, lines: v.lines.map(item => item.id === l.id ? { ...item, ...p } : item) });
        return <li key={l.id} className="rounded-lg border p-4">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Article {i + 1}</h3><Button variant="ghost" size="icon" aria-label={`Supprimer l’article ${i + 1}`} onClick={() => change({ ...v, lines: v.lines.filter(item => item.id !== l.id) })}><Trash2 /></Button></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
            <label className="text-sm">Désignation article {i + 1}<Input maxLength={300} value={l.designation} onChange={e => patch({ designation: e.target.value })} /></label>
            <label className="text-sm">Quantité article {i + 1}<Input type="number" min={0.001} max={1e6} step="any" value={Number.isFinite(l.quantity) ? l.quantity : ''} onChange={e => patch({ quantity: e.target.value === '' ? NaN : Number(e.target.value) })} /></label>
            <label className="text-sm">Unité article {i + 1}<Input maxLength={12} value={l.unit} onChange={e => patch({ unit: e.target.value })} /></label>
            <label className="text-sm">Prix unitaire article {i + 1} (FCFA)<Input type="number" min={0} max={1e12} step="any" value={l.unitPrice ?? ''} onChange={e => patch({ unitPrice: e.target.value === '' ? null : Number(e.target.value) })} /></label>
          </div>
          <p className="mt-3 text-sm font-semibold">Montant article {i + 1} : {totals?.amounts[i] === null || totals?.amounts[i] === undefined ? 'À renseigner' : money(totals.amounts[i]!)}</p>
        </li>;
      })}</ul>
    </Panel>
    <Panel>
      <h2 className="mb-4 font-semibold">Forfaits et observations</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Main-d’œuvre (FCFA)<Input type="number" min={0} max={1e12} step="any" value={v.labor ?? ''} onChange={e => change({ ...v, labor: e.target.value === '' ? null : Number(e.target.value) })} /></label>
        <label className="text-sm font-medium">Frais complémentaires (FCFA)<Input type="number" min={0} max={1e12} step="any" value={v.fees ?? ''} onChange={e => change({ ...v, fees: e.target.value === '' ? null : Number(e.target.value) })} /></label>
        <label className="text-sm font-medium sm:col-span-2">Conditions et observations<Textarea rows={4} maxLength={3000} value={v.observations} onChange={e => change({ ...v, observations: e.target.value })} /></label>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Aucune taxe ou remise ajoutée automatiquement. Précisez vos conditions fiscales et commerciales. Les montants sont arrondis à un franc par ligne et par forfait avant addition.</p>
    </Panel>
    <Panel>
      {totals ? <><dl className="grid gap-3 sm:grid-cols-2"><div><dt className="text-sm text-muted-foreground">Matériel renseigné</dt><dd className="font-mono text-xl font-semibold">{money(totals.material)}</dd></div><div><dt className="text-sm text-muted-foreground">{totals.complete ? 'Total du devis' : 'Sous-total renseigné (devis incomplet)'}</dt><dd className="font-mono text-2xl font-semibold text-primary">{money(totals.total)}</dd></div></dl>{!totals.complete && <p role="status" className="mt-4 rounded-lg bg-warning-soft p-3 text-sm">À renseigner : {totals.missing.join(' ; ')}. Vous pouvez enregistrer ce brouillon, mais l’export attend un chiffrage complet.</p>}</> : <p role="alert" className="rounded-lg bg-danger-soft p-3 text-destructive">{error}</p>}
      <p className="mt-4 text-sm text-muted-foreground">{dirty ? 'Modifications non enregistrées.' : 'Les modifications sont conservées uniquement après enregistrement.'}</p>
      <div className="mt-4 flex flex-wrap gap-3"><Button disabled={!totals || saving} onClick={() => onSave(v)}>{saving ? 'Enregistrement…' : 'Enregistrer le devis'}</Button><Button variant="outline" disabled={!totals?.complete || saving} onClick={() => onExport(v)}>Exporter le devis en PDF</Button></div>
    </Panel>
  </fieldset>;
}
