import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/app-shell";
import type { GeneratorInput } from "@/lib/generator-input";
import { EMPTY_GENERATOR_CABLE } from '@/lib/generator-input';
import { MATERIAL_LABELS, INSULATION_LABELS, METHOD_LABELS } from '@/lib/calc/tables';
import { GeneratorCablePurchase } from '@/components/generator-cable-purchase';
import { GeneratorDistribution } from '@/components/generator-distribution';
import { GeneratorBudgetEditor } from '@/components/generator-budget-editor';
import { GeneratorCoffretEditor } from '@/components/generator-coffret-editor';

export function GeneratorEditor({ value: v, onChange, disabled }: { value: GeneratorInput; onChange: (v: GeneratorInput) => void; disabled: boolean }) {
  const number = (label: string, value: number | null, change: (n: number | null) => void, step: string = 'any') => <Label className="block space-y-2"><span>{label}</span><Input aria-label={label} type="number" step={step} value={value ?? ''} onChange={e => change(e.target.value === '' ? null : Number(e.target.value))} /></Label>;
  const text = (label: string, value: string, change: (s: string) => void) => <Label className="block space-y-2"><span>{label}</span><Input aria-label={label} maxLength={120} value={value} onChange={e => change(e.target.value)} /></Label>;
  const select = (label: string, value: string, options: readonly string[], change: (s: string) => void) => <Label className="block space-y-2"><span>{label}</span><select aria-label={label} className="field-select" value={value} onChange={e => change(e.target.value)}>{options.map(s => <option key={s}>{s}</option>)}</select></Label>;
  return <fieldset disabled={disabled} className="min-w-0 space-y-5">
    <Panel><h2 className="mb-4 font-semibold">Caractéristiques de l’installation</h2><div className="grid gap-4 sm:grid-cols-2">
      {text('Référentiel d’étude et édition', v.standardReference ?? '', standardReference => onChange({ ...v, standardReference }))}
      {select('Type de bâtiment', v.building, ['Logement','Villa','Appartement','Bureau','Commerce','Atelier','Usine','Autre'], building => onChange({ ...v, building: building as GeneratorInput['building'] }))}
      {number('Surface totale (m²)', v.surface, surface => onChange({ ...v, surface }))}
      {number('Nombre de niveaux', v.levels, levels => onChange({ ...v, levels }), '1')}
      {select('Alimentation', v.system === 'mono' ? 'Monophasé' : 'Triphasé', ['Monophasé','Triphasé'], s => onChange({ ...v, system: s === 'Monophasé' ? 'mono' : 'tri', voltage: null }))}
      {number(v.system === 'tri' ? 'Tension entre phases (V)' : 'Tension phase-neutre (V)', v.voltage, voltage => onChange({ ...v, voltage }))}
      {number('Coefficient de simultanéité ks', v.ks, ks => onChange({ ...v, ks }))}
      {select('Schéma de liaison à la terre', v.earthing, ['À préciser','TT','TN-S','TN-C','IT'], earthing => onChange({ ...v, earthing: earthing as GeneratorInput['earthing'] }))}
    </div><p className="mt-3 text-sm text-muted-foreground">Référentiel choisi : série NF C 15-100 révisée 2024. Cette référence ne change pas les tables existantes et ne valide aucune prescription automatiquement. Vérifiez son application contractuelle, les parties concernées et les exigences locales ; les guides fabricants ne remplacent pas la norme.</p><Label className="mt-4 block space-y-2"><span>Conditions particulières</span><textarea aria-label="Conditions particulières" maxLength={2000} className="field-select min-h-24" value={v.conditions} onChange={e => onChange({ ...v, conditions: e.target.value })} /></Label><p className="mt-3 text-sm text-muted-foreground">{['Atelier','Usine'].includes(v.building) ? 'Précisez moteurs, démarrages, atmosphère, contraintes machine et charges triphasées.' : 'Précisez usages des locaux, humidité, extérieur, charges et besoins du client.'} Aucun coefficient ni tension ajouté automatiquement.</p></Panel>
    <Panel><div className="mb-4 flex flex-wrap justify-between gap-3"><h2 className="font-semibold">Pièces et usages ({v.rooms.length})</h2><Button type="button" variant="outline" disabled={v.rooms.length >= 30} onClick={() => onChange({ ...v, rooms: [...v.rooms, { id: crypto.randomUUID(), name: '', usage: '', surface: null }] })}>Ajouter une pièce</Button></div>
      {v.rooms.map((r, i) => <div key={r.id} className="mb-4 rounded-lg border p-4"><h3 className="mb-3 text-sm font-semibold">Pièce {i + 1}</h3><div className="grid gap-3 sm:grid-cols-3">
        {text(`Nom de la pièce ${i + 1}`, r.name, name => onChange({ ...v, rooms: v.rooms.map(x => x.id === r.id ? { ...x, name } : x) }))}
        {text(`Usage de la pièce ${i + 1}`, r.usage, usage => onChange({ ...v, rooms: v.rooms.map(x => x.id === r.id ? { ...x, usage } : x) }))}
        {number(`Surface de la pièce ${i + 1} (m²)`, r.surface, surface => onChange({ ...v, rooms: v.rooms.map(x => x.id === r.id ? { ...x, surface } : x) }))}
      </div><Button type="button" variant="ghost" className="mt-3" onClick={() => { if (v.equipment.some(e => e.roomId === r.id)) { if (!window.confirm('Supprimer cette pièce et les équipements qui lui sont associés ?')) return; } onChange({ ...v, rooms: v.rooms.filter(x => x.id !== r.id), equipment: v.equipment.filter(e => e.roomId !== r.id) }); }}>Supprimer la pièce {i + 1}</Button></div>)}
    </Panel>
    <Panel><div className="mb-4 flex flex-wrap justify-between gap-3"><h2 className="font-semibold">Groupes d’équipements ({v.equipment.length})</h2><Button type="button" variant="outline" disabled={!v.rooms.length || v.equipment.length >= 100} onClick={() => onChange({ ...v, equipment: [...v.equipment, { id: crypto.randomUUID(), roomId: v.rooms[0]!.id, name: '', type: 'Équipement', quantity: 1, power: null, cosphi: null, ku: null, supply: 'mono', price: null }] })}>Ajouter un groupe</Button></div>
      <p className="mb-4 text-sm text-muted-foreground">Un groupe = un départ de travail à étudier. Quantités déclarées, sans minimum normatif automatique. Pour des prises, indiquez les charges prévues ; pour un moteur, la puissance absorbée, pas la puissance mécanique.</p>
      {v.equipment.map((e, i) => { const edit = (patch: Partial<typeof e>) => onChange({ ...v, equipment: v.equipment.map(x => x.id === e.id ? { ...x, ...patch } : x) }); return <div key={e.id} className="mb-4 rounded-lg border p-4"><h3 className="mb-3 text-sm font-semibold">Groupe {i + 1}</h3><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {text(`Nom du groupe ${i + 1}`, e.name, name => edit({ name }))}
        <Label className="block space-y-2"><span>Pièce du groupe {i + 1}</span><select aria-label={`Pièce du groupe ${i + 1}`} className="field-select" value={e.roomId} onChange={x => edit({ roomId: x.target.value })}>{v.rooms.map((r, n) => <option key={r.id} value={r.id}>{r.name || `Pièce ${n + 1}`}</option>)}</select></Label>
        {select(`Type du groupe ${i + 1}`, e.type, ['Éclairage','Prises','Équipement'], type => edit({ type: type as typeof e.type }))}
        {number(`Quantité du groupe ${i + 1}`, e.quantity, quantity => edit({ quantity: quantity ?? 0 }), '1')}
        {number(`Puissance absorbée unitaire ${i + 1} (kW)`, e.power, power => edit({ power }))}
        {number(`cos φ du groupe ${i + 1}`, e.cosphi, cosphi => edit({ cosphi }))}
        {number(`ku du groupe ${i + 1}`, e.ku, ku => edit({ ku }))}
        {select(`Alimentation du groupe ${i + 1}`, e.supply === 'mono' ? 'Monophasé' : 'Triphasé', ['Monophasé','Triphasé'], s => edit({ supply: s === 'Monophasé' ? 'mono' : 'tri' }))}
        {number(`Prix unitaire du groupe ${i + 1} (FCFA)`, e.price, price => edit({ price }))}
      </div><details className="mt-4 rounded-lg border"><summary className="cursor-pointer p-3 text-sm font-semibold">Pré-dimensionnement du câble · groupe {i + 1}</summary><div className="space-y-4 border-t p-3"><p className="text-sm text-muted-foreground">Renseignez les données réelles de pose. Aucun choix par défaut : un champ absent bloque ce départ seulement. Pleine charge sans réduction ku/ks ; calibre indicatif, minima d’usage et court-circuit à vérifier. Domaine TT/TN-S.</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {number(`Longueur du câble ${i + 1} (m)`, e.cable?.length ?? null, length => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, length } }))}
        {number(`Température de pose ${i + 1} (°C)`, e.cable?.ambient ?? null, ambient => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, ambient } }))}
        {number(`Circuits groupés ${i + 1}`, e.cable?.grouped ?? null, grouped => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, grouped } }), '1')}
        {number(`Chute admise du départ ${i + 1} (%)`, e.cable?.maxDropPct ?? null, maxDropPct => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, maxDropPct } }))}
        <Label className="block space-y-2"><span>Matériau du câble {i + 1}</span><select aria-label={`Matériau du câble ${i + 1}`} className="field-select" value={e.cable?.material ?? ''} onChange={x => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, material: x.target.value === '' ? null : x.target.value as 'cu' | 'al' } })}><option value="">À préciser</option>{Object.entries(MATERIAL_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Label>
        <Label className="block space-y-2"><span>Isolant du câble {i + 1}</span><select aria-label={`Isolant du câble ${i + 1}`} className="field-select" value={e.cable?.insulation ?? ''} onChange={x => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, insulation: x.target.value === '' ? null : x.target.value as 'pvc' | 'pr' } })}><option value="">À préciser</option>{Object.entries(INSULATION_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Label>
        <Label className="block space-y-2 sm:col-span-2"><span>Mode de pose du câble {i + 1}</span><select aria-label={`Mode de pose du câble ${i + 1}`} className="field-select" value={e.cable?.method ?? ''} onChange={x => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, method: x.target.value === '' ? null : x.target.value as 'B' | 'C' | 'E' | 'D' } })}><option value="">À préciser</option>{Object.entries(METHOD_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Label>
        <Label className="block space-y-2 sm:col-span-2"><span>Source des données de pose {i + 1}</span><Input aria-label={`Source des données de pose ${i + 1}`} maxLength={500} value={e.cable?.reference ?? ''} onChange={x => edit({ cable: { ...EMPTY_GENERATOR_CABLE, ...e.cable, reference: x.target.value } })} /></Label>
      </div><p className="text-xs text-muted-foreground">Température du sol en pose enterrée. Chute du départ seul : tenir compte de l’amont. Tables du module câbles existant à contrôler avec les notices et les référentiels applicables ; une source saisie n’est pas vérifiée automatiquement.</p></div></details><GeneratorCablePurchase equipment={e} index={i + 1} onChange={edit} /><Button type="button" variant="ghost" className="mt-3" onClick={() => onChange({ ...v, equipment: v.equipment.filter(x => x.id !== e.id) })}>Supprimer le groupe {i + 1}</Button></div>; })}
    </Panel>
    <GeneratorDistribution value={v} onChange={onChange} />
    <GeneratorCoffretEditor value={v} onChange={onChange} />
    <GeneratorBudgetEditor value={v} onChange={onChange} />
  </fieldset>;
}
