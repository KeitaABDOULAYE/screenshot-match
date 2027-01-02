import { DEFAULT_INDUSTRIAL, industrialReport, type IndustrialValues } from './industrial';
import { CalcError, fmt, need, type CalcDef, type ReportBody } from './types';

export const STAR_DELTA_CONNECTIONS = [
  { key: 'line', label: 'Puissance Q1, KM1 et F1' }, { key: 'motor', label: 'Six liaisons du moteur' },
  { key: 'star', label: 'Étoile KM2 et point commun' }, { key: 'delta', label: 'Triangle KM3' },
  { key: 'pe', label: 'PE du moteur' }, { key: 'feed', label: 'Alimentation de commande' },
  { key: 'stop', label: 'Arrêt S0 vers F1' }, { key: 'thermal', label: 'F1 vers marche et maintien' },
  { key: 'start', label: 'Marche S1' }, { key: 'hold', label: 'Auto-maintien KM1' },
  { key: 'lineCoil', label: 'Bobine KM1' }, { key: 'timer', label: 'Bobine temporisateur KT1' },
  { key: 'starTimer', label: 'Branche temporisée étoile KT1' }, { key: 'deltaTimer', label: 'Branche temporisée triangle KT1' },
  { key: 'starLock', label: 'Verrouillage KM3 NF vers KM2' }, { key: 'deltaLock', label: 'Verrouillage KM2 NF vers KM3' },
  { key: 'returns', label: 'Retours des quatre bobines' },
] as const;
export type StarDeltaConnection = typeof STAR_DELTA_CONNECTIONS[number]['key'];
export interface StarDeltaValues extends Omit<IndustrialValues, 'connections'> {
  connections: Record<StarDeltaConnection, boolean>;
  starContactor: string; deltaContactor: string; timerReference: string;
  motorReference: string; sixTerminals: 'unknown' | 'yes' | 'no'; deltaVoltage: number | null;
  starTime: number | null; deadTime: number | null; mechanicalInterlock: boolean; interlockReference: string;
}
export const DEFAULT_STAR_DELTA: StarDeltaValues = {
  ...DEFAULT_INDUSTRIAL,
  connections: Object.fromEntries(STAR_DELTA_CONNECTIONS.map(c => [c.key, true])) as Record<StarDeltaConnection, boolean>,
  starContactor: '', deltaContactor: '', timerReference: '', motorReference: '', sixTerminals: 'unknown',
  deltaVoltage: null, starTime: null, deadTime: null, mechanicalInterlock: false, interlockReference: '',
};
export interface StarDeltaWire {
  id: string; wireRef: string; connection: StarDeltaConnection; from: string; to: string;
  conductor: 'L1' | 'L2' | 'L3' | 'U2' | 'V2' | 'W2' | 'PE' | 'C' | 'R'; points: string;
}
export interface StarDeltaSymbol { id: string; label: string; x: number; y: number; type: 'no' | 'nf' | 'relay' | 'coil' | 'winding' }
/** Device internals are symbols, never external wires. All shared terminals have identical coordinates. */
export function starDeltaTopology(v: StarDeltaValues) {
  const all: StarDeltaWire[] = [], symbols: StarDeltaSymbol[] = [];
  const add = (connection: StarDeltaConnection, from: string, to: string, conductor: StarDeltaWire['conductor'], points: string) => all.push({ id: `${from}>${to}`, wireRef: `W${String(all.length + 1).padStart(2, '0')}`, connection, from, to, conductor, points });
  const phases = ['L1', 'L2', 'L3'] as const, starts = ['U1', 'V1', 'W1'] as const, ends = ['U2', 'V2', 'W2'] as const;
  for (const [i, phase] of phases.entries()) {
    const x = 90 + i * 100, dx = 430 + i * 100;
    const start = starts[i]!, end = ends[i]!, deltaEnd = ends[(i + 2) % 3]!, tx = 90 + ((i + 2) % 3) * 100;
    symbols.push({ id: `Q1:${phase}`, label: i === 2 ? 'Q1' : '', x, y: 120, type: 'no' }, { id: `KM1:${phase}`, label: i === 2 ? 'KM1 · ligne' : '', x, y: 210, type: 'no' }, { id: `F1:${phase}`, label: i === 2 ? 'F1 · en ligne' : '', x, y: 300, type: 'relay' }, { id: `M1:${start}-${end}`, label: `${start} / ${end}`, x, y: 400, type: 'winding' }, { id: `KM2:${end}`, label: i === 2 ? 'KM2 · étoile' : '', x, y: 710, type: 'no' }, { id: `KM3:${phase}`, label: i === 2 ? 'KM3 · triangle' : '', x: dx, y: 410, type: 'no' });
    add('line', `source:${phase}`, `Q1:in:${phase}`, phase, `${x},90 ${x},120`);
    add('line', `Q1:out:${phase}`, `KM1:in:${phase}`, phase, `${x},170 ${x},210`);
    add('line', `KM1:out:${phase}`, `F1:in:${phase}`, phase, `${x},260 ${x},300`);
    add('line', `F1:out:${phase}`, `noeud:${start}`, phase, `${x},350 ${x},380`);
    add('motor', `noeud:${start}`, `M1:${start}`, phase, `${x},380 ${x},400`);
    add('motor', `M1:${end}`, `noeud:${end}`, end, `${x},570 ${x},610`);
    add('star', `noeud:${end}`, `KM2:in:${end}`, end, `${x},610 ${x},710`);
    add('star', `KM2:out:${end}`, 'etoile:commun', end, `${x},760 ${x},790 190,790`);
    add('delta', `noeud:${start}`, `KM3:in:${phase}`, phase, `${x},380 ${x},${360 + i * 5} ${dx},${360 + i * 5} ${dx},410`);
    add('delta', `KM3:out:${phase}`, `noeud:${deltaEnd}`, phase, `${dx},460 ${dx},${640 + i * 20} ${tx},${640 + i * 20} ${tx},610`);
  }
  add('pe', 'terre:PE', 'M1:PE', 'PE', '700,90 700,585 340,585');
  symbols.push({ id: 'S0', label: 'S0 · arrêt NF', x: 990, y: 120, type: 'nf' }, { id: 'F1:aux', label: 'F1 · NF', x: 990, y: 210, type: 'nf' }, { id: 'S1', label: 'S1 · NO', x: 910, y: 310, type: 'no' }, { id: 'KM1:aux', label: 'KM1 · maintien NO', x: 1070, y: 310, type: 'no' });
  add('feed', 'commande:source', 'S0:in', 'C', '990,90 990,120');
  add('stop', 'S0:out', 'F1:aux:in', 'C', '990,170 990,210');
  add('thermal', 'F1:aux:out', 'marche:amont', 'C', '990,260 990,290');
  for (const [key, device, x] of [['start', 'S1', 910], ['hold', 'KM1:aux', 1070]] as const) {
    add(key, 'marche:amont', `${device}:in`, 'C', `990,290 ${x},290 ${x},310`);
    add(key, `${device}:out`, 'commande:aval', 'C', `${x},360 ${x},390 990,390`);
  }
  for (const [key, id, x] of [['lineCoil', 'KM1', 810], ['timer', 'KT1', 940]] as const) {
    add(key, 'commande:aval', `${id}:A1`, 'C', `990,390 ${x},390 ${x},640`);
    symbols.push({ id: `${id}:bobine`, label: id === 'KT1' ? 'KT1 · Y/Δ' : 'KM1', x, y: 640, type: 'coil' });
    add('returns', `${id}:A2`, 'commande:retour', 'R', `${x},690 ${x},770 1010,770`);
  }
  for (const [timerKey, lockKey, id, other, x, contact] of [['starTimer', 'starLock', 'KM2', 'KM3', 1120, 'nf'], ['deltaTimer', 'deltaLock', 'KM3', 'KM2', 1320, 'no']] as const) {
    add(timerKey, 'commande:aval', `KT1:${id}:in`, 'C', `990,390 ${x},390 ${x},430`);
    symbols.push({ id: `KT1:${id}`, label: id === 'KM2' ? 'KT1 · étoile NF' : 'KT1 · triangle NO', x, y: 430, type: contact });
    add(timerKey, `KT1:${id}:out`, `${other}:NF:in`, 'C', `${x},480 ${x},530`);
    symbols.push({ id: `${other}:NF`, label: `${other} · NF`, x, y: 530, type: 'nf' });
    add(lockKey, `${other}:NF:out`, `${id}:A1`, 'C', `${x},580 ${x},640`);
    symbols.push({ id: `${id}:bobine`, label: id === 'KM2' ? 'KM2 · étoile' : 'KM3 · triangle', x, y: 640, type: 'coil' });
    add('returns', `${id}:A2`, 'commande:retour', 'R', `${x},690 ${x},770 1010,770`);
  }
  const wires = all.filter(w => v.connections[w.connection] === true);
  // Only shared wire endpoints form dots; crossings and internal device terminals never do.
  const endpoints = new Map<string, { count: number; point: string }>();
  for (const w of wires) for (const [id, point] of [[w.from, w.points.split(' ')[0]!], [w.to, w.points.split(' ').at(-1)!]]) {
    const previous = endpoints.get(id!);
    endpoints.set(id!, { count: (previous?.count ?? 0) + 1, point: point! });
  }
  return { wires, symbols, junctions: [...endpoints].filter(([, p]) => p.count > 1).map(([id, p]) => ({ id, point: p.point })), missing: STAR_DELTA_CONNECTIONS.filter(c => v.connections[c.key] !== true), terminals: [...new Set(all.flatMap(w => [w.from, w.to]))] };
}
export function starDeltaWiringSchedule(v: StarDeltaValues) {
  return starDeltaTopology(v).wires.map(w => ({ ...w, fromLabel: v.terminalLabels?.[w.from]?.trim() || w.from, toLabel: v.terminalLabels?.[w.to]?.trim() || w.to, documented: !!v.terminalLabels?.[w.from]?.trim() && !!v.terminalLabels?.[w.to]?.trim() }));
}
export function starDeltaReport(v: StarDeltaValues): ReportBody {
  const base = industrialReport({ ...v, connections: DEFAULT_INDUSTRIAL.connections });
  if (!['unknown', 'yes', 'no'].includes(v.sixTerminals)) throw new CalcError('Déclaration des six bornes invalide.');
  for (const [n, label] of [[v.deltaVoltage, 'Tension triangle de plaque'], [v.starTime, 'Durée étoile'], [v.deadTime, 'Temps mort de transition']] as const) if (n !== null) need(n, label);
  const t = starDeltaTopology(v), schedule = starDeltaWiringSchedule(v);
  if (t.terminals.some(key => (v.terminalLabels?.[key]?.length ?? 0) > 60)) throw new CalcError('Les repères de bornes sont limités à 60 caractères.');
  const incompatible = v.sixTerminals === 'no' || (v.deltaVoltage !== null && v.deltaVoltage !== v.voltage);
  const declared = v.sixTerminals === 'yes' && v.deltaVoltage === v.voltage && !!v.motorReference.trim();
  const timed = v.starTime !== null && v.deadTime !== null && !!v.timerReference.trim();
  const locked = v.connections.starLock === true && v.connections.deltaLock === true;
  const mechanical = v.mechanicalInterlock === true && !!v.interlockReference.trim();
  const undocumented = [['Q1', v.protection], ['KM1', v.contactor], ['KM2', v.starContactor], ['KM3', v.deltaContactor], ['F1', v.thermal], ['KT1', v.timerReference]].filter(([, text]) => !text?.trim()).map(([id]) => id);
  return {
    summary: [{ label: 'Architecture', value: 'Étoile-triangle · transition ouverte' }, ...base.summary.filter(s => ['Courant théorique à pleine charge', 'Commande indépendante'].includes(s.label)), { label: 'Durée étoile déclarée', value: v.starTime === null ? 'À renseigner' : `${fmt(v.starTime)} s` }, { label: 'Temps mort déclaré', value: v.deadTime === null ? 'À renseigner' : `${fmt(v.deadTime)} s` }, { label: 'Liaisons retirées', value: String(t.missing.length) }],
    checks: [
      { label: 'Compatibilité moteur déclarée', status: incompatible ? 'fail' : 'warn', detail: incompatible ? 'Données incompatibles avec ce modèle : six bornes accessibles nécessaires et tension triangle de plaque égale à la tension réseau saisie. Ne pas utiliser ce montage pour ce moteur.' : declared ? 'Six bornes et tension triangle concordantes déclarées ; plaque, raccordements, charge et aptitude au démarrage restent à vérifier. Aucune compatibilité fabricant validée.' : 'Renseigner six bornes accessibles, tension triangle de plaque et notice moteur. Aucune compatibilité supposée.' },
      { label: 'Temporisation et transition ouverte', status: 'warn', detail: timed ? `Étoile ${fmt(v.starTime!)} s, puis temps mort ${fmt(v.deadTime!)} s déclarés. KT1 doit ouvrir l’étoile avant de fermer le triangle ; notice, temps réels des contacteurs et accélération à vérifier. Aucun réglage conseillé ni simulation.` : 'Durée étoile, temps mort positif et notice du temporisateur étoile-triangle à renseigner. Aucun délai implicite ; un temporisateur ordinaire n’est pas supposé garantir la transition ouverte.' },
      { label: 'Verrouillages électriques croisés', status: locked ? 'info' : 'fail', detail: locked ? 'KM3 NF en série avec KM2 ; KM2 NF en série avec KM3. La présence dessinée ne valide pas le matériel.' : 'Verrouillage croisé retiré : commande incomplète, aucune autorisation de mise en service.' },
      { label: 'Verrouillage mécanique KM2/KM3', status: 'warn', detail: mechanical ? `Déclaré : ${v.interlockReference}. Compatibilité, montage et essais à vérifier ; ce n’est pas une validation.` : 'Verrouillage mécanique KM2/KM3 non documenté. Il reste distinct des verrouillages électriques et du temps mort.' },
      { label: 'Raccordements déclarés', status: t.missing.length ? 'warn' : 'info', detail: t.missing.length ? `Liaisons absentes : ${t.missing.map(c => c.label).join(', ')}.` : 'Toutes les liaisons pédagogiques sont représentées ; états au repos, aucune simulation.' },
      { label: 'Documentation des appareils', status: 'warn', detail: undocumented.length ? `Notices à renseigner : ${undocumented.join(', ')}. Aucun calibre ni réglage de relais choisi.` : 'Notices saisies : catégorie d’emploi, coordination, bobines et réglage du relais en ligne à vérifier.' },
      { label: 'Sécurité machine', status: 'warn', detail: 'S0 est un arrêt de service, pas un arrêt d’urgence validé. Protection de commande, consignation, sécurité machine et validation humaine indispensables.' },
      { label: 'Repérage borne à borne', status: 'warn', detail: `${schedule.filter(w => !w.documented).length} liaison(s) avec repères constructeur à renseigner. U1/V1/W1/U2/V2/W2 sont pédagogiques ; les enroulements ne sont pas des fils externes.` },
    ],
    steps: [
      ...base.steps.filter(s => s.title === 'Courant théorique du moteur'),
      { title: 'Puissance et six bornes', formula: 'L1/L2/L3 → Q1 → KM1 → F1 en ligne → U1/V1/W1 ; PE → carcasse', detail: 'Enroulements U1–U2, V1–V2, W1–W2. F1 est en ligne dans ce modèle ; aucun facteur de réglage de montage dans le triangle appliqué.' },
      { title: 'Étoile', formula: 'KM1 + KM2 ; U2 = V2 = W2 via KM2, KM3 ouvert', detail: 'KM2 réunit les trois extrémités. Le point étoile n’est ni le neutre réseau ni le PE. Les barrettes fixes du bornier ne sont pas supposées conservées.' },
      { title: 'Transition puis triangle', formula: 'KM2 ouvre → temps mort déclaré → KM3 ferme ; U1–W2, V1–U2, W1–V2', detail: 'KM1 reste alimenté, KM2 et KM3 ne doivent jamais fermer ensemble. Temporisateur étoile-triangle à transition ouverte et verrouillage mécanique à vérifier d’après notices.' },
      { title: 'Commande', formula: 'S0 NF → F1 NF → (S1 NO ∥ KM1 NO) → KM1 et KT1 ; KT1 étoile NF → KM3 NF → KM2 ; KT1 triangle NO → KM2 NF → KM3', detail: 'Retour des quatre bobines vers la source indépendante, distinct du PE. Contacts temporisés spécifiques au KT1 déclaré ; absence de simulation ou de contrôle réel des temps.' },
      ...schedule.map(w => ({ title: `Liaison ${w.wireRef} · ${w.conductor}`, formula: `${w.fromLabel} → ${w.toLabel}`, detail: `${w.from} → ${w.to}. ${w.documented ? 'Repères saisis, à vérifier.' : 'Repères constructeur à renseigner.'} Section, couleur réelle et longueur à étudier.` })),
    ],
    table: { head: ['Repère', 'Fonction', 'Notice'], rows: [['Q1', 'Protection', v.protection], ['KM1', 'Ligne et auto-maintien', v.contactor], ['KM2', 'Étoile, auxiliaire NF', v.starContactor], ['KM3', 'Triangle, auxiliaire NF', v.deltaContactor], ['F1', 'Relais en ligne, auxiliaire NF', v.thermal], ['KT1', 'Temporisateur étoile-triangle à temps mort', v.timerReference], ['M1', 'Moteur à six bornes', v.motorReference]].map(row => row.map(cell => cell || 'À renseigner')) },
    hypotheses: ['Moteur triphasé à six bornes accessibles, fonctionnement final en triangle à la tension réseau ; conditions à confirmer sur plaque.', 'Transition ouverte, KM1 ligne, KM2 étoile, KM3 triangle, relais F1 en ligne ; retour de commande distinct du PE.', 'Symboles simplifiés au repos. Les contacts et les enroulements sont internes aux appareils, pas des liaisons externes.', 'Données initiales moteur/sources = exemples modifiables ; aucune durée, notice ou tension triangle de plaque préremplie.'],
    limits: ['Modèle pédagogique, pas de simulation ni de plan d’exécution ou validation réglementaire.', 'Aucun calcul de courant de démarrage, couple, accélération, chute transitoire ou choix automatique de temporisation, protections et sections.', 'Aucune validation de compatibilité constructeur, interverrouillage ou sécurité machine. Les dessins restent consultables même si les conditions sont incompatibles, avec défaut signalé.', 'Le PDF contient le rapport, pas le dessin. Variateurs, transition fermée et édition libre hors de ce modèle.'],
    references: [v.reference || 'Notices moteur, contacteurs, auxiliaires, temporisateur, verrouillage et protections à fournir.', ...(v.motorReference ? [v.motorReference] : []), ...(v.timerReference ? [v.timerReference] : [])],
  };
}
export const starDeltaDef: CalcDef<StarDeltaValues> = {
  kind: 'schema-etoile-triangle', title: 'Commande et puissance · étoile-triangle', description: 'Six bornes moteur, trois contacteurs et temporisateur à transition ouverte. Modèle pédagogique indépendant à documenter, sans simulation électrique.', defaults: DEFAULT_STAR_DELTA,
  fields: [
    { key: 'voltage', label: 'Tension de puissance entre phases', type: 'number', unit: 'V' },
    { key: 'power', label: 'Puissance utile du moteur', type: 'number', unit: 'kW' },
    { key: 'eta', label: 'Rendement', type: 'number', unit: '%' },
    { key: 'cosphi', label: 'Facteur de puissance', type: 'number', step: 0.01 },
    { key: 'commandVoltage', label: 'Tension de commande', type: 'number', unit: 'V' },
    { key: 'commandType', label: 'Source de commande indépendante', type: 'select', options: [{ value: 'dc', label: 'Courant continu · + / 0 V' }, { value: 'ac', label: 'Courant alternatif · aller / retour' }] },
  ], compute: starDeltaReport,
};
