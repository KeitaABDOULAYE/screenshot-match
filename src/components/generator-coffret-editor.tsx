import { Panel } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EMPTY_GENERATOR_COFFRET, type GeneratorInput } from '@/lib/generator-input';
import { generatorCoffretTargets } from '@/lib/calc/generator-coffret';

export function GeneratorCoffretEditor({ value: v, onChange }: { value: GeneratorInput; onChange: (value: GeneratorInput) => void }) {
  const c = v.coffret;
  const targets = generatorCoffretTargets(v);
  const initialDevices = () => targets.map(t => ({ key: t.key, modules: null, reference: '' }));
  const number = (label: string, value: number | null, min: number, max: number, change: (value: number | null) => void) => <Label className="block space-y-2"><span>{label}</span><Input aria-label={label} type="number" min={min} max={max} step={1} value={value ?? ''} onChange={e => change(e.target.value === '' ? null : Number(e.target.value))} /></Label>;
  return <Panel><h2 className="font-semibold">Coffret et largeurs documentées</h2><p className="my-3 text-sm text-muted-foreground">Le coffret reprend Q0, tous les différentiels et tous les départs du schéma préparé, ainsi que les accessoires du chiffrage explicitement prévus dans le coffret. Type, capacité, réserve et largeurs sont à fournir ; aucun minimum ni dimension constructeur ajouté automatiquement.</p>
    {!c ? <Button type="button" variant="outline" onClick={() => onChange({ ...v, coffret: { ...EMPTY_GENERATOR_COFFRET, devices: initialDevices() } })}>Préparer le coffret</Button> : <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Label className="block space-y-2"><span>Type du coffret proposé</span><select aria-label="Type du coffret proposé" className="field-select" value={c.enclosure ?? ''} onChange={e => onChange({ ...v, coffret: { ...c, enclosure: e.target.value === '' ? null : e.target.value as NonNullable<typeof c.enclosure> } })}><option value="">À préciser</option>{['Apparent plastique', 'Encastré plastique', 'Apparent métallique', 'Encastré métallique'].map(t => <option key={t}>{t}</option>)}</select></Label>
        {number('Rangées du coffret proposé', c.rows, 1, 8, rows => onChange({ ...v, coffret: { ...c, rows } }))}
        {number('Modules par rangée du coffret proposé', c.perRow, 1, 36, perRow => onChange({ ...v, coffret: { ...c, perRow } }))}
        {number('Réserve du coffret proposé (%)', c.reserve, 0, 100, reserve => onChange({ ...v, coffret: { ...c, reserve } }))}
        <Label className="block space-y-2 sm:col-span-2"><span>Notice du coffret proposé</span><Input aria-label="Notice du coffret proposé" maxLength={160} value={c.reference} onChange={e => onChange({ ...v, coffret: { ...c, reference: e.target.value } })} /></Label>
      </div><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Appareils et accessoires à implanter ({targets.length})</h3><Button type="button" variant="outline" onClick={() => onChange({ ...v, coffret: { ...c, devices: targets.map(t => c.devices.find(d => d.key === t.key) ?? { key: t.key, modules: null, reference: '' }) } })}>Actualiser la liste des appareils</Button></div>
      <p className="text-xs text-muted-foreground">Après ajout ou suppression d’un départ ou différentiel, actualisez la liste. Les largeurs restent liées à l’appareil d’origine, pas à sa place dans la liste. Après changement de référence ou caractéristiques, confirmez les largeurs.</p>
      {targets.map(t => { const d = c.devices.find(x => x.key === t.key) ?? { key: t.key, modules: null, reference: '' }; const patch = (p: Partial<typeof d>) => onChange({ ...v, coffret: { ...c, devices: [...c.devices.filter(x => x.key !== t.key), { ...d, ...p }] } }); return <div key={t.key} className="rounded-lg border p-4"><h4 className="mb-3 text-sm font-semibold">{t.id} · {t.name}</h4><div className="grid gap-3 sm:grid-cols-2">
        {number(`Largeur documentée ${t.id} (modules)`, d.modules, 1, 36, modules => patch({ modules }))}
        <Label className="block space-y-2"><span>Notice de largeur {t.id}</span><Input aria-label={`Notice de largeur ${t.id}`} maxLength={160} value={d.reference} onChange={e => patch({ reference: e.target.value })} /></Label>
      </div></div>; })}
      <p className="text-xs text-muted-foreground">Placement dans l’ordre Q0, différentiels, départs puis accessoires déclarés, sans optimisation électrique. Un accessoire modulaire du devis doit être explicitement sélectionné, documenté et chiffré une seule fois. Les autres matériels restent à étudier. L’implantation ne crée aucune connexion ; tenir physiquement ne signifie pas être conforme.</p>
    </div>}
  </Panel>;
}