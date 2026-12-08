import { CalcError, deriveVoltage, fmt, need, SYSTEM_OPTIONS, type CalcDef, type System } from "./types";
import { LAMBDA, MATERIAL_LABELS, MATERIAL_OPTIONS, REF_52, RHO1, SECTION_OPTIONS, type Material } from "./tables";

export interface DropArgs {
  system: System;
  voltage: number;
  current: number;
  length: number;
  section: number;
  material: Material;
  cosphi: number;
}

/**
 * Chute de tension : ΔU = b · Ib · L · (ρ1/S · cosφ + λ · sinφ)
 * b = 2 en monophasé, √3 en triphasé (tension entre phases).
 */
export function voltageDrop(a: DropArgs): { dU: number; pct: number; r: number; x: number } {
  const b = a.system === "mono" ? 2 : Math.sqrt(3);
  const sin = Math.sqrt(Math.max(0, 1 - a.cosphi * a.cosphi));
  const r = RHO1[a.material] / a.section;
  const dU = b * a.current * a.length * (r * a.cosphi + LAMBDA * sin);
  return { dU, pct: (dU / a.voltage) * 100, r, x: LAMBDA };
}

export const DROP_LIMITS = [
  { value: "3", label: "Éclairage, réseau public BT — 3 %" },
  { value: "5", label: "Autres usages, réseau public BT — 5 %" },
  { value: "6", label: "Éclairage, poste privé — 6 %" },
  { value: "8", label: "Autres usages, poste privé — 8 %" },
];

export interface DropInput {
  system: string;
  voltage: number;
  current: number;
  length: number;
  section: string;
  material: string;
  cosphi: number;
  limit: string;
}

export const voltageDropDef: CalcDef<DropInput> = {
  kind: "chute-tension",
  title: "Chute de tension",
  description: "Chute de tension d'une canalisation en volts et en pourcentage, comparée à la limite retenue.",
  defaults: { system: "mono", voltage: 230, current: 16, length: 25, section: "2.5", material: "cu", cosphi: 0.9, limit: "5" },
  derive: deriveVoltage,
  fields: [
    { key: "system", label: "Réseau", type: "select", options: SYSTEM_OPTIONS },
    { key: "voltage", label: "Tension nominale", type: "number", unit: "V", hint: "Entre phase et neutre en monophasé, entre phases en triphasé." },
    { key: "current", label: "Courant d'emploi Ib", type: "number", unit: "A" },
    { key: "length", label: "Longueur de la canalisation", type: "number", unit: "m", hint: "Longueur simple (aller)." },
    { key: "section", label: "Section des conducteurs", type: "select", options: SECTION_OPTIONS },
    { key: "material", label: "Âme", type: "select", options: MATERIAL_OPTIONS },
    { key: "cosphi", label: "Facteur de puissance cos φ", type: "number", step: 0.01 },
    { key: "limit", label: "Limite admise", type: "select", options: DROP_LIMITS },
  ],
  compute(v) {
    const system = v.system as System;
    const material = v.material as Material;
    const args: DropArgs = {
      system,
      material,
      voltage: need(v.voltage, "Tension"),
      current: need(v.current, "Courant d'emploi"),
      length: need(v.length, "Longueur"),
      section: Number(v.section),
      cosphi: need(v.cosphi, "cos φ", { max: 1 }),
    };
    if (material === "al" && args.section < 16)
      throw new CalcError("Pour l'aluminium, les sections prises en compte commencent à 16 mm².");
    const limit = Number(v.limit);
    const d = voltageDrop(args);
    const ok = d.pct <= limit;
    const b = system === "mono" ? "2" : "√3";
    return {
      summary: [
        { label: "Chute de tension", value: `${fmt(d.dU)} V` },
        { label: "Chute relative", value: `${fmt(d.pct)} %` },
        { label: "Limite retenue", value: `${fmt(limit, 0)} %` },
        { label: "Tension à l'arrivée", value: `${fmt(args.voltage - d.dU, 1)} V` },
      ],
      checks: [
        {
          label: "Chute de tension admissible",
          status: ok ? "ok" : "fail",
          detail: ok
            ? `${fmt(d.pct)} % ≤ ${fmt(limit, 0)} % : la limite retenue est respectée.`
            : `${fmt(d.pct)} % > ${fmt(limit, 0)} % : augmentez la section ou réduisez la longueur.`,
        },
      ],
      steps: [
        {
          title: "Résistance linéique",
          formula: "R = ρ1 / S",
          detail: `ρ1 = ${fmt(RHO1[material], 4)} Ω·mm²/m (${MATERIAL_LABELS[material]}), S = ${fmt(args.section, 1)} mm² → R = ${fmt(d.r * 1000, 3)} mΩ/m`,
        },
        {
          title: "Chute de tension",
          formula: `ΔU = ${b} × Ib × L × (R × cos φ + λ × sin φ)`,
          detail: `Ib = ${fmt(args.current)} A, L = ${fmt(args.length, 1)} m, λ = 0,08 mΩ/m → ΔU = ${fmt(d.dU)} V`,
        },
        {
          title: "Chute relative",
          formula: "ΔU % = 100 × ΔU / Un",
          detail: `Un = ${fmt(args.voltage, 0)} V → ${fmt(d.pct)} %`,
        },
      ],
      hypotheses: [
        "Résistivité prise à la température de service : ρ1 = 1,25 × ρ20.",
        "Réactance linéique conventionnelle λ = 0,08 mΩ/m.",
        "Charge concentrée en extrémité de ligne, régime équilibré en triphasé.",
      ],
      limits: [
        "La limite s'applique entre l'origine de l'installation et le point d'utilisation : additionnez les chutes des tronçons en série.",
        "Les chutes de tension au démarrage des moteurs ne sont pas évaluées.",
      ],
      references: [REF_52, "NF C 15-100, article 525 : limites de chute de tension (3 % / 5 % ou 6 % / 8 %)."],
    };
  },
};
