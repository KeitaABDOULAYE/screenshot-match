import type { GeneratorInput } from '@/lib/generator-input';
import { EMPTY_QUOTE, quoteTotals, type QuoteValues, type QuoteLine } from './devis';
import { generateInstallation } from './generator';
import { generatorSchemaProposal } from './generator-schema';
import { generatorCoffretProposal } from './generator-coffret';
import { generatorCableTakeoff } from './generator-takeoff';
import { schemaCircuitPoles } from './schema';
import { generatorCableComposition } from './generator-composition';

export interface GeneratorQuoteProposal { values: QuoteValues | null; issues: string[] }
/** Route lengths are one cable run per departure, not metres of individual conductors or per receiver. */
export function generatorQuoteProposal(v: GeneratorInput): GeneratorQuoteProposal {
  const g = generateInstallation(v);
  const schema = generatorSchemaProposal(v);
  const coffret = generatorCoffretProposal(v);
  const issues: string[] = [];
  const lines: QuoteLine[] = [];
  const b = v.budget;
  if (b && (new Set(b.prices.map(p => p.key)).size !== b.prices.length || new Set(b.extras.map(e => e.id)).size !== b.extras.length))
    return { values: null, issues: ['Prix ou articles complémentaires dupliqués : corrigez les identifiants avant de chiffrer. Aucun montant arbitrairement retenu.'] };
  for (const c of g.circuits) {
    lines.push({ id: `equipment:${c.equipmentId}`, designation: `${c.room} · ${c.name}`, unit: 'u', quantity: c.quantity, unitPrice: c.price });
    if (c.sizing.status === 'sized' && c.cable?.length != null) {
      const takeoff = generatorCableTakeoff(c);
      if (takeoff.status === 'pending') issues.push(`${c.id} : câble non repris, ${takeoff.detail}`);
      else {
        const composition = generatorCableComposition(c, c.sizing.result);
        lines.push({ id: `cable:${c.equipmentId}`, designation: `${c.id} · ${takeoff.designation} · calcul ${c.sizing.result.section} mm² ${c.cable.material === 'cu' ? 'cuivre' : 'aluminium'} · PE proposé ${c.sizing.result.pe} mm² · ${composition.designation}`, unit: 'm', quantity: takeoff.quantity, unitPrice: takeoff.unitPrice });
        issues.push(`${c.id} : ${composition.detail}`);
        if (c.cablePurchase) issues.push(`${c.id} : ${takeoff.detail}`);
      }
    } else issues.push(`${c.id} : câble non repris, pré-dimensionnement à compléter ou hors domaine.`);
  }
  if (schema.values) {
    const s = schema.values;
    lines.push({ id: 'general', designation: `Q0 · Disjoncteur général · ${s.general} A déclaré · ${v.distribution!.reference}`, unit: 'u', quantity: 1, unitPrice: null });
    for (const d of s.differentials ?? []) lines.push({ id: `diff:${d.id}`, designation: `${d.id} · Différentiel ${d.rating} A / ${d.sensitivity} mA · type ${d.type} · ${d.reference}`, unit: 'u', quantity: 1, unitPrice: null });
    for (const [i, c] of s.circuits.entries()) lines.push({ id: `protection:${v.equipment[i]!.id}`, designation: `${c.id} · Disjoncteur de départ · ${c.rating} A indicatif · ${schemaCircuitPoles(c)} · ${c.name} · courbe et pouvoir de coupure à préciser`, unit: 'u', quantity: 1, unitPrice: null });
  } else issues.push('Protections non reprises : le schéma prévisionnel n’est pas préparé. Ajoutez les appareils après étude.');
  if (coffret.values) {
    const c = coffret.values;
    lines.push({ id: 'enclosure', designation: `Enveloppe seule · ${c.enclosure} · ${c.rows} rangée(s) × ${c.perRow} modules · ${v.coffret!.reference}`, unit: 'u', quantity: 1, unitPrice: null });
    issues.push(...coffret.issues);
  } else issues.push('Enveloppe non reprise : le coffret proposé n’est pas préparé.', ...coffret.issues);
  if (b) {
    for (const p of b.prices) {
      const line = lines.find(l => l.id === p.key);
      if (!line || !['general', 'enclosure'].includes(p.key) && !p.key.startsWith('diff:') && !p.key.startsWith('protection:')) {
        issues.push(`Prix ${p.key} non repris : appareil absent du quantitatif ou clé non prise en charge.`);
        continue;
      }
      line.unitPrice = p.price;
      if (p.price !== null) issues.push(`Source du prix ${line.designation} : ${p.reference || 'à préciser'}.`);
    }
    for (const e of b.extras) {
      lines.push({ id: `extra:${e.id}`, designation: e.designation, unit: e.unit, quantity: e.quantity, unitPrice: e.price });
      issues.push(`Complément ${e.designation || 'à nommer'} : source ${e.reference || 'à préciser'} ; ${e.coffretRef !== undefined ? `${e.coffretRef} ${coffret.values?.devices.some(d => d.id === e.coffretRef) ? 'implanté au coffret' : 'non implanté : coffret à compléter'} ; implantation seule, aucune connexion ajoutée au schéma` : 'article à étudier, non ajouté automatiquement aux schémas/coffrets'}.`);
    }
  }
  issues.push('Quantitatif prévisionnel : métré simple = un parcours par départ, sans multiplication par le nombre de récepteurs. Métré documenté = (parcours + surplus d’achat par câble) × nombre de câbles identiques déclaré ; ne modifie pas le dimensionnement électrique. Composition des câbles, neutre/PE, métrés, chutes, accessoires, borniers, peignes, terre, commandes et autres matériels à vérifier et compléter.');
  if (!lines.length) return { values: null, issues: ['Ajoutez au moins un équipement avant de préparer le devis.', ...issues] };
  if (lines.length > 200) return { values: null, issues: ['Le quantitatif dépasse les 200 lignes du devis ; aucun article n’a été supprimé. Scindez l’étude en plusieurs propositions.', ...issues] };
  const values: QuoteValues = { ...EMPTY_QUOTE, lines, labor: b?.labor ?? null, fees: b?.fees ?? null, observations: `Source : générateur d’installation · ${v.building}.\n${issues.join('\n')}\n${b?.observations ? `Observations du chiffrage : ${b.observations}\n` : ''}Prix fournisseurs, main-d’œuvre, frais et conditions commerciales à vérifier et compléter. Aucun budget complet ni validation technique automatique.` };
  quoteTotals(values);
  return { values, issues };
}
