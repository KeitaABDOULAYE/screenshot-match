import type { GeneratorInput } from '@/lib/generator-input';
import type { CableResult } from './cable';
import { fmt } from './types';

/** Declared product composition only: no neutral sizing, PE omission approval or recalculation. */
export function generatorCableComposition(e: GeneratorInput['equipment'][number], sizing?: CableResult) {
  const c = e.cablePurchase?.composition;
  if (!c) return { status: 'pending' as const, designation: 'composition à renseigner', detail: 'Composition non déclarée ; anciens métrés conservés, sans nombre de conducteurs implicite.' };
  const issues: string[] = [];
  if (c.phases === null || c.total === null || c.neutral === null || c.pe === null || c.phaseSection === null || c.neutral && c.neutralSection === null || c.pe && c.peSection === null)
    return { status: 'pending' as const, designation: 'composition incomplète', detail: 'Composition à compléter : phases, nombre total, présence distincte de N et PE et sections des conducteurs présents.' };
  const expected = e.supply === 'mono' ? 1 : 3;
  if (c.phases !== expected) issues.push(`Nombre de phases déclaré incompatible avec le récepteur ${e.supply === 'mono' ? 'monophasé (1)' : 'triphasé (3)'}.`);
  const total = c.phases + Number(c.neutral) + Number(c.pe);
  if (c.total !== total) issues.push(`Nombre total incohérent : ${c.total} déclaré(s), ${total} selon phases + N + PE.`);
  if (e.supply === 'mono' && !c.neutral) issues.push('Neutre absent : le départ monophasé du générateur suppose une alimentation phase-neutre.');
  if (!c.neutral && c.neutralSection !== null) issues.push('Section N renseignée alors que N est déclaré absent.');
  if (!c.pe && c.peSection !== null) issues.push('Section PE renseignée alors que PE est déclaré absent.');
  if (sizing && c.phaseSection !== sizing.section) issues.push(`Section de phase déclarée différente du pré-dimensionnement (${fmt(sizing.section, 1)} mm²) : recalcul et étude nécessaires.`);
  if (sizing && c.pe && c.peSection !== null && c.peSection < sizing.pe) issues.push(`Section PE inférieure à la proposition (${fmt(sizing.pe, 1)} mm², même métal).`);
  const designation = `${c.total} conducteurs déclarés : ${c.phases} phase(s) × ${fmt(c.phaseSection, 1)} mm² ; N ${c.neutral ? `${fmt(c.neutralSection!, 1)} mm²` : 'absent'} ; PE ${c.pe ? `${fmt(c.peSection!, 1)} mm²` : 'absent'}`;
  return { status: issues.length ? 'warn' as const : 'declared' as const, designation,
    detail: `${designation}. ${issues.join(' ')} Déclaration fabricant à vérifier, sans validation de conformité. N non dimensionné ; harmoniques et charge du neutre non étudiées. ${!c.pe ? 'PE absent du produit : conducteur séparé et classe du matériel à étudier, aucune dispense accordée.' : 'PE supposé de même métal que les phases.'} Aucun changement des sections calculées, du schéma ni du métré.` };
}