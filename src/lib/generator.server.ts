import { generatorReport } from "@/lib/calc/generator";
import type { GeneratorInput } from "@/lib/generator-input";
import { generatorSchemaProposal } from '@/lib/calc/generator-schema';
import { schemaReport, schemaCircuitPhases, schemaCircuitNeutral } from '@/lib/calc/schema';
import { generatorCoffretProposal } from '@/lib/calc/generator-coffret';
import { coffretReport } from '@/lib/calc/coffret';
import { generatorQuoteProposal } from '@/lib/calc/generator-quote';
import { money, quoteTotals } from '@/lib/calc/devis';

/** Called with a server-verified database right, never a client entitlement. */
export function generatorForAccess(isPro: unknown, input: GeneratorInput) {
  if (isPro !== true) return { allowed: false as const };
  const schema = generatorSchemaProposal(input);
  const coffret = generatorCoffretProposal(input);
  const report = generatorReport(input);
  const quote = generatorQuoteProposal(input);
  const quoteTotal = quote.values ? quoteTotals(quote.values) : null;
  const drawingReport = schema.values ? schemaReport(schema.values) : null;
  const enclosureReport = coffret.values ? coffretReport(coffret.values) : null;
  return { allowed: true as const, schema, coffret, quote, report: { title: "Proposition d’installation · premier lot", inputs: [
    { label: "Bâtiment", value: input.building },
    { label: "Alimentation", value: `${input.system === 'mono' ? 'Monophasé' : 'Triphasé'} · ${input.voltage ?? 'à préciser'} V` },
    { label: "Surface totale", value: input.surface === null ? 'À préciser' : `${input.surface} m²` },
    { label: "Niveaux", value: input.levels === null ? 'À préciser' : String(input.levels) },
  ], ...report,
    summary: [...report.summary, { label: 'Quantitatif prévisionnel', value: quote.values && quoteTotal ? `${quote.values.lines.length} article(s) · ${money(quoteTotal.total)} · ${quoteTotal.complete ? 'articles listés chiffrés' : 'chiffrage incomplet'}` : 'Non préparé' }, { label: 'Schéma prévisionnel', value: schema.values ? `${schema.values.circuits.length} départ(s) · à vérifier` : 'Non préparé · données ou domaine à vérifier' }, ...(enclosureReport?.summary.map(s => ({ label: `Coffret · ${s.label}`, value: s.value })) ?? [])],
    checks: [{ label: 'Budget prévisionnel', status: 'warn' as const, detail: quote.issues.join(' ') + (quoteTotal?.complete ? ' Articles et forfaits listés chiffrés ; exhaustivité technique et commerciale à vérifier dans le devis.' : ` Chiffrage incomplet : ${quoteTotal?.missing.join(' ; ') ?? 'quantitatif non préparé'}.`) }, ...report.checks.filter(c => c.label !== 'Budget').map(c => c.label === 'Câbles, protections et coffret' ? { ...c, detail: c.detail.replace('Coffret et largeurs non générés.', 'Coffret proposé uniquement avec capacité, réserve et largeurs documentées ; contrôle géométrique, sans validation électrique.') } : c), { label: 'Schéma prévisionnel', status: 'warn' as const, detail: schema.values ? 'Distribution préparée avec vos différentiels et affectations ; calibres de départ indicatifs issus des câbles. Coordination, neutre, PE, équilibrage et conformité à vérifier.' : schema.issues.join(' ') }, { label: 'Coffret proposé', status: 'warn' as const, detail: coffret.values ? coffret.issues.join(' ') || 'Appareils placés avec les largeurs saisies ; contrôle géométrique seulement. Accessoires, dissipation et prescriptions fabricant à vérifier.' : coffret.issues.join(' ') }, ...(enclosureReport?.checks.map(c => ({ ...c, label: `Coffret · ${c.label}` })) ?? [])],
    steps: [...report.steps, ...(quoteTotal ? [{ title: 'Chiffrage des articles et forfaits', formula: 'Total = Σ arrondi(quantité × prix unitaire) + arrondi(main-d’œuvre) + arrondi(frais)', detail: `${money(quoteTotal.total)} de montants renseignés. ${quoteTotal.complete ? 'Articles listés chiffrés ; exhaustivité technique à vérifier.' : `À compléter : ${quoteTotal.missing.join(' ; ')}.`} Aucun prix ni taxe inventé ; matériels non repris et sources dans les observations du devis.` }] : []), ...(drawingReport?.steps ?? []), ...(schema.values ? [
      { title: 'Q0 · choix déclaré', formula: `Calibre général = ${schema.values.general} A`, detail: `Référentiel : ${schema.values.reference}. Protection générale déclarée ; adéquation à l’installation à vérifier.` },
      ...schema.values.differentials!.map(group => ({ title: `Différentiel ${group.id} · choix déclaré`, formula: `${group.rating} A / ${group.sensitivity} mA · type ${group.type}`, detail: `Notice : ${group.reference}. Affectation : ${schema.values!.circuits.filter(c => c.differentialId === group.id).map(c => `${c.id} (${c.name})`).join(', ') || 'Aucun départ'}.` })),
      ...schema.values.circuits.map((c, i) => ({ title: `Distribution C${i + 1} → ${c.id}`, formula: `${[...schemaCircuitPhases(c), ...(schemaCircuitNeutral(c) ? ['N'] : [])].join(' + ')} → ${c.differentialId} → ${c.id} ; PE indépendant`, detail: `${c.name} ; calibre indicatif ${c.rating} A ; section proposée ${c.section} mm² ; ${c.equipment}. Valeurs prévisionnelles à vérifier.` })),
    ] : []), ...(enclosureReport?.steps.map(s => ({ ...s, title: `Coffret · ${s.title}` })) ?? []), ...(coffret.values ? coffret.values.devices.map(d => ({ title: `Implantation ${d.id}`, formula: `Rangée ${d.row} · premier module ${d.start} · largeur ${d.modules} modules`, detail: `${d.name} ; notice : ${d.reference} ; ${d.characteristics}.` })) : [])],
    hypotheses: [...report.hypotheses, ...(enclosureReport?.hypotheses ?? [])],
    limits: [...report.limits.filter(l => !l.startsWith('Pas de schéma unifilaire')), 'Schéma du générateur limité à 12 départs 1P+N, 3P ou 3P+N, sur alimentation adaptée, TT/TN-S. Trois phases par récepteur triphasé, présence du neutre explicitement déclarée. Pas de dimensionnement du neutre, de démarrage ni d’équilibrage réel ; les anciens départs mono sont conservés.', 'Le PE est représenté par prudence pour chaque départ ; classe du matériel et besoin réel à vérifier. Les courants des différentiels et Q0 sont déclarés, sans validation automatique de leur adéquation.', 'Coffret : Q0, différentiels, départs et accessoires modulaires explicitement déclarés dans le chiffrage, avec largeurs documentées. Implantation seule : aucune connexion ni sélection automatique. Autres matériels, borniers, peignes, parafoudre et commandes à étudier.', ...(enclosureReport?.limits ?? [])],
    references: [...report.references, ...(input.coffret?.reference ? [`Notice du coffret déclarée : ${input.coffret.reference}`] : [])],
  } };
}
