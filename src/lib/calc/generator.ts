import { generatorInputSchema, EMPTY_GENERATOR, type GeneratorInput } from "@/lib/generator-input";
import { powerBalance, type BalanceResult, type Receiver } from "./power-balance";
import { loadCurrent, sizeCable, type CableResult } from './cable';
import { MATERIAL_LABELS, METHOD_LABELS, REF_52 } from './tables';
import { generatorCableTakeoff } from './generator-takeoff';
import { generatorCableComposition } from './generator-composition';
import { CalcError, fmt, type CalcDef, type ReportBody } from "./types";

type DepartureSizing = { status: 'pending' | 'blocked'; detail: string } | { status: 'sized'; current: number; voltage: number; result: CableResult; detail: string };
/** Uses full installed load, never the installation diversity factor, for each working departure. */
function sizeDeparture(v: GeneratorInput, e: GeneratorInput['equipment'][number]): DepartureSizing {
  const c = e.cable;
  if (!c) return { status: 'pending', detail: 'Conditions de pose non renseignées.' };
  const missing = [
    [c.length, 'longueur'], [c.material, 'matériau'], [c.insulation, 'isolant'], [c.method, 'mode de pose'],
    [c.ambient, 'température'], [c.grouped, 'groupement'], [c.maxDropPct, 'chute admise'],
    [v.voltage, 'tension'], [e.power, 'puissance'], [e.cosphi, 'cos φ'],
  ].filter(([value]) => value === null).map(([, label]) => label);
  if (!c.reference.trim()) missing.push('référence des données de pose');
  if (missing.length || c.length === null || c.material === null || c.insulation === null || c.method === null || c.ambient === null || c.grouped === null || c.maxDropPct === null || v.voltage === null || e.power === null || e.cosphi === null)
    return { status: 'pending', detail: `À compléter : ${missing.join(', ')}.` };
  if (v.earthing === 'TN-C' || v.earthing === 'IT' || v.earthing === 'À préciser')
    return { status: 'blocked', detail: 'Régime de terre à préciser ou hors du domaine TT/TN-S de cette proposition ; étude spécifique nécessaire.' };
  const voltage = v.system === 'tri' && e.supply === 'mono' ? v.voltage / Math.sqrt(3) : v.voltage;
  const current = loadCurrent(e.supply, voltage, e.power * e.quantity, e.cosphi);
  try {
    const result = sizeCable({ system: e.supply, voltage, current, cosphi: e.cosphi, material: c.material, insulation: c.insulation, method: c.method, ambient: c.ambient, grouped: c.grouped, length: c.length, maxDropPct: c.maxDropPct });
    return { status: 'sized', current, voltage, result, detail: `Ib = ${fmt(current)} A ; In indicatif = ${fmt(result.In, 0)} A ; S = ${fmt(result.section, 1)} mm² ${MATERIAL_LABELS[c.material]} ; Iz = ${fmt(result.iz)} A ; ΔU = ${fmt(result.pct)} % ≤ ${fmt(c.maxDropPct)} % ; PE = ${fmt(result.pe, 1)} mm² (même métal).` };
  } catch (error) {
    if (!(error instanceof CalcError)) throw error;
    return { status: 'blocked', detail: error.message };
  }
}

/** One working departure per declared equipment group. Not a regulatory circuit allocation. */
export function generateInstallation(raw: GeneratorInput) {
  const parsed = generatorInputSchema.safeParse(raw);
  if (!parsed.success) throw new CalcError("Vérifiez les noms, quantités et valeurs saisies ; ajoutez au moins une pièce.");
  const v = parsed.data;
  const roomIds = new Set(v.rooms.map(r => r.id));
  if (roomIds.size !== v.rooms.length || new Set(v.equipment.map(e => e.id)).size !== v.equipment.length) throw new CalcError("Les identifiants des pièces et équipements doivent être uniques.");
  if (v.equipment.some(e => !roomIds.has(e.roomId))) throw new CalcError("Un équipement est associé à une pièce absente.");
  if (v.system === "mono" && v.equipment.some(e => e.supply === "tri")) throw new CalcError("Un équipement triphasé ne peut pas être alimenté par le réseau monophasé déclaré.");
  const missing: string[] = [];
  if (v.surface === null) missing.push("Surface totale");
  if (v.levels === null) missing.push("Nombre de niveaux");
  if (v.voltage === null) missing.push("Tension d’alimentation");
  if (v.ks === null) missing.push("Coefficient de simultanéité ks");
  if (v.earthing === "À préciser") missing.push("Schéma de liaison à la terre");
  if (!v.equipment.length) missing.push("Liste des équipements");
  for (const r of v.rooms) {
    if (!r.usage) missing.push(`Usage de ${r.name}`);
    if (r.surface === null) missing.push(`Surface de ${r.name}`);
    if (!v.equipment.some(e => e.roomId === r.id)) missing.push(`Équipements de ${r.name}`);
  }
  for (const e of v.equipment) {
    if (e.power === null) missing.push(`Puissance absorbée de ${e.name}`);
    if (e.cosphi === null) missing.push(`cos φ de ${e.name}`);
    if (e.ku === null) missing.push(`ku de ${e.name}`);
  }
  const known: Receiver[] = [];
  for (const e of v.equipment) if (e.power !== null && e.cosphi !== null && e.ku !== null)
    known.push({ name: e.name, power: e.power, qty: e.quantity, cosphi: e.cosphi, ku: e.ku });
  // Never show an incomplete balance as the installation balance.
  const balance: BalanceResult | null = v.equipment.length && known.length === v.equipment.length && v.ks !== null && v.voltage !== null
    ? powerBalance(v.system, v.voltage, v.ks, known) : null;
  const circuits = v.equipment.map((e, i) => ({
    ...e, equipmentId: e.id, id: `C${i + 1}`, room: v.rooms.find(r => r.id === e.roomId)!.name,
    installed: e.power === null ? null : e.power * e.quantity,
    sizing: sizeDeparture(v, e),
    conductors: e.supply === "tri" ? "L1/L2/L3 + PE ; N selon récepteur" : "L + N + PE selon classe du matériel",
  }));
  const priced = v.equipment.filter(e => e.price !== null);
  const materialSubtotal = priced.reduce((sum, e) => sum + Math.round(e.quantity * e.price!), 0);
  const roomArea = v.rooms.reduce((sum, r) => sum + (r.surface ?? 0), 0);
  return { circuits, balance, missing, materialSubtotal, missingPrices: v.equipment.length - priced.length,
    areaMismatch: v.surface !== null && v.rooms.every(r => r.surface !== null) && roomArea > v.surface };
}
export function generatorReport(v: GeneratorInput): ReportBody {
  const g = generateInstallation(v);
  return {
    summary: [
      { label: "Pièces déclarées", value: String(v.rooms.length) },
      { label: "Départs de travail", value: String(g.circuits.length) },
      { label: "Départs pré-dimensionnés", value: `${g.circuits.filter(c => c.sizing.status === 'sized').length} / ${g.circuits.length} · à vérifier` },
      { label: "Puissance installée", value: g.balance ? `${fmt(g.balance.installed)} kW` : "Non calculée · données manquantes" },
      { label: "Puissance appelée", value: g.balance ? `${fmt(g.balance.p)} kW` : "Non calculée · données manquantes" },
      { label: "Puissance apparente", value: g.balance ? `${fmt(g.balance.s)} kVA` : "Non calculée" },
      { label: "Courant global prévisionnel", value: g.balance ? `${fmt(g.balance.current)} A${v.system === 'tri' ? ' · hypothèse équilibrée' : ''}` : "Non calculé" },
      { label: "Sous-total matériel renseigné", value: `${g.materialSubtotal.toLocaleString('fr-FR')} FCFA · pas un budget complet` },
    ],
    checks: [
      { label: "Informations à compléter", status: g.missing.length ? "warn" : "info", detail: g.missing.length ? g.missing.join(" ; ") : "Informations du premier lot renseignées ; dimensionnement et validation humaine encore nécessaires." },
      { label: "Répartition des circuits", status: "warn", detail: "Un départ de travail par groupe déclaré, sans regroupement ni circuit dédié imposé. Répartition des phases, limites de points, commandes et circuits spécialisés à étudier." },
      { label: "Câbles, protections et coffret", status: "warn", detail: "Aucune section sans données de pose complètes. Sections et calibres indicatifs calculés par le module existant ; minima d’usage, court-circuit, courbe, pouvoir de coupure, différentiels et notices à vérifier. Coffret et largeurs non générés." },
      ...g.circuits.filter(c => c.cablePurchase).map(c => ({ label: `Métré d’achat ${c.id}`, status: 'warn' as const, detail: generatorCableTakeoff(c).detail })),
      ...g.circuits.filter(c => c.cablePurchase).map(c => ({ label: `Composition ${c.id}`, status: 'warn' as const, detail: generatorCableComposition(c, c.sizing.status === 'sized' ? c.sizing.result : undefined).detail })),
      ...g.circuits.map(c => ({ label: `Pré-dimensionnement ${c.id} · ${c.name}`, status: c.sizing.status === 'sized' ? 'info' as const : 'warn' as const, detail: c.sizing.detail })),
      { label: "Neutre et terre", status: "warn", detail: `Régime déclaré : ${v.earthing}. N et PE sont distincts dans cette proposition ; aucune liaison N-PE ni architecture PEN générée. IT et TN-C nécessitent une étude spécifique.` },
      { label: "Budget", status: "warn", detail: `${g.missingPrices} prix de groupe non renseigné(s). Seuls les équipements chiffrés sont additionnés ; câbles, protections, coffret, main-d’œuvre et frais exclus.` },
      ...(g.areaMismatch ? [{ label: "Surfaces", status: "warn" as const, detail: "La somme des surfaces des pièces dépasse la surface totale déclarée. Vérifiez l’identification." }] : []),
    ],
    table: { head: ["Départ", "Pièce", "Type / groupe", "Qté", "P unitaire absorbée", "Conducteurs à étudier"], rows: g.circuits.map(c => [c.id, c.room, `${c.type} · ${c.name}`, String(c.quantity), c.power === null ? "À renseigner" : `${fmt(c.power)} kW`, c.conductors]) },
    steps: [
      { title: "Proposition par pièce", formula: "Besoins = groupes et quantités déclarés", detail: "Aucun minimum de prises ou de luminaires n’est déduit de la seule surface. Les puissances des prises doivent traduire les charges prévues, pas leur calibre." },
      { title: "Bilan prévisionnel", formula: "Pa = ks × Σ(P × quantité × ku) ; Qa = ks × Σ(P × quantité × ku × tan(arccos(cos φ))) ; S = √(Pa² + Qa²)", detail: "Réutilise le calcul de bilan existant uniquement si toutes les données de puissance sont présentes. En triphasé, courant global sous hypothèse équilibrée, sans validation de l’équilibrage réel." },
      { title: "Sous-total", formula: "Somme des arrondis(quantité × prix unitaire renseigné)", detail: "Prix absents distincts de zéro. Chiffrage limité aux groupes déclarés ; compléter le devis du projet." },
      ...g.circuits.filter(c => c.sizing.status === 'sized').map(c => ({
        title: `Câble ${c.id} · ${c.name}`,
        formula: `Ib = P × quantité × 1000 / (${c.supply === 'tri' ? '√3 × ' : ''}U × cos φ) ; In = calibre normalisé ≥ Ib ; ktemp = √((θmax − θa)/(θmax − θref)) ; Iz = Iz0 × ktemp × kgroup ≥ In ; ΔU = ${c.supply === 'tri' ? '√3' : '2'} × Ib × L × (ρ1/S × cos φ + λ × sin φ) ; ΔU% = 100 × ΔU/U ≤ limite saisie ; SPE = S si S ≤ 16, 16 si 16 < S ≤ 35, S/2 au-delà`,
        detail: c.sizing.status === 'sized' && c.cable ? `${c.sizing.detail} U du départ = ${fmt(c.sizing.voltage)} V ; L = ${c.cable.length} m ; ${METHOD_LABELS[c.cable.method!]} ; température = ${c.cable.ambient} °C ; θmax = ${c.cable.insulation === 'pvc' ? 70 : 90} °C ; θref = ${c.cable.method === 'D' ? 20 : 30} °C ; circuits groupés = ${c.cable.grouped} ; ktemp = ${fmt(c.sizing.result.kTemp, 3)} ; kgroup = ${fmt(c.sizing.result.kGroup, 3)} ; critère dimensionnant : ${c.sizing.result.governing}. ρ1 et λ issus du module câbles existant. Source saisie : ${c.cable.reference}.` : '',
      })),
      ...g.circuits.filter(c => c.cablePurchase).map(c => ({ title: `Métré d’achat ${c.id}`, formula: 'Q = (Lparcours + Lsurplus par câble) × nombre de câbles identiques ; montant = arrondi(Q × prix/m)', detail: generatorCableTakeoff(c).detail + ' Stock non posé : aucune modification de L dans le calcul électrique ; les mètres ne sont pas arrondis avant chiffrage.' })),
      ...g.circuits.filter(c => c.cablePurchase).map(c => ({ title: `Composition ${c.id}`, formula: 'Nombre total déclaré = phases + N présent (1 ou 0) + PE présent (1 ou 0)', detail: generatorCableComposition(c, c.sizing.status === 'sized' ? c.sizing.result : undefined).detail })),
      ...v.rooms.map(r => ({ title: `Pièce · ${r.name}`, formula: r.usage || "Usage à préciser", detail: `${r.surface === null ? 'Surface à préciser' : `${fmt(r.surface)} m²`} ; ${v.equipment.filter(e => e.roomId === r.id).map(e => `${e.name} × ${e.quantity}`).join(' ; ') || 'Équipements à préciser'}` })),
    ],
    hypotheses: [`Référentiel d’étude déclaré : ${v.standardReference?.trim() || 'non renseigné'}. Référence documentaire uniquement : tables existantes inchangées, application contractuelle et prescriptions à vérifier.`, "Puissances actives absorbées en kW saisies par l’utilisateur, coefficients ku/ks et cos φ sans valeur implicite.", "Pour les câbles : pleine charge de tous les équipements du départ, sans réduction par ku ou ks. Protection par disjoncteur ; 2 conducteurs chargés en mono, 3 en tri.", "Départ mono sur réseau tri : tension phase-neutre = tension entre phases / √3 ; présence du neutre et équilibrage à vérifier. Charge tri supposée équilibrée.", "Un groupe d’équipements correspond à un départ de travail modifiable, pas à une obligation normative.", `Conditions particulières : ${v.conditions || 'non renseignées'}.`],
    limits: ["Pas de schéma unifilaire ni vue de coffret générés automatiquement dans ce lot.", "Tables existantes de 1,5 à 120 mm² à contrôler avec l’édition applicable et le fabricant. Neutre chargé, harmoniques, démarrages moteur, court-circuit, sélectivité, minima d’usage et chute cumulée en amont non vérifiés. Aucun calibre n’est un choix définitif d’appareil.", "Pré-dimensionnement réservé à TT/TN-S. Aucun neutre ni PEN dimensionné automatiquement. Le PE indiqué suppose le même métal que les phases.", "Éclairage à vérifier par le module de flux ; protections, terre et implantation à étudier dans les outils existants.", "Ne constitue ni validation de conformité ni autorisation de réaliser les travaux."],
    references: [REF_52, "Module câbles existant : facteurs de température/groupement et formule de chute de tension ; données de pose et notices saisies par l’utilisateur à vérifier.", "Formules du module existant Bilan de puissance ; puissances et coefficients à justifier par les notices et usages réels.", "Bibliothèque des normes : choisir les référentiels applicables et consulter les sources officielles, sans équivalence NF/IEC implicite."],
  };
}
export const generatorDef: CalcDef<GeneratorInput> = { kind: "generateur", title: "Proposition d’installation · premier lot", description: "Besoins par pièce, départs de travail et bilan documenté.", defaults: EMPTY_GENERATOR, fields: [], compute: generatorReport };
