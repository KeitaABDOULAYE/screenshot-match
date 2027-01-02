import { DEFAULT_INDUSTRIAL, industrialReport, type IndustrialValues } from './industrial';
import { CalcError, need, type CalcDef, type ReportBody } from './types';

export const DRIVE_CONNECTIONS = [{ key: 'input', label: 'Réseau vers Q1 et variateur' }, { key: 'output', label: 'Sortie variateur vers moteur' }, { key: 'drivePE', label: 'PE du variateur' }, { key: 'motorPE', label: 'PE du moteur' }] as const;
export type DriveConnection = typeof DRIVE_CONNECTIONS[number]['key'];
export interface DriveValues extends Omit<IndustrialValues, 'connections'> {
  connections: Record<DriveConnection, boolean>; driveReference: string; motorReference: string;
  inputVoltage: number | null; outputVoltage: number | null; outputCurrent: number | null; plateCurrent: number | null;
  compatibility: 'unknown' | 'yes' | 'no'; commandMode: 'unknown' | 'local' | 'remote'; commandReference: string;
}
export const DEFAULT_DRIVE: DriveValues = { ...DEFAULT_INDUSTRIAL, connections: { input: true, output: true, drivePE: true, motorPE: true }, driveReference: '', motorReference: '', inputVoltage: null, outputVoltage: null, outputCurrent: null, plateCurrent: null, compatibility: 'unknown', commandMode: 'unknown', commandReference: '' };
export interface DriveWire { id: string; wireRef: string; connection: DriveConnection; from: string; to: string; conductor: 'L1' | 'L2' | 'L3' | 'U' | 'V' | 'W' | 'PE'; points: string }
/** AC input and synthesized motor output are distinct; no internal wire bridges the drive. */
export function driveTopology(v: DriveValues) {
  const all: DriveWire[] = [];
  const add = (connection: DriveConnection, from: string, to: string, conductor: DriveWire['conductor'], points: string) => all.push({ id: `${from}>${to}`, wireRef: `W${String(all.length + 1).padStart(2, '0')}`, connection, from, to, conductor, points });
  for (const [i, phase] of (['L1', 'L2', 'L3'] as const).entries()) {
    const x = 170 + i * 140, output = (['U', 'V', 'W'] as const)[i]!;
    add('input', `source:${phase}`, `Q1:in:${phase}`, phase, `${x},95 ${x},140`);
    add('input', `Q1:out:${phase}`, `VFD1:in:${phase}`, phase, `${x},190 ${x},270`);
    add('output', `VFD1:out:${output}`, `M1:${output}`, output, `${x},440 ${x},570`);
  }
  add('drivePE', 'terre:PE', 'VFD1:PE', 'PE', '650,95 650,355 520,355');
  add('motorPE', 'terre:PE', 'M1:PE', 'PE', '650,95 650,630 480,630');
  return { wires: all.filter(w => v.connections[w.connection] === true), missing: DRIVE_CONNECTIONS.filter(c => v.connections[c.key] !== true), terminals: [...new Set(all.flatMap(w => [w.from, w.to]))] };
}
export function driveWiringSchedule(v: DriveValues) {
  return driveTopology(v).wires.map(w => ({ ...w, fromLabel: v.terminalLabels?.[w.from]?.trim() || w.from, toLabel: v.terminalLabels?.[w.to]?.trim() || w.to, documented: !!v.terminalLabels?.[w.from]?.trim() && !!v.terminalLabels?.[w.to]?.trim() }));
}
export function driveReport(v: DriveValues): ReportBody {
  const base = industrialReport({ ...v, connections: DEFAULT_INDUSTRIAL.connections });
  if (!['unknown', 'yes', 'no'].includes(v.compatibility) || !['unknown', 'local', 'remote'].includes(v.commandMode)) throw new CalcError('Déclaration du variateur invalide.');
  for (const [n, label] of [[v.inputVoltage, 'Tension assignée d’entrée'], [v.outputVoltage, 'Tension moteur de plaque'], [v.outputCurrent, 'Courant de sortie assigné'], [v.plateCurrent, 'Courant moteur de plaque']] as const) if (n !== null) need(n, label);
  const t = driveTopology(v), schedule = driveWiringSchedule(v);
  if (t.terminals.some(key => (v.terminalLabels?.[key]?.length ?? 0) > 60)) throw new CalcError('Les repères de bornes sont limités à 60 caractères.');
  const mismatch = v.compatibility === 'no' || (v.inputVoltage !== null && v.inputVoltage !== v.voltage) || (v.outputCurrent !== null && v.plateCurrent !== null && v.outputCurrent < v.plateCurrent);
  const complete = v.compatibility === 'yes' && v.inputVoltage !== null && v.outputVoltage !== null && v.outputCurrent !== null && v.plateCurrent !== null && !!v.driveReference.trim() && !!v.motorReference.trim();
  return {
    summary: [{ label: 'Architecture', value: 'Variateur · entrée et sortie triphasées' }, ...base.summary.filter(s => s.label === 'Courant théorique à pleine charge'), { label: 'Commande déclarée', value: v.commandMode === 'local' ? 'Clavier local' : v.commandMode === 'remote' ? 'Commande externe à étudier' : 'À renseigner' }, { label: 'Liaisons retirées', value: String(t.missing.length) }],
    checks: [
      { label: 'Compatibilité déclarée', status: mismatch ? 'fail' : 'warn', detail: mismatch ? 'Incompatibilité déclarée, tension réseau discordante ou courant de sortie inférieur au courant moteur de plaque. Ne pas utiliser cette association sans nouvelle étude.' : complete ? 'Données déclarées complètes ; plage de sortie, couplage, surcharge, déclassements et aptitude moteur à vérifier. Aucune compatibilité fabricant validée.' : 'Renseigner notices, tensions, courants de plaque et compatibilité moteur/variateur. Aucune sélection automatique.' },
      { label: 'Commande et sécurité', status: 'warn', detail: v.commandMode === 'local' && v.commandReference.trim() ? `Clavier local déclaré : ${v.commandReference}. Arrêt, redémarrage et paramètres à vérifier. Aucun circuit de sécurité validé.` : v.commandMode === 'remote' ? 'Commande externe déclarée mais non dessinée : logique source/puits, alimentation, communs, entrées et paramètres à étudier selon notice. Aucun pont ni bornier implicite.' : 'Mode et notice de commande à renseigner. Aucun arrêt/marche externe ni paramètre supposé.' },
      { label: 'Raccordements déclarés', status: t.missing.length ? 'warn' : 'info', detail: t.missing.length ? `Liaisons absentes : ${t.missing.map(c => c.label).join(', ')}.` : 'Toutes les liaisons de puissance pédagogiques sont représentées ; aucune simulation.' },
      { label: 'Protection et CEM', status: 'warn', detail: 'Protection amont, différentiel éventuel, filtres, blindage, câble moteur, longueur admissible et raccordements CEM à définir d’après notice. Le blindage ne remplace pas le PE.' },
      { label: 'Sortie variateur et consignation', status: 'warn', detail: 'Aucun contacteur de démarrage ni étoile-triangle en sortie dans ce modèle. Toute coupure ou commutation de sortie exige une étude fabricant. Bus continu : respecter le temps de décharge et vérifier l’absence de tension selon notice.' },
      { label: 'Repérage constructeur', status: 'warn', detail: `${schedule.filter(w => !w.documented).length} liaison(s) avec repères à renseigner. L1/L2/L3 et U/V/W sont pédagogiques ; les sorties ne sont pas les phases réseau traversantes.` },
    ],
    steps: [...base.steps.filter(s => s.title === 'Courant théorique du moteur').map(s => ({ ...s, detail: `${s.detail} Ce courant théorique n’est ni le courant d’entrée du variateur ni un critère suffisant de sélection.` })),
      { title: 'Entrée et sortie distinctes', formula: 'Réseau L1/L2/L3 → Q1 → VFD1 ; VFD1 U/V/W → M1 ; PE → VFD1 et M1', detail: 'Le variateur est un appareil de conversion ; aucune liaison électrique artificielle ne traverse son symbole. Entrée triphasée uniquement dans ce modèle.' },
      { title: 'Données de plaque et commande', formula: 'Notices → entrée compatible → sortie adaptée au moteur → paramètres à vérifier', detail: 'Tension moteur de plaque non assimilée à une tension de sortie garantie. Fréquence, vitesse, rampes, protection thermique et comportement d’arrêt non calculés ni recommandés.' },
      ...schedule.map(w => ({ title: `Liaison ${w.wireRef} · ${w.conductor}`, formula: `${w.fromLabel} → ${w.toLabel}`, detail: `${w.from} → ${w.to}. Sections, couleurs réelles et longueurs à définir ; repères saisis à vérifier.` }))],
    table: { head: ['Appareil', 'Fonction', 'Notice'], rows: [['Q1', 'Protection amont', v.protection || 'À renseigner'], ['VFD1', 'Variateur triphasé', v.driveReference || 'À renseigner'], ['M1', v.motorName, v.motorReference || 'À renseigner'], ['Commande', v.commandMode, v.commandReference || 'À renseigner']] },
    hypotheses: ['Réseau triphasé, un variateur et un moteur triphasé ; pas de neutre de puissance ni de liaison sortie-réseau.', 'Données moteur/réseau initiales = exemples modifiables ; notices et valeurs assignées non préremplies.', 'PE séparé du blindage et des communs de commande. Commande externe non représentée dans ce premier lot.'],
    limits: ['Modèle pédagogique, aucune simulation, validation réglementaire ou plan d’exécution.', 'Aucun choix automatique de variateur, protections, filtres, sections, couplage, fréquence, rampes ou sécurité STO.', 'Courant d’entrée, harmoniques, surcharge, déclassements, CEM et compatibilité fabricant non calculés.', 'PDF : rapport sans dessin. Variateur monophasé, bus continu, freinage et câblage de commande externe hors de ce modèle.'],
    references: [v.reference || 'Notices du variateur, moteur, protections et commande à fournir.', ...(v.driveReference ? [v.driveReference] : []), ...(v.motorReference ? [v.motorReference] : [])],
  };
}
export const driveDef: CalcDef<DriveValues> = { kind: 'schema-variateur', title: 'Puissance et documentation · variateur', description: 'Entrée réseau et sortie moteur triphasées, PE distinct, notices et commande déclarées. Modèle pédagogique sans sélection automatique ni simulation.', defaults: DEFAULT_DRIVE, fields: [
  { key: 'voltage', label: 'Tension réseau entre phases', type: 'number', unit: 'V' }, { key: 'power', label: 'Puissance utile du moteur', type: 'number', unit: 'kW' }, { key: 'eta', label: 'Rendement', type: 'number', unit: '%' }, { key: 'cosphi', label: 'Facteur de puissance', type: 'number', step: 0.01 },
], compute: driveReport };
