import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { EMPTY_GENERATOR_CABLE_PURCHASE, type GeneratorInput } from '@/lib/generator-input';
import { GeneratorCableCompositionEditor } from './generator-cable-composition';

export function GeneratorCablePurchase({ equipment: e, index: i, onChange }: { equipment: GeneratorInput['equipment'][number]; index: number; onChange: (patch: Partial<GeneratorInput['equipment'][number]>) => void }) {
  const p = e.cablePurchase;
  const patch = (values: Partial<NonNullable<typeof p>>) => onChange({ cablePurchase: { ...EMPTY_GENERATOR_CABLE_PURCHASE, ...p, ...values } });
  const number = (label: string, value: number | null, change: (n: number | null) => void, max: number, step = 'any') => <Label className="block space-y-2"><span>{label}</span><Input aria-label={label} type="number" min={0} max={max} step={step} value={value ?? ''} onChange={x => change(x.target.value === '' ? null : Number(x.target.value))} /></Label>;
  return <details className="mt-4 rounded-lg border"><summary className="cursor-pointer p-3 text-sm font-semibold">Métré et achat du câble · groupe {i}</summary><div className="space-y-4 border-t p-3"><p className="text-sm text-muted-foreground">Chiffrage de câbles multiconducteurs identiques, pas de fils unipolaires séparés. Donnez la désignation commerciale complète et sa notice. Le nombre de câbles acheté n’est ni le nombre de récepteurs, ni le nombre de conducteurs, ni un raccordement en parallèle.</p>
    {!p ? <Button type="button" variant="outline" onClick={() => patch({})}>Renseigner le métré d’achat {i}</Button> : <><div className="grid gap-3 sm:grid-cols-2">
      <Label className="block space-y-2"><span>Désignation commerciale du câble {i}</span><Input aria-label={`Désignation commerciale du câble ${i}`} maxLength={160} value={p.designation} onChange={x => patch({ designation: x.target.value })} /></Label>
      <Label className="block space-y-2"><span>Notice du câble à acheter {i}</span><Input aria-label={`Notice du câble à acheter ${i}`} maxLength={160} value={p.reference} onChange={x => patch({ reference: x.target.value })} /></Label>
      {number(`Nombre de câbles identiques à acheter ${i}`, p.count, count => patch({ count }), 100, '1')}
      {number(`Surplus d’achat par câble ${i} (m)`, p.extraLength, extraLength => patch({ extraLength }), 1e6)}
      {number(`Prix du câble ${i} (FCFA/m)`, p.price, price => patch({ price }), 1e9)}
    </div><GeneratorCableCompositionEditor purchase={p} index={i} onChange={patch} /><p className="text-xs text-muted-foreground">Quantité = (parcours électrique + surplus d’achat par câble) × nombre déclaré. Le surplus est du stock non posé : une longueur réellement installée doit être ajoutée à « Longueur du câble » pour recalculer la chute de tension. Un surplus nul doit être saisi comme 0 ; vide signifie à compléter. Aucun nombre de conducteurs ni composition ne sont validés automatiquement.</p><Button type="button" variant="ghost" onClick={() => onChange({ cablePurchase: undefined })}>Revenir au métré simple {i}</Button></>}
  </div></details>;
}
