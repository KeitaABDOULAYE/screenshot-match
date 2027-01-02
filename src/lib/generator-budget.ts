import type { GeneratorInput } from './generator-input';

/** Stable source keys, not visual indices, bind prices to declared devices. */
export function generatorBudgetTargets(v: GeneratorInput) {
  return [
    ...(v.distribution ? [{ key: 'general', label: 'Q0 · Disjoncteur général' }, ...v.distribution.differentials.map(d => ({ key: `diff:${d.id}`, label: `${d.id} · Différentiel` })), ...v.equipment.map((e, i) => ({ key: `protection:${e.id}`, label: `Q${i + 1} · Protection de ${e.name || 'départ à nommer'}` }))] : []),
    ...(v.coffret ? [{ key: 'enclosure', label: 'Enveloppe seule du coffret' }] : []),
  ];
}
