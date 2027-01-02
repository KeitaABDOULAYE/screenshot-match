import { CalcError, type CalcDef, type ReportBody } from './types';
import { inspectSchemaLayout, schemaLayoutSteps, type SchemaLayout } from './schema-layout';

export type Conductor = 'L1' | 'L2' | 'L3' | 'N' | 'PE';
export interface SchemaCircuit {
  id: string; name: string; type: 'Éclairage' | 'Prises' | 'Spécialisé' | 'Équipement';
  rating: string; section: string; phase: 'L1' | 'L2' | 'L3';
  reference: string; equipment: string; peRequired: boolean;
  connected: { phase: boolean; neutral: boolean; pe: boolean };
  differentialId?: string;
  supply?: 'mono' | 'tri';
  neutralRequired?: boolean;
  drawingColumn?: number;
}
export interface SchemaPlacement { id: string; circuitId: string; label: string; x: string; y: string; zoneId?: string }
export interface SchemaFloor { name: string; width: string; depth: string; reference: string; points: SchemaPlacement[] }
export interface SchemaDifferential { id: string; rating: string; sensitivity: string; type: string; reference: string }
export interface SchemaValues {
  system: 'mono' | 'tri'; general: string; rcd: string; rcdRating: string;
  rcdType: string; reference: string; circuits: SchemaCircuit[];
  differentials?: SchemaDifferential[];
  terminalLabels?: Record<string, string>;
  terminalReference?: string;
  floor?: SchemaFloor;
  layout?: SchemaLayout;
}
export const EMPTY_SCHEMA_FLOOR: SchemaFloor = { name: '', width: '', depth: '', reference: '', points: [] };
/** Symbolic columns only, independent of all electrical connections. */
export function schemaDrawingColumns(v: SchemaValues) {
  const columns: Record<string, number> = {};
  for (const group of schemaDifferentials(v)) {
    const circuits = v.circuits.filter(c => (c.differentialId ?? 'ID0') === group.id);
    const occupied = new Set<number>();
    for (const c of circuits) if (c.drawingColumn !== undefined) {
      if (!Number.isInteger(c.drawingColumn) || c.drawingColumn < 1 || c.drawingColumn > 12 || occupied.has(c.drawingColumn)) throw new CalcError('Positions du dessin : colonnes uniques de 1 à 12 dans chaque groupe.');
      columns[c.id] = c.drawingColumn; occupied.add(c.drawingColumn);
    }
    for (const c of circuits) if (columns[c.id] === undefined) {
      let column = 1; while (occupied.has(column)) column++;
      columns[c.id] = column; occupied.add(column);
    }
  }
  return columns;
}
export function moveSchemaCircuit(v: SchemaValues, id: string, column: number): SchemaValues {
  const circuit = v.circuits.find(c => c.id === id);
  if (!circuit || !Number.isInteger(column) || column < 1 || column > 12) throw new CalcError('Déplacement : départ existant et colonne de 1 à 12 requis.');
  const columns = schemaDrawingColumns(v);
  const group = circuit.differentialId ?? 'ID0';
  return {...v,circuits:v.circuits.map(c => (c.differentialId ?? 'ID0') !== group ? c : {...c,drawingColumn:c.id===id?column:columns[c.id]===column?columns[id]!:columns[c.id]!})};
}
/** Invalid points are explicitly reported, never used to infer cable lengths. */
export function inspectSchemaFloor(v: SchemaValues) {
  const floor = v.floor;
  const issues: string[] = [];
  if (!floor) return { width: 0, depth: 0, points: [] as SchemaPlacement[], issues };
  const width = Number(floor.width), depth = Number(floor.depth);
  const valid = Number.isFinite(width) && Number.isFinite(depth) && width > 0 && depth > 0 && width <= 1000 && depth <= 1000;
  if (!valid) issues.push('Renseignez une largeur et une profondeur positives, au plus 1 000 m.');
  if (!floor.name.trim()) issues.push('Nom de la zone à renseigner.');
  if (!floor.reference.trim()) issues.push('Source des dimensions et positions à renseigner.');
  if (floor.points.length > 60) throw new CalcError('Implantation : 60 points maximum.');
  const ids = new Set<string>();
  const points: SchemaPlacement[] = [];
  for (const p of floor.points) {
    if (!/^P[1-9]\d*$/.test(p.id) || ids.has(p.id)) throw new CalcError('Repères d’implantation invalides ou dupliqués.');
    ids.add(p.id);
    if (!v.circuits.some(c => c.id === p.circuitId)) { issues.push(`${p.id} : départ absent, réaffectez ou supprimez ce point.`); continue; }
    if (!p.label.trim() || p.label.length > 80) { issues.push(`${p.id} : désignation de 1 à 80 caractères requise.`); continue; }
    if (!valid || !p.x.trim() || !p.y.trim() || !Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.y)) || Number(p.x) < 0 || Number(p.y) < 0 || Number(p.x) > width || Number(p.y) > depth) { issues.push(`${p.id} : coordonnées manquantes ou hors de la zone.`); continue; }
    points.push(p);
  }
  for (const c of v.circuits) if (!points.some(p => p.circuitId === c.id)) issues.push(`${c.id} : aucun point placé pour ce départ.`);
  for (let i=0;i<points.length;i++) for (const p of points.slice(i+1)) { const a=points[i]!; if (Number(a.x)===Number(p.x) && Number(a.y)===Number(p.y)) issues.push(`${a.id} / ${p.id} : positions superposées.`); }
  return { width: valid ? width : 0, depth: valid ? depth : 0, points, issues };
}
export const DEFAULT_SCHEMA: SchemaValues = {
  system: 'mono', general: '63', rcd: '30', rcdRating: '63', rcdType: 'A', reference: '',
  circuits: ['Éclairage', 'Prises', 'Spécialisé'].map((type, i) => ({
    id: `Q${i + 1}`, name: i === 2 ? 'Chauffe-eau' : type, type: type as SchemaCircuit['type'],
    rating: i === 0 ? '10' : i === 1 ? '16' : '20', section: i === 0 ? '1.5' : '2.5',
    phase: 'L1', reference: '', equipment: '', peRequired: true,
    connected: { phase: true, neutral: true, pe: true },
  })),
};
export interface SchemaWire { from: string; to: string; conductor: Conductor }
/** Logical connection identifier, not a manufacturer's terminal or physical wire number. */
export function schemaConnectionId(w: SchemaWire) { return `${w.conductor}|${w.from}|${w.to}`; }
export function schemaEndpointLabel(point: string) {
  const parts = point.split(':');
  const [device, role, conductor] = parts;
  if (device === 'source') return `Alimentation · ${role}`;
  if (device === 'terre') return 'Borne de terre · PE';
  if (device === 'charge') return `Récepteur ${role} · ${conductor}`;
  if (device === 'bus') return role === 'PE' ? 'Bus PE commun' : `Bus aval ${role} · ${conductor}`;
  return `${device} · ${role === 'in' ? 'entrée' : 'sortie'} logique · ${conductor}`;
}
/** User documentation never defines or changes an electrical connection. */
export function schemaWiringSchedule(v: SchemaValues) {
  if (Object.values(v.terminalLabels ?? {}).some(label => typeof label !== 'string' || label.length > 60)) throw new CalcError('Repères de bornes : 60 caractères maximum.');
  if ((v.terminalReference ?? '').length > 200) throw new CalcError('Notice de repérage : 200 caractères maximum.');
  return schemaTopology(v).wires.map(w => {
    const fromLabel = v.terminalLabels?.[w.from]?.trim() ?? '';
    const toLabel = v.terminalLabels?.[w.to]?.trim() ?? '';
    return { ...w, id: schemaConnectionId(w), fromLabel: fromLabel || schemaEndpointLabel(w.from), toLabel: toLabel || schemaEndpointLabel(w.to), documented: Boolean(fromLabel && toLabel) };
  });
}
/** Missing fields retain the original 1P+N representation for saved drawings. */
export function schemaCircuitPhases(c: SchemaCircuit): Conductor[] { return c.supply === 'tri' ? ['L1', 'L2', 'L3'] : [c.phase]; }
export function schemaCircuitNeutral(c: SchemaCircuit) { return c.neutralRequired !== false; }
export function schemaCircuitPoles(c: SchemaCircuit) { return `${c.supply === 'tri' ? '3P' : '1P'}${schemaCircuitNeutral(c) ? '+N' : ''}`; }
/** Old saved drawings have one implicit ID0; do not modify their inputs on read. */
export function schemaDifferentials(v: SchemaValues): SchemaDifferential[] {
  return v.differentials ?? [{ id: 'ID0', rating: v.rcdRating, sensitivity: v.rcd, type: v.rcdType, reference: '' }];
}
export function removeSchemaDifferential(v: SchemaValues, id: string): SchemaValues {
  const groups = schemaDifferentials(v);
  if (groups.length <= 1) throw new CalcError('Conservez au moins un différentiel.');
  if (v.circuits.some(c => (c.differentialId ?? 'ID0') === id)) throw new CalcError('Réaffectez les départs avant de supprimer ce différentiel.');
  return { ...v, differentials: groups.filter(g => g.id !== id) };
}
/** Explicit topology, never inferred from intersecting lines. PE bypasses switching devices. */
export function schemaTopology(v: SchemaValues) {
  if (!['mono', 'tri'].includes(v.system)) throw new CalcError('Alimentation invalide.');
  if (v.circuits.length < 1 || v.circuits.length > 12) throw new CalcError('Renseignez de 1 à 12 départs.');
  const wires: SchemaWire[] = [];
  const issues: string[] = [];
  const ids = new Set<string>();
  const groups = schemaDifferentials(v);
  if (groups.length < 1 || groups.length > 6) throw new CalcError('Renseignez de 1 à 6 différentiels.');
  const groupIds = new Set<string>();
  for (const g of groups) {
    if (!/^ID\d+$/.test(g.id) || groupIds.has(g.id)) throw new CalcError('Repères de différentiels invalides ou dupliqués.');
    groupIds.add(g.id);
    if (!Number.isFinite(Number(g.rating)) || Number(g.rating) <= 0 || !Number.isFinite(Number(g.sensitivity)) || Number(g.sensitivity) <= 0 || !['AC', 'A', 'F', 'B'].includes(g.type)) throw new CalcError(`${g.id} : caractéristiques du différentiel invalides.`);
  }
  if (!Number.isFinite(Number(v.general)) || Number(v.general) <= 0) throw new CalcError('Calibre général invalide.');
  const phases: Conductor[] = v.system === 'tri' ? ['L1', 'L2', 'L3'] : ['L1'];
  for (const conductor of [...phases, 'N'] as Conductor[]) {
    wires.push({ from: `source:${conductor}`, to: `Q0:in:${conductor}`, conductor });
    for (const g of groups) wires.push({ from: `Q0:out:${conductor}`, to: `${g.id}:in:${conductor}`, conductor },
      { from: `${g.id}:out:${conductor}`, to: `bus:${g.id}:${conductor}`, conductor });
  }
  wires.push({ from: 'terre:PE', to: 'bus:PE', conductor: 'PE' });
  for (const c of v.circuits) {
    if (!/^Q[1-9]\d*$/.test(c.id) || ids.has(c.id)) throw new CalcError('Repères de départ invalides ou dupliqués.');
    ids.add(c.id);
    const groupId = c.differentialId ?? 'ID0';
    if (!groupIds.has(groupId)) throw new CalcError(`${c.id} : différentiel absent. Réaffectez ce départ.`);
    if (!c.name.trim()) issues.push(`${c.id} : nom du circuit manquant.`);
    if (!Number.isFinite(Number(c.rating)) || Number(c.rating) <= 0 || !Number.isFinite(Number(c.section)) || Number(c.section) <= 0) throw new CalcError(`${c.id} : calibre ou section invalide.`);
    if (!phases.includes(c.phase)) throw new CalcError(`${c.id} : phase indisponible sur cette alimentation.`);
    if (c.supply !== undefined && !['mono', 'tri'].includes(c.supply)) throw new CalcError(`${c.id} : alimentation du départ invalide.`);
    if (c.supply === 'tri' && v.system !== 'tri') throw new CalcError(`${c.id} : départ triphasé incompatible avec une arrivée monophasée.`);
    if (c.supply !== 'tri' && !schemaCircuitNeutral(c)) throw new CalcError(`${c.id} : départ monophasé représenté en phase-neutre uniquement.`);
    if (!schemaCircuitNeutral(c) && c.connected.neutral) throw new CalcError(`${c.id} : neutre raccordé alors que ce départ est déclaré sans neutre.`);
    const links: [boolean, Conductor][] = schemaCircuitPhases(c).map(p => [c.connected.phase, p]);
    if (schemaCircuitNeutral(c)) links.push([c.connected.neutral, 'N']);
    for (const [enabled, conductor] of links) {
      if (enabled) wires.push({ from: `bus:${groupId}:${conductor}`, to: `${c.id}:in:${conductor}`, conductor },
        { from: `${c.id}:out:${conductor}`, to: `charge:${c.id}:${conductor}`, conductor });
      else issues.push(`${c.id} : ${conductor === 'N' ? 'neutre' : `phase ${conductor}`} non raccordé${conductor === 'N' ? '' : 'e'}.`);
    }
    if (c.connected.pe) wires.push({ from: 'bus:PE', to: `charge:${c.id}:PE`, conductor: 'PE' });
    else if (c.peRequired) issues.push(`${c.id} : conducteur de protection requis mais non raccordé.`);
  }
  return { wires, issues, phases, groups };
}
export function schemaReport(v: SchemaValues): ReportBody {
  const t = schemaTopology(v);
  const schedule = schemaWiringSchedule(v);
  const hasLabels = schedule.some(w => v.terminalLabels?.[w.from]?.trim() || v.terminalLabels?.[w.to]?.trim());
  const columns = schemaDrawingColumns(v);
  const floor = inspectSchemaFloor(v);
  const layout = inspectSchemaLayout(v,floor.points);
  return {
    summary: [{ label: 'Départs représentés', value: String(v.circuits.length) }, { label: 'Groupes différentiels', value: String(t.groups.length) }, { label: 'Alimentation', value: v.system === 'mono' ? 'Monophasée · L1 + N + PE' : 'Triphasée · L1 + L2 + L3 + N + PE' }],
    checks: [{ label: 'Raccordements déclarés', status: t.issues.length ? 'warn' : 'info', detail: t.issues.join(' ') || 'Les conducteurs déclarés sont raccordés dans la représentation.' },
      { label: 'Étude électrique', status: 'warn', detail: 'Calibres, sections, différentiel et régime de neutre à vérifier. Ce dessin ne valide ni la coordination ni la conformité.' }, ...(v.floor ? [{label:'Implantation déclarée',status:'warn' as const,detail:[...floor.issues,...layout.issues].join(' ') || 'Positions déclarées, sans validation réglementaire ni métrés de câbles.'}] : [])],
    steps: [{ title: 'Topologie des conducteurs', formula: 'Phase et N : arrivée → Q0 → différentiel affecté → départ → récepteur ; PE : borne de terre → récepteur', detail: 'Les bus de phase et de neutre en aval de chaque différentiel sont distincts. Aucune jonction N–PE n’est créée. Un croisement sans point de jonction ne représente pas une connexion. Décocher un raccordement retire la liaison correspondante.' }, ...(hasLabels ? schedule.map(w => ({ title: `Liaison ${w.id}`, formula: `${w.fromLabel} → ${w.toLabel}`, detail: `${w.documented ? 'Deux repères saisis, non vérifiés.' : 'Repérage incomplet : points logiques pour les valeurs absentes.'} Notice de repérage : ${v.terminalReference?.trim() || 'à renseigner'}. Aucun cheminement, serrage ou raccordement physique validé.` })) : []), ...(v.circuits.some(c => c.drawingColumn !== undefined) ? [{title:'Positions graphiques des départs',formula:v.circuits.map(c => `${c.id} : colonne ${columns[c.id]}`).join(' ; '),detail:'Colonnes symboliques, sans changement de groupe ni de connexion. Aucun métré physique.'}] : []), ...(v.floor ? [{title:'Implantation des récepteurs',formula:`Zone ${v.floor.name || 'à renseigner'} : ${v.floor.width || '?'} × ${v.floor.depth || '?'} m`,detail:`Source : ${v.floor.reference || 'à renseigner'}. ${floor.points.length} point(s) placé(s) sur ${v.floor.points.length}. Origine en haut à gauche ; X vers la droite, Y vers le bas. Aucun trajet de câble déduit.`}, ...floor.points.map(p => ({title:`Point ${p.id} · ${p.circuitId}`,formula:`X = ${p.x} m ; Y = ${p.y} m`,detail:`${p.label}. Association déclarée à un circuit, pas une liaison de câblage physique.`}))] : []), ...schemaLayoutSteps(v,floor.points)],
    table: { head: ['Repère / différentiel', 'Circuit / équipement', 'Conducteurs actifs', 'Calibre', 'Section', 'Référence'], rows: v.circuits.map(c => [`${c.id} / ${c.differentialId ?? 'ID0'}`, `${c.name}${c.equipment ? ` / ${c.equipment}` : ''}`, [...schemaCircuitPhases(c), ...(schemaCircuitNeutral(c) ? ['N'] : [])].join(' + '), `${c.rating} A`, `${c.section} mm²`, c.reference || 'À renseigner']) },
    hypotheses: ['Architecture représentée avec neutre et PE séparés ; PEN et régimes nécessitant un autre raccordement non modélisés.', 'Q0 et les différentiels coupent les conducteurs actifs ; départs en 1P+N, 3P ou 3P+N suivant déclaration. En triphasé, les trois phases sont raccordées ou retirées ensemble. Neutre non dimensionné, charges déséquilibrées et harmoniques à étudier.', ...t.groups.map(g => `Différentiel ${g.id} : ${g.rating} A, ${g.sensitivity} mA, type ${g.type} ; notice : ${g.reference || 'à renseigner'}. Choix de l’utilisateur, sans recommandation automatique.`)],
    limits: ['Schéma pédagogique de distribution : pas un plan d’exécution ni une certification.', 'Les symboles sont simplifiés ; aucune conformité à un catalogue de symboles normalisés n’est revendiquée.', 'Implantation horizontale déclarée : zones rectangulaires, murs sans épaisseur ni ouvertures et cheminements géométriques. Hauteurs, obstacles, passages et câblage physique à valider ; aucune longueur de câble réelle déduite.'],
    references: [v.reference || 'Notices et référentiel du projet à renseigner par l’utilisateur.'],
  };
}
export const schemaDef: CalcDef<SchemaValues> = { kind: 'schema', title: 'Schéma de distribution électrique', description: 'Représentation des conducteurs et des départs.', defaults: DEFAULT_SCHEMA, fields: [], compute: schemaReport };
