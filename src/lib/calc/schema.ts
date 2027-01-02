import { CalcError, type CalcDef, type ReportBody } from './types';

export type Conductor = 'L1' | 'L2' | 'L3' | 'N' | 'PE';
export interface SchemaCircuit {
  id: string; name: string; type: 'Éclairage' | 'Prises' | 'Spécialisé' | 'Équipement';
  rating: string; section: string; phase: 'L1' | 'L2' | 'L3';
  reference: string; equipment: string; peRequired: boolean;
  connected: { phase: boolean; neutral: boolean; pe: boolean };
}
export interface SchemaValues {
  system: 'mono' | 'tri'; general: string; rcd: string; rcdRating: string;
  rcdType: string; reference: string; circuits: SchemaCircuit[];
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
/** Explicit topology, never inferred from intersecting lines. PE bypasses switching devices. */
export function schemaTopology(v: SchemaValues) {
  if (!['mono', 'tri'].includes(v.system)) throw new CalcError('Alimentation invalide.');
  if (v.circuits.length < 1 || v.circuits.length > 12) throw new CalcError('Renseignez de 1 à 12 départs.');
  const wires: SchemaWire[] = [];
  const issues: string[] = [];
  const ids = new Set<string>();
  const phases: Conductor[] = v.system === 'tri' ? ['L1', 'L2', 'L3'] : ['L1'];
  for (const conductor of [...phases, 'N'] as Conductor[]) {
    wires.push({ from: `source:${conductor}`, to: `Q0:in:${conductor}`, conductor },
      { from: `Q0:out:${conductor}`, to: `ID0:in:${conductor}`, conductor },
      { from: `ID0:out:${conductor}`, to: `bus:${conductor}`, conductor });
  }
  wires.push({ from: 'terre:PE', to: 'bus:PE', conductor: 'PE' });
  for (const c of v.circuits) {
    if (!/^Q[1-9]\d*$/.test(c.id) || ids.has(c.id)) throw new CalcError('Repères de départ invalides ou dupliqués.');
    ids.add(c.id);
    if (!c.name.trim()) issues.push(`${c.id} : nom du circuit manquant.`);
    if (!Number.isFinite(Number(c.rating)) || Number(c.rating) <= 0 || !Number.isFinite(Number(c.section)) || Number(c.section) <= 0) throw new CalcError(`${c.id} : calibre ou section invalide.`);
    if (!phases.includes(c.phase)) throw new CalcError(`${c.id} : phase indisponible sur cette alimentation.`);
    for (const [enabled, conductor] of [[c.connected.phase, c.phase], [c.connected.neutral, 'N']] as [boolean, Conductor][]) {
      if (enabled) wires.push({ from: `bus:${conductor}`, to: `${c.id}:in:${conductor}`, conductor },
        { from: `${c.id}:out:${conductor}`, to: `charge:${c.id}:${conductor}`, conductor });
      else issues.push(`${c.id} : ${conductor === 'N' ? 'neutre' : 'phase'} non raccordé${conductor === 'N' ? '' : 'e'}.`);
    }
    if (c.connected.pe) wires.push({ from: 'bus:PE', to: `charge:${c.id}:PE`, conductor: 'PE' });
    else if (c.peRequired) issues.push(`${c.id} : conducteur de protection requis mais non raccordé.`);
  }
  return { wires, issues, phases };
}
export function schemaReport(v: SchemaValues): ReportBody {
  const t = schemaTopology(v);
  return {
    summary: [{ label: 'Départs représentés', value: String(v.circuits.length) }, { label: 'Alimentation', value: v.system === 'mono' ? 'Monophasée · L1 + N + PE' : 'Triphasée · L1 + L2 + L3 + N + PE' }],
    checks: [{ label: 'Raccordements déclarés', status: t.issues.length ? 'warn' : 'info', detail: t.issues.join(' ') || 'Les conducteurs déclarés sont raccordés dans la représentation.' },
      { label: 'Étude électrique', status: 'warn', detail: 'Calibres, sections, différentiel et régime de neutre à vérifier. Ce dessin ne valide ni la coordination ni la conformité.' }],
    steps: [{ title: 'Topologie des conducteurs', formula: 'Phase et N : arrivée → Q0 → ID0 → départ → récepteur ; PE : borne de terre → récepteur', detail: 'Aucune jonction N–PE n’est créée. Un croisement sans point de jonction ne représente pas une connexion. Décocher un raccordement retire la liaison correspondante.' }],
    table: { head: ['Repère', 'Circuit / équipement', 'Phase', 'Calibre', 'Section', 'Référence'], rows: v.circuits.map(c => [c.id, `${c.name}${c.equipment ? ` / ${c.equipment}` : ''}`, c.phase, `${c.rating} A`, `${c.section} mm²`, c.reference || 'À renseigner']) },
    hypotheses: ['Architecture représentée avec neutre et PE séparés ; PEN et régimes nécessitant un autre raccordement non modélisés.', 'Q0 et ID0 coupent les conducteurs actifs ; départs représentés en 1P+N.', `Différentiel ID0 : ${v.rcdRating} A, ${v.rcd} mA, type ${v.rcdType}, choisis par l’utilisateur, sans recommandation automatique.`],
    limits: ['Schéma pédagogique de distribution : pas un plan d’exécution ni une certification.', 'Les symboles sont simplifiés ; aucune conformité à un catalogue de symboles normalisés n’est revendiquée.', 'Commande industrielle, implantation et édition libre de composants à traiter dans des lots ultérieurs.'],
    references: [v.reference || 'Notices et référentiel du projet à renseigner par l’utilisateur.'],
  };
}
export const schemaDef: CalcDef<SchemaValues> = { kind: 'schema', title: 'Schéma de distribution électrique', description: 'Représentation des conducteurs et des départs.', defaults: DEFAULT_SCHEMA, fields: [], compute: schemaReport };
