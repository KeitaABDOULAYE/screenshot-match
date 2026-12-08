import { deriveVoltage, fmt, need, SYSTEM_OPTIONS, type CalcDef, type System } from "./types";
import { INSULATION_OPTIONS, MATERIAL_LABELS, MATERIAL_OPTIONS, METHOD_OPTIONS, nextRating, REF_52, type Insulation, type Material, type Method } from "./tables";
import { sizeCable } from "./cable";
import { CalcError } from "./types";

/** Intensité nominale : In = Pu / (√3 × U × η × cosφ) en triphasé, Pu / (U × η × cosφ) en monophasé. */
export function motorCurrent(system: System, voltage: number, powerKw: number, eta: number, cosphi: number): number {
  return (powerKw * 1000) / ((system === "mono" ? 1 : Math.sqrt(3)) * voltage * eta * cosphi);
}

export interface MotorInput {
  system: string;
  voltage: number;
  power: number;
  cosphi: number;
  eta: number;
  start: string;
  material: string;
  insulation: string;
  method: string;
  ambient: number;
  grouped: number;
  length: number;
}

const STARTS: Record<string, { label: string; inrush: string }> = {
  direct: { label: "Démarrage direct", inrush: "environ 5 à 8 × In" },
  yd: { label: "Étoile-triangle", inrush: "environ 2 à 3 × In (un tiers du démarrage direct)" },
  soft: { label: "Démarreur progressif ou variateur", inrush: "limité par le réglage de l'appareil" },
};

export const motorDef: CalcDef<MotorInput> = {
  kind: "moteurs",
  title: "Dimensionnement des moteurs",
  description: "Intensité nominale, choix des protections et section du câble d'alimentation d'un moteur.",
  defaults: { system: "tri", voltage: 400, power: 7.5, cosphi: 0.85, eta: 88, start: "direct", material: "cu", insulation: "pvc", method: "C", ambient: 30, grouped: 1, length: 30 },
  derive: deriveVoltage,
  fields: [
    { key: "system", label: "Réseau", type: "select", options: SYSTEM_OPTIONS },
    { key: "voltage", label: "Tension", type: "number", unit: "V" },
    { key: "power", label: "Puissance utile du moteur", type: "number", unit: "kW", hint: "Puissance mécanique indiquée sur la plaque." },
    { key: "cosphi", label: "Facteur de puissance cos φ", type: "number", step: 0.01 },
    { key: "eta", label: "Rendement η", type: "number", unit: "%" },
    { key: "start", label: "Mode de démarrage", type: "select", options: Object.entries(STARTS).map(([value, s]) => ({ value, label: s.label })) },
    { key: "material", label: "Âme du câble", type: "select", options: MATERIAL_OPTIONS },
    { key: "insulation", label: "Isolant", type: "select", options: INSULATION_OPTIONS },
    { key: "method", label: "Mode de pose", type: "select", options: METHOD_OPTIONS },
    { key: "ambient", label: "Température ambiante", type: "number", unit: "°C" },
    { key: "grouped", label: "Circuits groupés", type: "number" },
    { key: "length", label: "Longueur du câble", type: "number", unit: "m" },
  ],
  compute(v) {
    const system = v.system as System;
    const material = v.material as Material;
    const voltage = need(v.voltage, "Tension");
    const power = need(v.power, "Puissance");
    const cosphi = need(v.cosphi, "cos φ", { max: 1 });
    const eta = need(v.eta, "Rendement", { max: 100 }) / 100;
    const In = motorCurrent(system, voltage, power, eta, cosphi);
    const am = nextRating(In);
    if (am === undefined) throw new CalcError("Intensité supérieure à 630 A : hors du domaine couvert par cet outil.");
    const cable = sizeCable({
      system, voltage, current: In, cosphi, material,
      insulation: v.insulation as Insulation, method: v.method as Method,
      ambient: need(v.ambient, "Température ambiante", { min: -10 }),
      grouped: need(v.grouped, "Circuits groupés", { min: 1, strict: false, max: 9 }),
      length: need(v.length, "Longueur"), maxDropPct: 5, protection: In,
    });
    const start = STARTS[v.start] ?? { label: "Démarrage direct", inrush: "environ 5 à 8 × In" };
    return {
      summary: [
        { label: "Intensité nominale In", value: `${fmt(In, 1)} A` },
        { label: "Puissance absorbée", value: `${fmt(power / eta)} kW` },
        { label: "Relais thermique", value: `réglé à ${fmt(In, 1)} A` },
        { label: "Fusibles aM", value: `${am} A` },
        { label: "Contacteur (AC-3)", value: `Ie ≥ ${fmt(In, 1)} A` },
        { label: "Section du câble", value: `${fmt(cable.section, 1)} mm² ${MATERIAL_LABELS[material]}` },
        { label: "Chute de tension en régime", value: `${fmt(cable.pct)} %` },
        { label: "Courant de démarrage", value: start.inrush },
      ],
      checks: [
        { label: "Câble protégé par le relais thermique", status: "ok", detail: `Réglage ${fmt(In, 1)} A ≤ Iz = ${fmt(cable.iz, 1)} A` },
        { label: "Chute de tension en régime établi", status: "ok", detail: `${fmt(cable.pct)} % ≤ 5 %` },
        { label: "Chute de tension au démarrage", status: "info", detail: "Non calculée : à vérifier pour les longues lignes (la tension aux bornes doit permettre le démarrage)." },
      ],
      steps: [
        { title: "Intensité nominale", formula: system === "mono" ? "In = Pu / (U × η × cos φ)" : "In = Pu / (√3 × U × η × cos φ)", detail: `Pu = ${fmt(power)} kW, U = ${fmt(voltage, 0)} V, η = ${fmt(eta)}, cos φ = ${fmt(cosphi)} → In = ${fmt(In, 1)} A` },
        { title: "Protection contre les surcharges", formula: "Relais thermique (ou disjoncteur moteur) réglé à In", detail: `Choisir une plage de réglage contenant ${fmt(In, 1)} A.` },
        { title: "Protection contre les courts-circuits", formula: "Fusibles aM de calibre immédiatement ≥ In, ou disjoncteur magnétique", detail: `Fusibles aM ${am} A. Avec un disjoncteur moteur magnéto-thermique, les deux fonctions sont réunies.` },
        { title: "Câble d'alimentation", formula: "Iz = Iz0 × k1 × k2 ≥ In et ΔU ≤ 5 %", detail: `k1 = ${fmt(cable.kTemp, 3)}, k2 = ${fmt(cable.kGroup)} → ${fmt(cable.section, 1)} mm² (Iz = ${fmt(cable.iz, 1)} A, ΔU = ${fmt(cable.dU)} V)` },
      ],
      hypotheses: [
        "Moteur asynchrone en service continu (S1), valeurs de plaque à pleine charge.",
        `${start.label} : courant de démarrage ${start.inrush} (ordre de grandeur).`,
        "Surcharges protégées par relais thermique ou disjoncteur moteur réglé à In.",
      ],
      limits: [
        "Utilisez en priorité l'intensité lue sur la plaque signalétique du moteur.",
        "La coordination contacteur / relais / protection (type 1 ou 2) se vérifie dans les tableaux du fabricant.",
        "Démarrages fréquents, longs ou services intermittents demandent une étude spécifique.",
      ],
      references: [REF_52, "NF EN 60947-4-1 : contacteurs et démarreurs de moteurs.", "NF EN 60034-1 : machines électriques tournantes."],
    };
  },
};
