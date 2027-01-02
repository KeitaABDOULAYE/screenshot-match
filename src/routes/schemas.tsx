import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, Download, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { toast } from 'sonner';
import { z } from 'zod';
import { PageHeader, Panel } from '@/components/app-shell';
import { SaveDialog } from '@/components/calc/calc-page';
import { ReportView } from '@/components/calc/report-view';
import { SchemaDrawing } from '@/components/schema-drawing';
import { SchemaConnections } from '@/components/schema-connections';
import { SchemaFloorEditor } from '@/components/schema-floor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSubscription } from '@/hooks/use-auth';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { DEFAULT_SCHEMA, schemaDef, schemaDifferentials, removeSchemaDifferential, schemaDrawingColumns, moveSchemaCircuit, type SchemaDifferential, type SchemaCircuit, type SchemaValues } from '@/lib/calc/schema';
import { RATINGS, SECTION_OPTIONS } from '@/lib/calc/tables';
import type { Report, ReportDrawing } from '@/lib/calc/types';
import { exportReportsPdf } from '@/lib/pdf';
import { takePendingCalc, takePendingSchemaDraft, type PendingCalc } from '@/lib/pending-calc';
import { captureReportDrawings } from '@/lib/report-drawings';
import { ReportPdfButton } from '@/components/report-pdf-button';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/schemas')({
  validateSearch: z.object({ fil: z.string().optional() }),
  head: () => seo('Schémas électriques', 'Composez la distribution, déplacez les départs et préparez une implantation déclarée des récepteurs, sans confondre phases, neutres et PE.'),
  component: Page,
});
const RATING_OPTIONS = RATINGS.filter(r => r <= 125).map(String);
function Page() {
  const requestedFilter = Route.useSearch().fil ?? '';
  const filter = ['L1','L2','L3','N','PE'].includes(requestedFilter) ? requestedFilter : '';
  const [values, setValues] = useState<SchemaValues>(DEFAULT_SCHEMA);
  const [multi, setMulti] = useState(false);
  const [ready, setReady] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<PendingCalc | null>(null);
  const [generated, setGenerated] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const root=useRef<HTMLDivElement>(null);
  const [drawings,setDrawings]=useState<ReportDrawing[]>([]);
  const { isPro } = useSubscription();
  const queryClient = useQueryClient();
  useEffect(() => { setReady(true); const draft = takePendingSchemaDraft(); if (draft) { setValues(draft); setGenerated(true); return; } const p = takePendingCalc('schema'); if (p) { setValues(p.inputs as SchemaValues); setEditing(p); } }, []);
  let report: Report | null = null;
  let error = '';
  try { report = { title: schemaDef.title, inputs: [{ label: 'Disjoncteur général', value: `${values.general} A` }], ...schemaDef.compute(values) }; }
  catch (e) { error = e instanceof Error ? e.message : 'Données invalides.'; }
  const groups = schemaDifferentials(values);
  let columns: Record<string, number> = {};
  try { columns = schemaDrawingColumns(values); } catch { /* The report displays the position error. */ }
  const patchGroup = (id: string, p: Partial<SchemaDifferential>) => setValues(v => ({ ...v, differentials: schemaDifferentials(v).map(g => g.id === id ? { ...g, ...p } : g) }));
  const patch = (id: string, p: Partial<SchemaCircuit>) => setValues(v => ({ ...v, circuits: v.circuits.map(c => { if (c.id!==id) return c; if (p.differentialId!==undefined && p.differentialId!==c.differentialId) {const {drawingColumn,...rest}=c;return {...rest,...p};} return {...c,...p}; }) }));
  const move = (i: number, direction: number) => setValues(v => { const circuits = [...v.circuits]; const a = circuits[i], b = circuits[i + direction]; if (a && b) { circuits[i] = b; circuits[i + direction] = a; } return { ...v, circuits }; });
  const update = useMutation({
    mutationFn: async () => {
      if (!isPro || !editing || !report) throw new Error('Accès PRO requis.');
      const { error } = await supabase.from('calculations').update({ inputs: values as unknown as NonNullable<Json>, report: { ...report, title: editing.title, drawings:captureReportDrawings(root.current) } as unknown as NonNullable<Json> }).eq('id', editing.id).select('id').single();
      if (error) throw error;
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['projects'] }); toast.success('Schéma mis à jour.'); },
    onError: () => toast.error('La sauvegarde a échoué. Vérifiez votre accès PRO.'),
  });
  const download = () => {
    if (!svg.current) return;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg.current)], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `xynergix-schema-${multi ? 'multifilaire' : 'unifilaire'}.svg`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  return <div ref={root} className="space-y-5">
    <PageHeader eyebrow="Schémas · distribution" title="Schémas électriques" description="Une même installation, deux représentations. Renseignez les départs et leurs raccordements ; calibres, sections et choix des appareils restent à vérifier.">
      <Button variant="outline" asChild><Link to="/schemas-libres">Édition libre des composants</Link></Button>
      <Button variant="outline" asChild><Link to="/coffrets">Vue de face du coffret</Link></Button>
      <Button disabled={!ready || !report} onClick={download}><Download /> Télécharger le schéma</Button>
      {isPro ? <><Button disabled={!report} variant="outline" onClick={() => {setDrawings(captureReportDrawings(root.current));setDialog(true);}}><Save /> Enregistrer dans un projet</Button><ReportPdfButton disabled={!report} label="Préparer le rapport et les dessins PDF" options={()=>({filename:'xynergix-schema-rapport.pdf',title:schemaDef.title,reports:report?[{...report,drawings:captureReportDrawings(root.current)}]:[]})}/></> : <Button asChild variant="outline"><Link to="/abonnement">Sauvegarde et rapport PDF : PRO</Link></Button>}
    </PageHeader>
    <Panel><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><div className="min-w-0"><h2 className="font-semibold">Commande et puissance industrielles</h2><p className="mt-1 text-sm text-muted-foreground">Démarrage direct d’un moteur triphasé : arrêt, marche, auto-maintien et raccordements modifiables. Modèle pédagogique à vérifier.</p></div><Button variant="outline" asChild><Link to="/schemas-industriels">Ouvrir le démarrage direct</Link></Button></div></Panel>
    {editing && <Panel><p className="mb-3 text-sm">Modification de <strong>{editing.title}</strong> · {editing.projectName}</p><div className="flex flex-wrap gap-2"><Button disabled={!isPro || !report || update.isPending} onClick={() => update.mutate()}>Mettre à jour</Button><Button variant="outline" asChild><Link to="/projets/$id" params={{ id: editing.projectId }}>Retour au projet</Link></Button></div></Panel>}
    {generated && <Panel><h2 className="font-semibold">Nouveau brouillon issu du générateur</h2><p className="mt-2 text-sm text-muted-foreground">Aucun schéma enregistré n’a été remplacé. Vérifiez et modifiez les appareils, raccordements et caractéristiques, puis enregistrez ce schéma séparément dans un projet. Les valeurs importées sont prévisionnelles, pas une validation de conformité.</p></Panel>}
    <Panel>
      <h2 className="mb-4 font-semibold">Alimentation et protection générale</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="text-sm font-medium">Alimentation<select className="field-select mt-1" value={values.system} onChange={e => setValues({ ...values, system: e.target.value as SchemaValues['system'], circuits: values.circuits.map(c => ({ ...c, phase: 'L1' })) })}><option value="mono">Monophasée · L1 + N</option><option value="tri">Triphasée · L1 + L2 + L3 + N</option></select></label>
        <label className="text-sm font-medium">Disjoncteur général Q0 (A)<select className="field-select mt-1" value={values.general} onChange={e => setValues({ ...values, general: e.target.value })}>{RATING_OPTIONS.map(r => <option key={r}>{r}</option>)}</select></label>
        <label className="text-sm font-medium">Notices et référentiel du projet<Input value={values.reference} maxLength={200} onChange={e => setValues({ ...values, reference: e.target.value })} /></label>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Architecture avec N et PE séparés uniquement. Les valeurs initiales sont des exemples modifiables, pas des recommandations pour votre installation.</p>
    </Panel>
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Groupes différentiels ({groups.length})</h2><Button variant="outline" disabled={!ready || groups.length >= 6} onClick={() => { const id = `ID${Math.max(...groups.map(g => Number(g.id.slice(2)))) + 1}`; setValues({ ...values, differentials: [...groups, { id, rating: values.rcdRating, sensitivity: values.rcd, type: values.rcdType, reference: '' }] }); }}><Plus /> Ajouter un différentiel</Button></div>
      <p className="mb-4 text-sm text-muted-foreground">Chaque départ dépend d’un seul différentiel : sa phase et son neutre restent dans ce groupe, le PE reste séparé. Réaffectez tous ses départs avant de supprimer un groupe. Les caractéristiques proposées à l’ajout sont des exemples à vérifier.</p>
      <ul className="space-y-3">{groups.map(g => { const count = values.circuits.filter(c => (c.differentialId ?? 'ID0') === g.id).length; return <li key={g.id} className="rounded-lg border p-4">
        <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">{g.id} · {count} départ{count > 1 ? 's' : ''}</h3><Button variant="ghost" size="icon" aria-label={`Supprimer ${g.id}`} disabled={groups.length === 1 || count > 0} onClick={() => setValues(removeSchemaDifferential(values, g.id))}><Trash2 /></Button></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm">Courant assigné {g.id} (A)<select className="field-select" value={g.rating} onChange={e => patchGroup(g.id, { rating: e.target.value })}>{RATING_OPTIONS.map(r => <option key={r}>{r}</option>)}</select></label>
          <label className="text-sm">Sensibilité {g.id} (mA)<select className="field-select" value={g.sensitivity} onChange={e => patchGroup(g.id, { sensitivity: e.target.value })}>{['30', '100', '300', '500'].map(r => <option key={r}>{r}</option>)}</select></label>
          <label className="text-sm">Type de différentiel {g.id}<select className="field-select" value={g.type} onChange={e => patchGroup(g.id, { type: e.target.value })}>{['AC', 'A', 'F', 'B'].map(t => <option key={t}>{t}</option>)}</select></label>
          <label className="text-sm">Notice {g.id}<Input value={g.reference} maxLength={160} onChange={e => patchGroup(g.id, { reference: e.target.value })} /></label>
        </div>
        {count === 0 && <p className="mt-3 text-xs text-muted-foreground">Aucun départ affecté à ce groupe.</p>}
      </li>; })}</ul>
    </Panel>
    <Panel className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Représentation du tableau</h2><label className="text-sm font-medium">Type de représentation<select className="field-select mt-1" value={multi ? 'multi' : 'uni'} onChange={e => setMulti(e.target.value === 'multi')}><option value="uni">Schéma unifilaire</option><option value="multi">Schéma multifilaire</option></select></label></div>
      <p className="mb-3 text-sm text-muted-foreground">Molette ou pincement pour zoomer, glisser pour déplacer la vue. Les croisements sans point ne sont pas des connexions.</p>
      {report ? <TransformWrapper minScale={0.25} maxScale={3} initialScale={0.8} centerOnInit wheel={{ step: 0.08 }}>{({ zoomIn, zoomOut, resetTransform }) => <><div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => zoomIn()}>Agrandir</Button><Button variant="outline" size="sm" onClick={() => zoomOut()}>Réduire</Button><Button variant="outline" size="sm" onClick={() => resetTransform()}>Recentrer</Button></div><div className="overflow-hidden rounded-lg border bg-muted/30"><TransformComponent wrapperStyle={{ width: '100%', height: 570 }}><SchemaDrawing ref={svg} values={values} multi={multi} /></TransformComponent></div></>}</TransformWrapper> : <p role="alert">{error}</p>}
    </Panel>
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Départs et raccordements ({values.circuits.length})</h2><Button disabled={!ready || values.circuits.length >= 12} variant="outline" onClick={() => { const id = `Q${Math.max(...values.circuits.map(c => Number(c.id.slice(1)))) + 1}`; setValues({ ...values, circuits: [...values.circuits, { ...DEFAULT_SCHEMA.circuits[1]!, id, name: `Départ ${id}`, differentialId: groups[0]!.id, connected: { phase: true, neutral: true, pe: true } }] }); }}><Plus /> Ajouter un départ</Button></div>
      <p className="mb-4 text-sm text-muted-foreground">Monter ou descendre change l’ordre de la liste et les positions automatiques ; les colonnes explicitement choisies restent fixes. Changer de différentiel replace le départ dans une colonne libre du nouveau groupe. En triphasé, choisissez avec ou sans neutre selon la notice ; les trois phases sont raccordées ou retirées ensemble. Décochez un conducteur pour retirer sa liaison ; les raccordements manquants sont signalés. Passer l’arrivée en monophasé ne convertit pas les départs triphasés : un avertissement bloque le dessin.</p>
      <ul className="space-y-4">{values.circuits.map((c, i) => <li key={c.id} className="rounded-lg border p-4">
        <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">{c.id} · {c.name}</h3><div className="flex shrink-0 gap-1"><Button variant="ghost" size="icon" disabled={i === 0} aria-label={`Monter ${c.id}`} onClick={() => move(i, -1)}><ArrowUp /></Button><Button variant="ghost" size="icon" disabled={i === values.circuits.length - 1} aria-label={`Descendre ${c.id}`} onClick={() => move(i, 1)}><ArrowDown /></Button><Button variant="ghost" size="icon" disabled={values.circuits.length === 1} aria-label={`Supprimer ${c.id}`} onClick={() => setValues({ ...values, circuits: values.circuits.filter(d => d.id !== c.id) })}><Trash2 /></Button></div></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm">Nom {c.id}<Input maxLength={40} value={c.name} onChange={e => patch(c.id, { name: e.target.value })} /></label>
          <label className="text-sm">Colonne graphique {c.id}<select className="field-select" value={columns[c.id] ?? ''} onChange={e=>{try {setValues(moveSchemaCircuit(values,c.id,Number(e.target.value)));} catch {toast.error('Position invalide. Réinitialisez les positions du dessin.');}}}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>
          <label className="text-sm">Type {c.id}<select className="field-select" value={c.type} onChange={e => patch(c.id, { type: e.target.value as SchemaCircuit['type'] })}>{['Éclairage', 'Prises', 'Spécialisé', 'Équipement'].map(t => <option key={t}>{t}</option>)}</select></label>
          <label className="text-sm">Calibre {c.id} (A)<select className="field-select" value={c.rating} onChange={e => patch(c.id, { rating: e.target.value })}>{RATING_OPTIONS.map(r => <option key={r}>{r}</option>)}</select></label>
          <label className="text-sm">Section {c.id} (mm²)<select className="field-select" value={c.section} onChange={e => patch(c.id, { section: e.target.value })}>{SECTION_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
          <label className="text-sm">Alimentation du départ {c.id}<select className="field-select" value={c.supply ?? 'mono'} onChange={e => patch(c.id, { supply: e.target.value as 'mono' | 'tri', neutralRequired: true, connected: { ...c.connected, neutral: true } })}><option value="mono">Monophasé · 1P+N</option>{values.system === 'tri' && <option value="tri">Triphasé</option>}{values.system !== 'tri' && c.supply === 'tri' && <option value="tri">Triphasé · incompatible avec l’arrivée</option>}</select></label>
          {c.supply === 'tri' && <label className="text-sm">Neutre du départ {c.id}<select className="field-select" value={c.neutralRequired === false ? 'absent' : 'present'} onChange={e => patch(c.id, { neutralRequired: e.target.value === 'present', connected: { ...c.connected, neutral: e.target.value === 'present' } })}><option value="present">Avec N · 3P+N</option><option value="absent">Sans N · 3P</option></select></label>}
          <label className="text-sm">Phase {c.id}<select disabled={c.supply === 'tri'} className="field-select" value={c.phase} onChange={e => patch(c.id, { phase: e.target.value as SchemaCircuit['phase'] })}>{(values.system === 'tri' ? ['L1', 'L2', 'L3'] : ['L1']).map(p => <option key={p}>{p}</option>)}</select></label>
          <label className="text-sm">Différentiel {c.id}<select className="field-select" value={c.differentialId ?? 'ID0'} onChange={e => patch(c.id, { differentialId: e.target.value })}>{!groups.some(g => g.id === (c.differentialId ?? 'ID0')) && <option value={c.differentialId ?? 'ID0'}>Groupe absent</option>}{groups.map(g => <option key={g.id} value={g.id}>{g.id} · {g.rating} A / {g.sensitivity} mA · {g.type}</option>)}</select></label>
          <label className="text-sm">Référence {c.id}<Input maxLength={160} value={c.reference} onChange={e => patch(c.id, { reference: e.target.value })} /></label>
          <label className="text-sm">Équipement {c.id}<Input maxLength={80} value={c.equipment} onChange={e => patch(c.id, { equipment: e.target.value })} /></label>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm">{(['phase', 'neutral', 'pe'] as const).map(key => <label key={key} className="flex items-center gap-2"><input type="checkbox" disabled={key === 'neutral' && c.neutralRequired === false} checked={c.connected[key]} onChange={e => patch(c.id, { connected: { ...c.connected, [key]: e.target.checked } })} />{key === 'phase' ? c.supply === 'tri' ? 'Trois phases raccordées' : 'Phase raccordée' : key === 'neutral' ? 'Neutre raccordé' : 'PE raccordé'} {c.id}</label>)}<label className="flex items-center gap-2"><input type="checkbox" checked={c.peRequired} onChange={e => patch(c.id, { peRequired: e.target.checked })} />PE requis {c.id}</label></div>
      </li>)}</ul>
    </Panel>
    <Panel><p className="mb-3 text-sm">Les colonnes déplacent les départs dans leur groupe sans changer leurs liaisons. Une colonne occupée échange les deux positions. Les distances du dessin ne sont pas des longueurs de câble.</p><Button variant="outline" onClick={()=>setValues({...values,circuits:values.circuits.map(c=>{const {drawingColumn,...rest}=c;return rest;})})}>Réinitialiser les positions du dessin</Button></Panel>
    <SchemaFloorEditor values={values} onChange={setValues}/>
    {report && <SchemaConnections values={values} filter={filter} onChange={setValues} />}
    {report && <ReportView report={report} />}
    {dialog && report && isPro && <SaveDialog kind="schema" inputs={values} report={{...report,drawings}} onClose={() => setDialog(false)} />}
  </div>;
}
