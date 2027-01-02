import type { GeneratorInput } from '@/lib/generator-input';
import { generateInstallation } from './generator';
import { schemaTopology, type SchemaValues } from './schema';
import { RATINGS } from './tables';

export interface GeneratorSchemaProposal { values: SchemaValues | null; issues: string[] }
/** Mapping to the existing 1P+N drawing only, never silently omitting departures or choosing devices. */
export function generatorSchemaProposal(v: GeneratorInput): GeneratorSchemaProposal {
  const g = generateInstallation(v);
  const d = v.distribution;
  const issues: string[] = [];
  if (!d) return { values: null, issues: ['Renseignez la distribution : Q0, différentiels, notices et affectations des départs.'] };
  if (!g.circuits.length || g.circuits.length > 12) issues.push('Le dessin existant représente de 1 à 12 départs ; aucun départ ne sera supprimé automatiquement.');
  if (!['TT', 'TN-S'].includes(v.earthing)) issues.push('Schéma limité à TT/TN-S avec N et PE distincts.');
  if (d.general === null || !RATINGS.includes(d.general)) issues.push('Calibre normalisé de Q0 à renseigner (jusqu’à 125 A).');
  if (!d.reference) issues.push('Notice et référentiel de la distribution à renseigner.');
  const ids = new Set<string>();
  for (const group of d.differentials) {
    if (ids.has(group.id)) issues.push(`Repère ${group.id} dupliqué.`);
    ids.add(group.id);
    if (group.rating === null || !RATINGS.includes(group.rating) || group.sensitivity === null || ![30, 100, 300, 500].includes(group.sensitivity) || group.type === null || !group.reference)
      issues.push(`${group.id} : courant assigné, sensibilité, type et notice à renseigner dans le domaine de l’éditeur existant.`);
  }
  for (const c of g.circuits) {
    if (c.supply === 'tri') issues.push(`${c.id} : récepteur triphasé non représentable par les départs 1P+N actuels ; étude distincte nécessaire.`);
    if (c.sizing.status !== 'sized') issues.push(`${c.id} : câble non pré-dimensionné ; ${c.sizing.detail}`);
    else if (c.sizing.result.In > 125) issues.push(`${c.id} : calibre supérieur à 125 A, hors de l’éditeur existant.`);
    if (!c.distribution?.differentialId || !ids.has(c.distribution.differentialId)) issues.push(`${c.id} : affectez un différentiel existant.`);
    if (v.system === 'tri' && !c.distribution?.phase) issues.push(`${c.id} : choisissez la phase du départ monophasé ; aucun équilibrage automatique.`);
    if (v.system === 'mono' && c.distribution?.phase && c.distribution.phase !== 'L1') issues.push(`${c.id} : seule L1 est disponible en monophasé.`);
  }
  if (issues.length) return { values: null, issues };
  const first = d.differentials[0]!;
  const values: SchemaValues = {
    system: v.system, general: String(d.general), reference: `Proposition générateur · ${v.earthing} · ${d.reference}`.slice(0, 200),
    rcd: String(first.sensitivity), rcdRating: String(first.rating), rcdType: first.type!,
    differentials: d.differentials.map(group => ({ id: group.id, rating: String(group.rating), sensitivity: String(group.sensitivity), type: group.type!, reference: group.reference })),
    circuits: g.circuits.map((c, i) => {
      if (c.sizing.status !== 'sized') throw new Error('Départ non pré-dimensionné.');
      return { id: `Q${i + 1}`, name: c.name, type: c.type, rating: String(c.sizing.result.In), section: String(c.sizing.result.section),
        phase: v.system === 'mono' ? 'L1' : c.distribution!.phase!, differentialId: c.distribution!.differentialId,
        reference: `C${i + 1} · ${c.cable?.reference ?? ''}`.slice(0, 160), equipment: `${c.room} · ${c.quantity} × ${c.name}`,
        peRequired: true, connected: { phase: true, neutral: true, pe: true } };
    }),
  };
  schemaTopology(values);
  return { values, issues: [] };
}