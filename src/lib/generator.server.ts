import { generatorReport } from "@/lib/calc/generator";
import type { GeneratorInput } from "@/lib/generator-input";
import { generatorSchemaProposal } from '@/lib/calc/generator-schema';
import { schemaReport } from '@/lib/calc/schema';

/** Called with a server-verified database right, never a client entitlement. */
export function generatorForAccess(isPro: unknown, input: GeneratorInput) {
  if (isPro !== true) return { allowed: false as const };
  const schema = generatorSchemaProposal(input);
  const report = generatorReport(input);
  const drawingReport = schema.values ? schemaReport(schema.values) : null;
  return { allowed: true as const, schema, report: { title: "Proposition d’installation · premier lot", inputs: [
    { label: "Bâtiment", value: input.building },
    { label: "Alimentation", value: `${input.system === 'mono' ? 'Monophasé' : 'Triphasé'} · ${input.voltage ?? 'à préciser'} V` },
    { label: "Surface totale", value: input.surface === null ? 'À préciser' : `${input.surface} m²` },
    { label: "Niveaux", value: input.levels === null ? 'À préciser' : String(input.levels) },
  ], ...report,
    summary: [...report.summary, { label: 'Schéma prévisionnel', value: schema.values ? `${schema.values.circuits.length} départ(s) · à vérifier` : 'Non préparé · données ou domaine à vérifier' }],
    checks: [...report.checks, { label: 'Schéma prévisionnel', status: 'warn' as const, detail: schema.values ? 'Distribution préparée avec vos différentiels et affectations ; calibres de départ indicatifs issus des câbles. Coordination, neutre, PE, équilibrage et conformité à vérifier.' : schema.issues.join(' ') }],
    steps: [...report.steps, ...(drawingReport?.steps ?? []), ...(schema.values ? [
      { title: 'Q0 · choix déclaré', formula: `Calibre général = ${schema.values.general} A`, detail: `Référentiel : ${schema.values.reference}. Protection générale déclarée ; adéquation à l’installation à vérifier.` },
      ...schema.values.differentials!.map(group => ({ title: `Différentiel ${group.id} · choix déclaré`, formula: `${group.rating} A / ${group.sensitivity} mA · type ${group.type}`, detail: `Notice : ${group.reference}. Affectation : ${schema.values!.circuits.filter(c => c.differentialId === group.id).map(c => `${c.id} (${c.name})`).join(', ') || 'Aucun départ'}.` })),
      ...schema.values.circuits.map((c, i) => ({ title: `Distribution C${i + 1} → ${c.id}`, formula: `${c.phase} + N → ${c.differentialId} → ${c.id} ; PE indépendant`, detail: `${c.name} ; calibre indicatif ${c.rating} A ; section proposée ${c.section} mm² ; ${c.equipment}. Valeurs prévisionnelles à vérifier.` })),
    ] : [])],
    limits: [...report.limits.filter(l => !l.startsWith('Pas de schéma unifilaire')), 'Schéma du générateur limité à 12 départs monophasés 1P+N, sur alimentation mono ou tri, TT/TN-S. Les récepteurs triphasés ne sont pas convertis en départ monophasé. Coffret non généré.', 'Le PE est représenté par prudence pour chaque départ ; classe du matériel et besoin réel à vérifier. Les courants des différentiels et Q0 sont déclarés, sans validation automatique de leur adéquation.'],
  } };
}
