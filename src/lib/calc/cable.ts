import { CalcError, deriveVoltage, fmt, need, SYSTEM_OPTIONS, type CalcDef, type System } from "./types";
import {
  ampacity, GROUP_FACTORS, INSULATION_OPTIONS, MATERIAL_LABELS, MATERIAL_OPTIONS, METHOD_LABELS, METHOD_OPTIONS,
  nextRating, peSection, REF_52, SECTIONS, tempFactor, type Insulation, type Material, type Method,
} from "./tables";
import { DROP_LIMITS, voltageDrop } from "./voltage-drop";

export interface CableArgs {
  system: System;
  voltage: number;
  current: number;
  cosphi: number;
  material: Material;
  insulation: Insulation;
  method: Method;
  ambient: number;
  grouped: number;
  length: number;
  maxDropPct: number;
  /** Courant de réglage ou calibre imposé ; sinon calibre normalisé immédiatement ≥ Ib. */
  protection?: number;
}

export interface CableResult {
  In: number;
  kTemp: number;
  kGroup: number;
  k: number;
  thermalSection: number;
  section: number;
  iz0: number;
  iz: number;
  dU: number;
  pct: number;
  governing: "thermique" | "chute de tension";
  pe: number;
}

export function sizeCable(a: CableArgs): CableResult {
  const In = a.protection ?? nextRating(a.current);
  if (In === undefined) throw new CalcError("Courant d'emploi supérieur à 630 A : hors du domaine couvert par cet outil.");
  const kTemp = tempFactor(a.insulation, a.method, a.ambient);
  if (kTemp <= 0) throw new CalcError("La température ambiante dépasse la température admissible de l'isolant.");
  const kGroup = GROUP_FACTORS[Math.min(Math.max(Math.round(a.grouped), 1), GROUP_FACTORS.length) - 1] ?? 1;
  const k = kTemp * kGroup;
  const row = ampacity(a.material, a.insulation, a.method, a.system === "mono" ? 2 : 3);
  const thermalIdx = row.findIndex((iz0) => iz0 !== null && iz0 * k >= In);
  if (thermalIdx < 0)
    throw new CalcError("Aucune section jusqu'à 120 mm² ne convient : prévoyez plusieurs câbles en parallèle ou une étude détaillée.");
  for (let idx = thermalIdx; idx < SECTIONS.length; idx++) {
    const section = SECTIONS[idx] ?? 0;
    const iz0 = row[idx] ?? 0;
    const d = voltageDrop({ system: a.system, voltage: a.voltage, current: a.current, length: a.length, section, material: a.material, cosphi: a.cosphi });
    if (d.pct <= a.maxDropPct) {
      return {
        In, kTemp, kGroup, k, section, iz0, iz: iz0 * k, dU: d.dU, pct: d.pct,
        thermalSection: SECTIONS[thermalIdx] ?? section,
        governing: idx === thermalIdx ? "thermique" : "chute de tension",
        pe: peSection(section),
      };
    }
  }
  throw new CalcError("La chute de tension reste trop élevée même en 120 mm² : réduisez la longueur ou prévoyez une étude détaillée.");
}

export function loadCurrent(system: System, voltage: number, powerKw: number, cosphi: number): number {
  return (powerKw * 1000) / ((system === "mono" ? 1 : Math.sqrt(3)) * voltage * cosphi);
}

export interface CableInput {
  system: string;
  voltage: number;
  loadMode: string;
  power: number;
  current: number;
  cosphi: number;
  material: string;
  insulation: string;
  method: string;
  ambient: number;
  grouped: number;
  length: number;
  limit: string;
}

export const cableDef: CalcDef<CableInput> = {
  kind: "cables",
  title: "Dimensionnement des câbles",
  description: "Section normalisée selon le courant admissible, le mode de pose, la température et la chute de tension.",
  defaults: {
    system: "mono", voltage: 230, loadMode: "power", power: 3.5, current: 16, cosphi: 0.9, material: "cu",
    insulation: "pvc", method: "B", ambient: 30, grouped: 1, length: 25, limit: "5",
  },
  derive: deriveVoltage,
  fields: [
    { key: "system", label: "Réseau", type: "select", options: SYSTEM_OPTIONS },
    { key: "voltage", label: "Tension nominale", type: "number", unit: "V" },
    { key: "loadMode", label: "Charge définie par", type: "select", options: [{ value: "power", label: "Puissance active" }, { value: "current", label: "Courant d'emploi" }] },
    { key: "power", label: "Puissance active", type: "number", unit: "kW", show: (v) => v.loadMode === "power" },
    { key: "current", label: "Courant d'emploi Ib", type: "number", unit: "A", show: (v) => v.loadMode === "current" },
    { key: "cosphi", label: "Facteur de puissance cos φ", type: "number", step: 0.01 },
    { key: "material", label: "Âme", type: "select", options: MATERIAL_OPTIONS },
    { key: "insulation", label: "Isolant", type: "select", options: INSULATION_OPTIONS },
    { key: "method", label: "Mode de pose", type: "select", options: METHOD_OPTIONS },
    { key: "ambient", label: "Température ambiante", type: "number", unit: "°C", hint: "Température du sol pour une pose enterrée." },
    { key: "grouped", label: "Circuits groupés", type: "number", hint: "Nombre de circuits jointifs, celui-ci compris (1 à 9)." },
    { key: "length", label: "Longueur du câble", type: "number", unit: "m" },
    { key: "limit", label: "Chute de tension admise", type: "select", options: DROP_LIMITS },
  ],
  compute(v) {
    const system = v.system as System;
    const material = v.material as Material;
    const insulation = v.insulation as Insulation;
    const method = v.method as Method;
    const voltage = need(v.voltage, "Tension");
    const cosphi = need(v.cosphi, "cos φ", { max: 1 });
    const current = v.loadMode === "power"
      ? loadCurrent(system, voltage, need(v.power, "Puissance"), cosphi)
      : need(v.current, "Courant d'emploi");
    const grouped = need(v.grouped, "Circuits groupés", { min: 1, strict: false, max: 9 });
    const ambient = need(v.ambient, "Température ambiante", { min: -10 });
    const length = need(v.length, "Longueur");
    const maxDropPct = Number(v.limit);
    const r = sizeCable({ system, voltage, current, cosphi, material, insulation, method, ambient, grouped, length, maxDropPct });
    const ref = method === "D" ? 20 : 30;
    const max = insulation === "pvc" ? 70 : 90;
    return {
      summary: [
        { label: "Section proposée", value: `${fmt(r.section, 1)} mm² ${MATERIAL_LABELS[material]}` },
        { label: "Courant d'emploi Ib", value: `${fmt(current)} A` },
        { label: "Protection In", value: `${fmt(r.In, 0)} A` },
        { label: "Courant admissible Iz", value: `${fmt(r.iz, 1)} A` },
        { label: "Chute de tension", value: `${fmt(r.dU)} V — ${fmt(r.pct)} %` },
        { label: "Conducteur de protection", value: `${fmt(r.pe, 1)} mm² min.` },
      ],
      checks: [
        { label: "Ib ≤ In ≤ Iz", status: "ok", detail: `${fmt(current)} A ≤ ${fmt(r.In, 0)} A ≤ ${fmt(r.iz, 1)} A` },
        { label: "Chute de tension", status: "ok", detail: `${fmt(r.pct)} % ≤ ${fmt(maxDropPct, 0)} %` },
        {
          label: "Critère dimensionnant",
          status: "info",
          detail: r.governing === "thermique"
            ? "La section est imposée par le courant admissible."
            : `La section thermique (${fmt(r.thermalSection, 1)} mm²) a été augmentée pour respecter la chute de tension.`,
        },
      ],
      steps: [
        ...(v.loadMode === "power"
          ? [{ title: "Courant d'emploi", formula: system === "mono" ? "Ib = P / (U × cos φ)" : "Ib = P / (√3 × U × cos φ)", detail: `P = ${fmt(v.power)} kW, U = ${fmt(voltage, 0)} V, cos φ = ${fmt(cosphi)} → Ib = ${fmt(current)} A` }]
          : []),
        { title: "Calibre de protection", formula: "In = calibre normalisé immédiatement ≥ Ib", detail: `In = ${fmt(r.In, 0)} A` },
        { title: "Facteur de température", formula: "k1 = √((θmax − θa) / (θmax − θref))", detail: `θmax = ${max} °C, θa = ${fmt(ambient, 0)} °C, θref = ${ref} °C → k1 = ${fmt(r.kTemp, 3)}` },
        { title: "Facteur de groupement", formula: "k2 selon le nombre de circuits jointifs", detail: `${fmt(grouped, 0)} circuit(s) → k2 = ${fmt(r.kGroup)}` },
        { title: "Courant admissible", formula: "Iz = Iz0 × k1 × k2 ≥ In", detail: `Mode ${METHOD_LABELS[method]}. Iz0 (${fmt(r.section, 1)} mm²) = ${fmt(r.iz0, 1)} A → Iz = ${fmt(r.iz, 1)} A` },
        { title: "Chute de tension", formula: `ΔU = ${system === "mono" ? "2" : "√3"} × Ib × L × (ρ1/S × cos φ + λ × sin φ)`, detail: `L = ${fmt(length, 1)} m → ΔU = ${fmt(r.dU)} V soit ${fmt(r.pct)} %` },
        { title: "Conducteur de protection", formula: "S ≤ 16 : SPE = S ; 16 < S ≤ 35 : SPE = 16 ; S > 35 : SPE = S/2", detail: `SPE = ${fmt(r.pe, 1)} mm² (même métal que les phases)` },
      ],
      hypotheses: [
        `${system === "mono" ? "2" : "3"} conducteurs chargés, protection par disjoncteur (condition In ≤ Iz).`,
        "Courants admissibles de base à 30 °C dans l'air ou 20 °C dans le sol, résistivité thermique du sol 2,5 K·m/W.",
        "Facteur de groupement pour circuits jointifs en une couche ou en faisceau.",
        "Aluminium pris en compte à partir de 16 mm².",
      ],
      limits: [
        "La tenue aux courts-circuits et les longueurs maximales protégées ne sont pas vérifiées.",
        "Les harmoniques, le neutre chargé et les poses particulières (isolant thermique, plusieurs couches) ne sont pas pris en compte.",
        "Avec une protection par fusible gG, la condition devient In ≤ Iz / 1,10 (ou 1,31 en dessous de 16 A) : voir le module Protections.",
        "Vérifiez aussi les sections minimales imposées par l'usage du circuit.",
      ],
      references: [REF_52, "NF C 15-100, article 433 (surcharges), article 525 (chute de tension), tableau 54 (conducteur de protection)."],
    };
  },
};
