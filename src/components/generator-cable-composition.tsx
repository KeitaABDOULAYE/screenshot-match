import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { EMPTY_GENERATOR_CABLE_COMPOSITION, type GeneratorInput } from '@/lib/generator-input';

type Purchase = NonNullable<GeneratorInput['equipment'][number]['cablePurchase']>;
export function GeneratorCableCompositionEditor({ purchase, index: i, onChange }: { purchase: Purchase; index: number; onChange: (patch: Partial<Purchase>) => void }) {
  const c = purchase.composition;
  const patch = (values: Partial<NonNullable<typeof c>>) => onChange({ composition: { ...EMPTY_GENERATOR_CABLE_COMPOSITION, ...c, ...values } });
  const number = (label: string, key: 'phases' | 'total' | 'phaseSection' | 'neutralSection' | 'peSection', max: number, step: string) => <Label className="block space-y-2"><span>{label}</span><Input aria-label={label} type="number" min={key.endsWith('Section') ? 0.01 : 1} max={max} step={step} value={c?.[key] ?? ''} onChange={e => patch({ [key]: e.target.value === '' ? null : Number(e.target.value) })} /></Label>;
  return <div className="space-y-3 rounded-lg border p-3"><h3 className="font-semibold text-sm">Composition documentée du câble {i}</h3><p className="text-xs text-muted-foreground">Un câble multiconducteur, pas des fils séparés. Saisissez les caractéristiques de sa notice ; N et PE sont distincts. Ces données ne modifient ni le calcul électrique ni les connexions du schéma. Le neutre n’est pas dimensionné automatiquement.</p>
    {!c ? <Button type="button" variant="outline" onClick={() => patch({})}>Décrire les conducteurs du câble {i}</Button> : <><div className="grid gap-3 sm:grid-cols-2">
      {number(`Nombre de phases dans le câble ${i}`, 'phases', 3, '1')}
      {number(`Nombre total de conducteurs du câble ${i}`, 'total', 5, '1')}
      {number(`Section de phase déclarée ${i} (mm²)`, 'phaseSection', 120, 'any')}
      {(['neutral', 'pe'] as const).map(key => <Label key={key} className="block space-y-2"><span>{key === 'neutral' ? 'Neutre N' : 'Protection PE'} dans le câble {i}</span><select className="field-select" aria-label={`${key === 'neutral' ? 'Neutre N' : 'Protection PE'} dans le câble ${i}`} value={c[key] === null ? '' : String(c[key])} onChange={e => patch({ [key]: e.target.value === '' ? null : e.target.value === 'true' })}><option value="">À renseigner</option><option value="true">Présent</option><option value="false">Absent</option></select></Label>)}
      {number(`Section N déclarée ${i} (mm²)`, 'neutralSection', 120, 'any')}
      {number(`Section PE déclarée ${i} (mm²)`, 'peSection', 120, 'any')}
    </div><p className="text-xs text-muted-foreground">Nombre total = phases + N présent + PE présent. Laissez la section vide pour un conducteur absent. PE absent du câble ne signifie pas dispense de protection : conducteur séparé et classe du matériel à étudier. Sections différentes du calcul signalées, sans choix automatique de produit.</p><Button type="button" variant="ghost" onClick={() => onChange({ composition: undefined })}>Retirer la composition déclarée {i}</Button></>}
  </div>;
}