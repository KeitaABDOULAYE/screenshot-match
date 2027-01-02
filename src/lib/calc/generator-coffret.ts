import type { GeneratorInput } from '@/lib/generator-input';
import { autoArrange, inspectCoffret, type CoffretValues } from './coffret';
import { schemaCircuitPoles } from './schema';
import { generatorSchemaProposal } from './generator-schema';
import { CalcError } from './types';

export interface GeneratorCoffretProposal { values: CoffretValues | null; issues: string[] }
/** Stable source keys prevent a deleted/reordered equipment group inheriting another group's width. */
export function generatorCoffretTargets(v: GeneratorInput) {
  return [
    { key: 'general', id: 'Q0', name: 'Disjoncteur général' },
    ...(v.distribution?.differentials ?? []).map(g => ({ key: `diff:${g.id}`, id: g.id, name: 'Dispositif différentiel' })),
    ...v.equipment.map((e, i) => ({ key: `equipment:${e.id}`, id: `Q${i + 1}`, name: e.name || `Départ C${i + 1}` })),
    ...(v.budget?.extras ?? []).filter(e => e.coffretRef !== undefined).map(e => ({ key: `extra:${e.id}`, id: e.coffretRef!, name: e.designation || 'Accessoire à nommer' })),
  ];
}
export function generatorCoffretProposal(v: GeneratorInput): GeneratorCoffretProposal {
  const c = v.coffret;
  if (!c) return { values: null, issues: ['Renseignez le coffret, sa capacité, la réserve choisie et les largeurs documentées des appareils.'] };
  const schema = generatorSchemaProposal(v);
  if (!schema.values) return { values: null, issues: ['Le schéma prévisionnel doit être préparé avant le coffret.', ...schema.issues] };
  const targets = generatorCoffretTargets(v);
  const issues: string[] = [];
  const extras = (v.budget?.extras ?? []).filter(e => e.coffretRef !== undefined);
  if (new Set(extras.map(e => e.id)).size !== extras.length) issues.push('Identifiants des accessoires dupliqués : corrigez les articles du devis.');
  if (new Set(targets.map(t => t.id)).size !== targets.length) issues.push('Repères d’implantation dupliqués : chaque accessoire doit avoir son propre repère X.');
  for (const e of extras) {
    if (!/^X[1-9]\d*$/.test(e.coffretRef!)) issues.push('Accessoire : renseignez un repère X suivi d’un entier positif (X1, X2…).');
    if (e.quantity !== 1 || e.unit !== 'u') issues.push(`${e.coffretRef} : implantation limitée à un appareil par article (quantité 1, unité u). Scindez les articles pour plusieurs positions ; aucun changement automatique de quantité.`);
    if (!e.designation.trim() || !e.reference.trim()) issues.push(`${e.coffretRef} : désignation et notice de l’accessoire à renseigner dans le chiffrage.`);
  }
  if (c.enclosure === null || c.rows === null || c.perRow === null || c.reserve === null || !c.reference) issues.push('Type, rangées, modules par rangée, réserve et notice du coffret à renseigner.');
  const byKey = new Map(c.devices.map(d => [d.key, d]));
  if (byKey.size !== c.devices.length) issues.push('Données de largeur dupliquées : actualisez la liste des appareils.');
  if (c.devices.some(d => !targets.some(t => t.key === d.key))) issues.push('Des appareils ont été retirés de la distribution : actualisez la liste des largeurs.');
  for (const t of targets) {
    const d = byKey.get(t.key);
    if (!d || d.modules === null || !d.reference) issues.push(`${t.id} · ${t.name} : largeur en modules et notice à renseigner.`);
  }
  if (issues.length || c.enclosure === null || c.rows === null || c.perRow === null || c.reserve === null) return { values: null, issues };
  const s = schema.values;
  const values: CoffretValues = { enclosure: c.enclosure, rows: c.rows, perRow: c.perRow, reserve: c.reserve, devices: targets.map(t => {
    const d = byKey.get(t.key)!;
    const group = s.differentials?.find(g => g.id === t.id);
    const circuit = s.circuits.find(x => x.id === t.id);
    const extra = extras.find(e => `extra:${e.id}` === t.key);
    return { id: t.id, name: t.name, modules: d.modules!, reference: d.reference, row: 1, start: 1,
      characteristics: extra ? `Accessoire déclaré · notice ${extra.reference} · implantation seule, sans connexion générée` : t.id === 'Q0' ? `${s.general} A · choix déclaré` : group ? `${group.rating} A / ${group.sensitivity} mA · type ${group.type}` : `${circuit!.rating} A indicatif · ${circuit!.section} mm² · ${circuit!.differentialId}${circuit!.supply === 'tri' ? ` · ${schemaCircuitPoles(circuit!)}` : ''}` };
  }) };
  try {
    const arranged = autoArrange(values);
    const inspection = inspectCoffret(arranged);
    return { values: arranged, issues: inspection.reserveMet ? [] : ['Réserve demandée non disponible : augmentez la capacité ou révisez votre implantation. La vue reste géométrique, sans validation de conformité.'] };
  } catch (error) {
    if (!(error instanceof CalcError)) throw error;
    return { values: null, issues: [error.message] };
  }
}