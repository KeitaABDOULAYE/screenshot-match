import { DEFAULT_INDUSTRIAL, industrialReport, type IndustrialValues } from './industrial';
import { CalcError, type CalcDef, type ReportBody } from './types';

export const REVERSING_CONNECTIONS = [
  { key: 'supply', label: 'Alimentation Q1' }, { key: 'forwardPower', label: 'Puissance sens 1 · KM1' },
  { key: 'reversePower', label: 'Puissance sens 2 · KM2, phases permutées' }, { key: 'motor', label: 'F1 vers moteur' },
  { key: 'pe', label: 'PE du moteur' }, { key: 'feed', label: 'Alimentation de commande' },
  { key: 'stop', label: 'Sortie arrêt S0' }, { key: 'thermal', label: 'Sortie thermique F1' },
  { key: 'start1', label: 'Marche sens 1 · S1' }, { key: 'hold1', label: 'Auto-maintien KM1' },
  { key: 'start2', label: 'Marche sens 2 · S2' }, { key: 'hold2', label: 'Auto-maintien KM2' },
  { key: 'lock1', label: 'Verrouillage KM2 NF vers KM1' }, { key: 'lock2', label: 'Verrouillage KM1 NF vers KM2' },
  { key: 'return1', label: 'Retour bobine KM1' }, { key: 'return2', label: 'Retour bobine KM2' },
] as const;
export type ReversingConnection = typeof REVERSING_CONNECTIONS[number]['key'];
export interface ReversingValues extends Omit<IndustrialValues, 'connections'> {
  connections: Record<ReversingConnection, boolean>;
  reverseContactor: string;
  mechanicalInterlock: boolean;
  interlockReference: string;
}
export const DEFAULT_REVERSING: ReversingValues = {
  ...DEFAULT_INDUSTRIAL, connections: Object.fromEntries(REVERSING_CONNECTIONS.map(c => [c.key, true])) as Record<ReversingConnection, boolean>,
  reverseContactor: '', mechanicalInterlock: false, interlockReference: '',
};
export interface ReversingWire {
  id: string; wireRef: string; connection: ReversingConnection; from: string; to: string;
  conductor: 'L1' | 'L2' | 'L3' | 'PE' | 'C' | 'R'; points: string;
}
/** Two separate contactor paths. Crossings without a shared endpoint are not junctions. */
export function reversingTopology(v: ReversingValues) {
  const all: ReversingWire[] = [];
  const add = (connection: ReversingConnection, from: string, to: string, conductor: ReversingWire['conductor'], points: string) => all.push({ id: `${from}>${to}`, wireRef: `W${String(all.length + 1).padStart(2, '0')}`, connection, from, to, conductor, points });
  const phases = ['L1', 'L2', 'L3'] as const;
  for (const [i, phase] of phases.entries()) {
    const x = 90 + i * 80, rx = 390 + i * 80;
    const target = phases[2 - i]!;
    const tx = 90 + (2 - i) * 80;
    add('supply', `source:${phase}`, `Q1:in:${phase}`, phase, `${x},95 ${x},140`);
    add('forwardPower', `Q1:out:${phase}`, `KM1:in:${phase}`, phase, `${x},190 ${x},270`);
    add('forwardPower', `KM1:out:${phase}`, `jonction:${phase}`, phase, `${x},320 ${x},445`);
    add('reversePower', `Q1:out:${phase}`, `KM2:in:${phase}`, phase, `${x},190 ${x},${210 + i * 15} ${rx},${210 + i * 15} ${rx},270`);
    add('reversePower', `KM2:out:${phase}`, `jonction:${target}`, phase, `${rx},320 ${rx},${360 + i * 30} ${tx},${360 + i * 30} ${tx},445`);
    add('motor', `jonction:${phase}`, `F1:in:${phase}`, phase, `${x},445 ${x},480`);
    add('motor', `F1:out:${phase}`, `M1:${phase}`, phase, `${x},530 ${x},590`);
  }
  add('pe', 'terre:PE', 'M1:PE', 'PE', '580,95 580,650 260,650');
  add('feed', 'commande:source', 'S0:in', 'C', '990,95 990,140');
  add('stop', 'S0:out', 'F1:aux:in', 'C', '990,190 990,230');
  add('thermal', 'F1:aux:out', 'commun:amont', 'C', '990,280 990,310');
  for (const n of [1, 2] as const) {
    const x = n === 1 ? 800 : 1180, other = n === 1 ? 2 : 1;
    add(`start${n}`, 'commun:amont', `S${n}:in`, 'C', `990,310 ${x - 80},310 ${x - 80},350`);
    add(`start${n}`, `S${n}:out`, `branche${n}:aval`, 'C', `${x - 80},400 ${x - 80},450 ${x},450`);
    add(`hold${n}`, 'commun:amont', `KM${n}:NO:in`, 'C', `990,310 ${x + 80},310 ${x + 80},350`);
    add(`hold${n}`, `KM${n}:NO:out`, `branche${n}:aval`, 'C', `${x + 80},400 ${x + 80},450 ${x},450`);
    add(`lock${n}`, `branche${n}:aval`, `KM${other}:NF:in`, 'C', `${x},450 ${x},480`);
    add(`lock${n}`, `KM${other}:NF:out`, `KM${n}:A1`, 'C', `${x},530 ${x},570`);
    add(`return${n}`, `KM${n}:A2`, 'commande:retour', 'R', `${x},620 ${x},680 990,680 990,715`);
  }
  return { wires: all.filter(w => v.connections[w.connection] === true), missing: REVERSING_CONNECTIONS.filter(c => v.connections[c.key] !== true), terminals: [...new Set(all.flatMap(w => [w.from, w.to]))] };
}
export function reversingWiringSchedule(v: ReversingValues) {
  return reversingTopology(v).wires.map(w => ({ ...w, fromLabel: v.terminalLabels?.[w.from]?.trim() || w.from, toLabel: v.terminalLabels?.[w.to]?.trim() || w.to, documented: !!v.terminalLabels?.[w.from]?.trim() && !!v.terminalLabels?.[w.to]?.trim() }));
}
export function reversingReport(v: ReversingValues): ReportBody {
  const base = industrialReport({ ...v, connections: DEFAULT_INDUSTRIAL.connections });
  const t = reversingTopology(v), schedule = reversingWiringSchedule(v);
  if (t.terminals.some(key => (v.terminalLabels?.[key]?.length ?? 0) > 60)) throw new CalcError('Les repères de bornes sont limités à 60 caractères.');
  const locks = v.connections.lock1 === true && v.connections.lock2 === true;
  const mechanical = v.mechanicalInterlock === true && !!v.interlockReference?.trim();
  const undocumented = [['Q1', v.protection], ['KM1', v.contactor], ['KM2', v.reverseContactor], ['F1', v.thermal]].filter(([, notice]) => !notice?.trim()).map(([id]) => id);
  return {
    summary: [{ label: 'Architecture', value: 'Inversion de sens · deux contacteurs' }, ...base.summary.filter(s => ['Courant théorique à pleine charge', 'Commande indépendante'].includes(s.label)), { label: 'Liaisons retirées', value: String(t.missing.length) }],
    checks: [
      { label: 'Raccordements déclarés', status: t.missing.length ? 'warn' : 'info', detail: t.missing.length ? `Liaisons absentes : ${t.missing.map(c => c.label).join(', ')}.` : 'Toutes les liaisons pédagogiques sont représentées. Aucune simulation de fonctionnement.' },
      { label: 'Verrouillages électriques croisés', status: locks ? 'info' : 'fail', detail: locks ? 'KM2 NF est en série avec la bobine KM1 ; KM1 NF avec la bobine KM2. Contacts associés aux contacteurs, compatibilité à vérifier.' : 'Au moins une branche de verrouillage est retirée : commande incomplète. Aucune autorisation de mise en service.' },
      { label: 'Verrouillage mécanique', status: 'warn', detail: mechanical ? `Déclaré par l’utilisateur : ${v.interlockReference}. Compatibilité et montage à vérifier ; ce n’est pas une validation.` : 'Verrouillage mécanique non documenté. Fournir la notice de l’ensemble KM1/KM2 et vérifier le montage avant toute mise en service.' },
      { label: 'Documentation des appareils', status: 'warn', detail: undocumented.length ? `Notices à renseigner : ${undocumented.join(', ')}. Aucun calibre choisi automatiquement.` : 'Notices saisies, coordination, catégorie d’emploi et tensions de bobines à vérifier.' },
      { label: 'Changement de sens et sécurité', status: 'warn', detail: 'Arrêter et attendre l’immobilisation avant de changer de sens dans ce modèle. Aucun freinage, délai, contrôle de vitesse ou arrêt d’urgence validé. Étude machine indispensable.' },
      { label: 'Repérage borne à borne', status: 'warn', detail: `${schedule.filter(w => !w.documented).length} liaison(s) avec repères constructeur à renseigner. W identifie une liaison pédagogique, pas une borne constructeur.` },
    ],
    steps: [
      ...base.steps.filter(s => s.title === 'Courant théorique du moteur'),
      { title: 'Permutation de puissance', formula: 'KM1 : L1/L2/L3 → L1/L2/L3 ; KM2 : L1/L2/L3 → L3/L2/L1', detail: 'Deux phases permutées sur le chemin KM2, puis relais F1 commun et moteur M1. Le sens physique dépend du moteur et de la machine ; sens 1 et sens 2 ne signifient pas droite/gauche.' },
      { title: 'Commande sens 1', formula: 'S0 NF → F1 NF → (S1 NO ∥ KM1 NO) → KM2 NF → bobine KM1', detail: 'Auto-maintien propre à KM1 ; auxiliaire NF du contacteur opposé. Symboles au repos, aucune connexion interne représentée comme un fil.' },
      { title: 'Commande sens 2', formula: 'S0 NF → F1 NF → (S2 NO ∥ KM2 NO) → KM1 NF → bobine KM2', detail: 'Auto-maintien propre à KM2 ; retour de commande distinct du PE. Ne pas commander les deux contacteurs simultanément.' },
      ...schedule.map(w => ({ title: `Liaison ${w.wireRef} · ${w.conductor}`, formula: `${w.fromLabel} → ${w.toLabel}`, detail: `${w.from} → ${w.to}. ${w.documented ? 'Repères saisis à vérifier.' : 'Repères constructeur à renseigner.'} Sections, couleurs réelles et longueurs à définir.` })),
    ],
    table: { head: ['Repère', 'Fonction', 'Caractéristiques / notice'], rows: [['Q1', 'Protection', v.protection || 'À renseigner'], ['KM1', 'Sens 1, auxiliaires NO/NF', v.contactor || 'À renseigner'], ['KM2', 'Sens 2, auxiliaires NO/NF', v.reverseContactor || 'À renseigner'], ['F1', 'Surcharge commune, NF de commande', v.thermal || 'À renseigner'], ['M1', v.motorName, `${v.power} kW · ${v.voltage} V`], ['KM1 ↔ KM2', 'Verrouillage mécanique déclaré', mechanical ? v.interlockReference : 'Non documenté']] },
    hypotheses: [...base.hypotheses.slice(0, 3).map(h => h.replace('démarrage direct', 'inversion par deux contacteurs')), 'Moteur à trois conducteurs de puissance ; couplage selon plaque, pas de neutre de puissance. Arrêt avant changement de sens, aucune inversion à la volée supposée.', 'Un croisement graphique sans extrémité commune ne crée aucune jonction.'],
    limits: ['Modèle pédagogique, pas de simulation ni de plan d’exécution ou validation réglementaire.', 'Verrouillages électrique et mécanique distincts ; leur déclaration ne garantit ni sûreté, ni compatibilité fabricant.', 'Protection de commande, court-circuit, surcharge, catégorie d’emploi, coordination et sécurité machine restent à étudier.', 'Étoile-triangle, variateurs, freinage et édition libre restent hors de ce modèle. Le PDF contient le rapport, pas le dessin.'],
    references: [v.reference || 'Notices moteur, contacteurs, auxiliaires, verrouillage mécanique, relais et protection à fournir.'],
  };
}
export const reversingDef: CalcDef<ReversingValues> = {
  kind: 'schema-inversion', title: 'Commande et puissance · inversion de sens', description: 'Deux contacteurs, phases permutées, auto-maintien et verrouillages croisés. Modèle pédagogique à documenter, sans simulation ni validation de sécurité.', defaults: DEFAULT_REVERSING,
  fields: [
    { key: 'voltage', label: 'Tension de puissance entre phases', type: 'number', unit: 'V' },
    { key: 'power', label: 'Puissance utile du moteur', type: 'number', unit: 'kW' },
    { key: 'eta', label: 'Rendement', type: 'number', unit: '%' },
    { key: 'cosphi', label: 'Facteur de puissance', type: 'number', step: 0.01 },
    { key: 'commandVoltage', label: 'Tension de commande', type: 'number', unit: 'V' },
    { key: 'commandType', label: 'Source de commande indépendante', type: 'select', options: [{ value: 'dc', label: 'Courant continu · + / 0 V' }, { value: 'ac', label: 'Courant alternatif · aller / retour' }] },
  ], compute: reversingReport,
};
