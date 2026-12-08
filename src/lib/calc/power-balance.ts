import { CalcError, deriveVoltage, fmt, need, SYSTEM_OPTIONS, type CalcDef, type System } from "./types";

export interface Receiver {
  name: string;
  power: number;
  qty: number;
  cosphi: number;
  ku: number;
}

export interface BalanceInput {
  system: string;
  voltage: number;
  ks: number;
  rows: Receiver[];
}

export interface BalanceResult {
  installed: number;
  used: number;
  p: number;
  q: number;
  s: number;
  cosphi: number;
  current: number;
}

/** Bilan de puissance : Pu = Σ(P·n·ku), Qu = Σ(P·n·ku·tanφ), appelée = ks × utilisée, S = √(P² + Q²). */
export function powerBalance(system: System, voltage: number, ks: number, rows: Receiver[]): BalanceResult {
  let installed = 0;
  let used = 0;
  let qUsed = 0;
  for (const r of rows) {
    const p = r.power * r.qty;
    installed += p;
    used += p * r.ku;
    qUsed += p * r.ku * Math.tan(Math.acos(r.cosphi));
  }
  const p = used * ks;
  const q = qUsed * ks;
  const s = Math.sqrt(p * p + q * q);
  const current = (s * 1000) / ((system === "mono" ? 1 : Math.sqrt(3)) * voltage);
  return { installed, used, p, q, s, cosphi: s > 0 ? p / s : 1, current };
}

export const balanceDef: CalcDef<BalanceInput> = {
  kind: "bilan-puissance",
  title: "Bilan de puissance",
  description: "Puissance installée, utilisée et appelée d'un tableau à partir de la liste des récepteurs.",
  defaults: {
    system: "tri", voltage: 400, ks: 0.8,
    rows: [
      { name: "Éclairage", power: 2, qty: 1, cosphi: 0.95, ku: 1 },
      { name: "Prises de courant", power: 3.5, qty: 4, cosphi: 0.9, ku: 0.2 },
      { name: "Moteur pompe", power: 5.5, qty: 1, cosphi: 0.85, ku: 0.75 },
    ],
  },
  derive: deriveVoltage,
  fields: [
    { key: "system", label: "Réseau", type: "select", options: SYSTEM_OPTIONS },
    { key: "voltage", label: "Tension nominale", type: "number", unit: "V" },
    { key: "ks", label: "Coefficient de simultanéité ks", type: "number", step: 0.05, hint: "Repères usuels pour un tableau : 2-3 circuits 0,9 ; 4-5 circuits 0,8 ; 6-9 circuits 0,7 ; 10 et plus 0,6." },
  ],
  compute(v) {
    const system = v.system as System;
    const voltage = need(v.voltage, "Tension");
    const ks = need(v.ks, "Coefficient de simultanéité", { max: 1 });
    if (v.rows.length === 0) throw new CalcError("Ajoutez au moins un récepteur.");
    v.rows.forEach((r, i) => {
      const n = r.name.trim() || `Récepteur ${i + 1}`;
      need(r.power, `Puissance de « ${n} »`);
      need(r.qty, `Quantité de « ${n} »`);
      need(r.cosphi, `cos φ de « ${n} »`, { max: 1 });
      need(r.ku, `ku de « ${n} »`, { max: 1 });
    });
    const b = powerBalance(system, voltage, ks, v.rows);
    return {
      summary: [
        { label: "Puissance installée", value: `${fmt(b.installed)} kW` },
        { label: "Puissance d'utilisation", value: `${fmt(b.used)} kW` },
        { label: "Puissance active appelée", value: `${fmt(b.p)} kW` },
        { label: "Puissance réactive appelée", value: `${fmt(b.q)} kvar` },
        { label: "Puissance apparente appelée", value: `${fmt(b.s)} kVA` },
        { label: "Facteur de puissance global", value: fmt(b.cosphi) },
        { label: "Courant d'emploi du tableau", value: `${fmt(b.current, 1)} A` },
      ],
      checks: [
        b.cosphi < 0.93
          ? { label: "Facteur de puissance", status: "warn", detail: `cos φ global = ${fmt(b.cosphi)} : une compensation d'énergie réactive peut être étudiée.` }
          : { label: "Facteur de puissance", status: "ok", detail: `cos φ global = ${fmt(b.cosphi)}.` },
      ],
      table: {
        head: ["Récepteur", "P unit. (kW)", "Qté", "cos φ", "ku", "P utilisée (kW)"],
        rows: v.rows.map((r, i) => [
          r.name.trim() || `Récepteur ${i + 1}`, fmt(r.power), fmt(r.qty, 0), fmt(r.cosphi), fmt(r.ku), fmt(r.power * r.qty * r.ku),
        ]),
      },
      steps: [
        { title: "Puissance d'utilisation", formula: "Pu = Σ (P × n × ku)", detail: `Pu = ${fmt(b.used)} kW pour ${fmt(b.installed)} kW installés` },
        { title: "Puissance appelée", formula: "Pa = ks × Pu ; Qa = ks × Σ (P × n × ku × tan φ)", detail: `ks = ${fmt(ks)} → Pa = ${fmt(b.p)} kW, Qa = ${fmt(b.q)} kvar` },
        { title: "Puissance apparente", formula: "S = √(Pa² + Qa²) ; cos φ = Pa / S", detail: `S = ${fmt(b.s)} kVA, cos φ = ${fmt(b.cosphi)}` },
        { title: "Courant d'emploi", formula: system === "mono" ? "Ib = S / U" : "Ib = S / (√3 × U)", detail: `U = ${fmt(voltage, 0)} V → Ib = ${fmt(b.current, 1)} A` },
      ],
      hypotheses: [
        "Les puissances saisies sont les puissances actives absorbées par les récepteurs.",
        "ku traduit le régime réel d'utilisation de chaque récepteur ; ks le foisonnement des récepteurs du tableau.",
        "Réseau triphasé équilibré.",
      ],
      limits: [
        "Les coefficients ku et ks dépendent de l'installation réelle : justifiez-les par l'usage et l'expérience.",
        "Aucune réserve d'extension n'est ajoutée : prévoyez-la séparément (souvent 10 à 20 %).",
      ],
      references: ["Guide UTE C 15-105 : détermination des puissances et coefficients d'utilisation et de simultanéité."],
    };
  },
};
