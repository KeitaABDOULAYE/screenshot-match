import { motorCurrent } from './motor';
import { CalcError, fmt, need, type CalcDef, type ReportBody } from './types';

export const INDUSTRIAL_CONNECTIONS = [
  { key: 'powerL1', label: 'Puissance L1' }, { key: 'powerL2', label: 'Puissance L2' }, { key: 'powerL3', label: 'Puissance L3' },
  { key: 'pe', label: 'PE du moteur' }, { key: 'feed', label: 'Alimentation de commande' },
  { key: 'stop', label: 'Sortie arrêt S0' }, { key: 'thermal', label: 'Sortie thermique F1' },
  { key: 'start', label: 'Branche marche S1' }, { key: 'hold', label: 'Branche auto-maintien KM1' },
  { key: 'coil', label: 'Entrée bobine KM1' }, { key: 'return', label: 'Retour de commande' },
] as const;
export type IndustrialConnection = typeof INDUSTRIAL_CONNECTIONS[number]['key'];
export interface IndustrialValues {
  voltage: number; commandVoltage: number; commandType: 'dc' | 'ac'; power: number; eta: number; cosphi: number;
  motorName: string; protection: string; contactor: string; thermal: string; reference: string;
  connections: Record<IndustrialConnection, boolean>;
  terminalLabels?: Record<string, string>;
}
export const DEFAULT_INDUSTRIAL: IndustrialValues = {
  voltage: 400, commandVoltage: 24, commandType: 'dc', power: 7.5, eta: 88, cosphi: 0.85,
  motorName: 'Moteur M1', protection: '', contactor: '', thermal: '', reference: '',
  connections: { powerL1: true, powerL2: true, powerL3: true, pe: true, feed: true, stop: true, thermal: true, start: true, hold: true, coil: true, return: true },
};
export interface IndustrialWire {
  id: string; wireRef: string; connection: IndustrialConnection; from: string; to: string;
  conductor: 'L1' | 'L2' | 'L3' | 'PE' | 'C' | 'R'; points: string;
}
/** Declared terminal graph. Internal device contacts are NOT wires or inferred crossings. */
export function industrialTopology(v: IndustrialValues) {
  const candidates: IndustrialWire[] = [];
  const add = (connection: IndustrialConnection, from: string, to: string, conductor: IndustrialWire['conductor'], points: string) => candidates.push({ id: `${from}>${to}`, wireRef: `W${String(candidates.length + 1).padStart(2, '0')}`, connection, from, to, conductor, points });
  for (const [i, phase] of (['L1', 'L2', 'L3'] as const).entries()) {
    const x = 100 + i * 70;
    const key = `power${phase}` as IndustrialConnection;
    add(key, `source:${phase}`, `Q1:in:${phase}`, phase, `${x},95 ${x},140`);
    add(key, `Q1:out:${phase}`, `KM1:in:${phase}`, phase, `${x},190 ${x},250`);
    add(key, `KM1:out:${phase}`, `F1:in:${phase}`, phase, `${x},300 ${x},360`);
    add(key, `F1:out:${phase}`, `M1:${phase}`, phase, `${x},410 ${x},485`);
  }
  add('pe', 'terre:PE', 'M1:PE', 'PE', '350,95 350,540 260,540');
  add('feed', 'commande:source', 'S0:in', 'C', '680,95 680,140');
  add('stop', 'S0:out', 'F1:aux:in', 'C', '680,190 680,230');
  add('thermal', 'F1:aux:out', 'jonction:amont', 'C', '680,280 680,320');
  add('start', 'jonction:amont', 'S1:in', 'C', '680,320 590,320 590,350');
  add('start', 'S1:out', 'jonction:aval', 'C', '590,400 590,430 680,430');
  add('hold', 'jonction:amont', 'KM1:aux:in', 'C', '680,320 800,320 800,350');
  add('hold', 'KM1:aux:out', 'jonction:aval', 'C', '800,400 800,430 680,430');
  add('coil', 'jonction:aval', 'KM1:A1', 'C', '680,430 680,470');
  add('return', 'KM1:A2', 'commande:retour', 'R', '680,520 680,575');
  const missing = INDUSTRIAL_CONNECTIONS.filter(c => v.connections[c.key] !== true);
  return { wires: candidates.filter(w => v.connections[w.connection] === true), missing, terminals: [...new Set(candidates.flatMap(w => [w.from, w.to]))] };
}
/** User-supplied terminal names never change electrical connectivity. */
export function industrialTerminalLabel(v: IndustrialValues, terminal: string): string {
  return v.terminalLabels?.[terminal]?.trim() || terminal;
}
export function industrialWiringSchedule(v: IndustrialValues) {
  const t = industrialTopology(v);
  return t.wires.map(w => ({ ...w, fromLabel: industrialTerminalLabel(v, w.from), toLabel: industrialTerminalLabel(v, w.to), documented: !!v.terminalLabels?.[w.from]?.trim() && !!v.terminalLabels?.[w.to]?.trim() }));
}
export function industrialReport(v: IndustrialValues): ReportBody {
  if (!['dc', 'ac'].includes(v.commandType)) throw new CalcError('Type de commande invalide.');
  const voltage = need(v.voltage, 'Tension de puissance');
  const power = need(v.power, 'Puissance utile');
  const eta = need(v.eta, 'Rendement', { max: 100 }) / 100;
  const cosphi = need(v.cosphi, 'Facteur de puissance', { max: 1 });
  need(v.commandVoltage, 'Tension de commande');
  const current = motorCurrent('tri', voltage, power, eta, cosphi);
  const t = industrialTopology(v);
  const schedule = industrialWiringSchedule(v);
  if (t.terminals.some(terminal => (v.terminalLabels?.[terminal]?.length ?? 0) > 60)) throw new CalcError('Les repères de bornes sont limités à 60 caractères.');
  const undocumented = [['Q1', v.protection], ['KM1', v.contactor], ['F1', v.thermal]].filter(([, text]) => !text?.trim()).map(([id]) => id);
  return {
    summary: [{ label: 'Architecture', value: 'Démarrage direct · moteur triphasé' }, { label: 'Courant théorique à pleine charge', value: `${fmt(current, 2)} A` }, { label: 'Commande indépendante', value: `${fmt(v.commandVoltage, 0)} V ${v.commandType === 'dc' ? 'CC' : 'CA'}` }, { label: 'Liaisons retirées', value: String(t.missing.length) }],
    checks: [
      { label: 'Raccordements déclarés', status: t.missing.length ? 'warn' : 'info', detail: t.missing.length ? `Liaisons absentes : ${t.missing.map(c => c.label).join(', ')}.` : 'Toutes les liaisons de l’architecture pédagogique sont représentées ; cela ne simule pas le fonctionnement.' },
      { label: 'Documentation des appareils', status: 'warn', detail: undocumented.length ? `Caractéristiques ou notices à renseigner : ${undocumented.join(', ')}. Aucun calibre n’est choisi automatiquement.` : 'Caractéristiques saisies : vérifier les notices, la tension de bobine et la coordination des appareils.' },
      { label: 'Sécurité machine', status: 'warn', detail: 'S0 est un arrêt de service, pas un circuit d’arrêt d’urgence validé. Étude de sécurité, protection de la commande, consignation et validation par une personne compétente indispensables.' },
      { label: 'Repérage borne à borne', status: 'warn', detail: `${schedule.filter(w => !w.documented).length} liaison(s) avec au moins un repère constructeur non renseigné. Les noms saisis restent à vérifier dans les notices ; les repères W sont des identifiants pédagogiques stables.` },
    ],
    steps: [
      { title: 'Courant théorique du moteur', formula: 'I = Pu × 1000 / (√3 × U × η × cos φ)', detail: `${fmt(power)} kW, ${fmt(voltage, 0)} V, η = ${fmt(eta)}, cos φ = ${fmt(cosphi)} : ${fmt(current, 2)} A. Utiliser en priorité le courant de la plaque moteur.` },
      { title: 'Puissance', formula: 'L1/L2/L3 → Q1 → KM1 → F1 → M1 ; PE → carcasse M1', detail: 'Q1 : protection court-circuit à définir ; KM1 : contacteur ; F1 : relais de surcharge. PE ne traverse aucun appareil de coupure. Le neutre de puissance n’est pas utilisé dans ce modèle.' },
      { title: 'Commande et auto-maintien', formula: 'Source → S0 NF → F1 NF → (S1 NO en parallèle avec KM1 NO) → bobine KM1 → retour', detail: 'Au repos, S0 et F1 sont fermés, S1 et l’auxiliaire KM1 sont ouverts. L’auxiliaire et les pôles de puissance sont associés à la même bobine KM1, sans liaison électrique artificielle entre commande et puissance.' },
      ...schedule.map(w => ({ title: `Liaison ${w.wireRef} · ${w.conductor}`, formula: `${w.fromLabel} → ${w.toLabel}`, detail: `${w.from} → ${w.to}. ${w.documented ? 'Repères saisis par l’utilisateur, à vérifier.' : 'Au moins un repère pédagogique reste à remplacer d’après la notice.'} Section, couleur réelle et longueur à définir dans l’étude.` })),
    ],
    table: { head: ['Repère', 'Fonction', 'Caractéristiques / notice'], rows: [['Q1', 'Protection de puissance', v.protection || 'À renseigner'], ['KM1', 'Contacteur, bobine et auxiliaire NO', v.contactor || 'À renseigner'], ['F1', 'Relais de surcharge et auxiliaire NF', v.thermal || 'À renseigner'], ['S0', 'Arrêt de service NF', 'Exemple pédagogique'], ['S1', 'Marche NO', 'Exemple pédagogique'], ['M1', v.motorName || 'Moteur', `${fmt(power)} kW · ${fmt(voltage, 0)} V`]] },
    hypotheses: ['Moteur triphasé, démarrage direct, commande fournie par une source indépendante dont la protection reste à concevoir.', 'Symboles simplifiés au repos ; repères pédagogiques à confronter aux bornes réelles du constructeur.', 'Le retour CC (0 V) ou CA (retour de source) n’est pas le PE ; aucune mise à la terre de la commande n’est supposée.'],
    limits: ['Pas de simulation électrique, de plan de câblage exécutable ou de validation de conformité.', 'Pas de choix automatique de protections, de section, de coordination, de couplage moteur ni de circuit de sécurité.', 'Étoile-triangle, inversion, variateurs et édition libre à traiter dans des lots ultérieurs.'],
    references: [v.reference || 'Notices du moteur, du contacteur, du relais et de la protection à fournir par l’utilisateur.'],
  };
}
export const industrialDef: CalcDef<IndustrialValues> = {
  kind: 'schema-industriel', title: 'Commande et puissance · démarrage direct', description: 'Moteur triphasé, arrêt/marche et auto-maintien. Modèle pédagogique modifiable, sans choix automatique des appareils.', defaults: DEFAULT_INDUSTRIAL,
  fields: [
    { key: 'voltage', label: 'Tension de puissance entre phases', type: 'number', unit: 'V' },
    { key: 'power', label: 'Puissance utile du moteur', type: 'number', unit: 'kW' },
    { key: 'eta', label: 'Rendement', type: 'number', unit: '%' },
    { key: 'cosphi', label: 'Facteur de puissance', type: 'number', step: 0.01 },
    { key: 'commandVoltage', label: 'Tension de commande', type: 'number', unit: 'V' },
    { key: 'commandType', label: 'Source de commande indépendante', type: 'select', options: [{ value: 'dc', label: 'Courant continu · + / 0 V' }, { value: 'ac', label: 'Courant alternatif · aller / retour' }] },
  ], compute: industrialReport,
};