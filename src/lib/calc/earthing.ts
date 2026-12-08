import { fmt, need, type CalcDef } from "./types";

export type Electrode = "piquet" | "tranchee" | "boucle";

/** Résistance approchée d'une prise de terre : piquet vertical R = ρ/L ; conducteur horizontal ou boucle R = 2ρ/L. */
export function earthResistance(type: Electrode, rho: number, length: number, count = 1): number {
  if (type === "piquet") return rho / length / count;
  return (2 * rho) / length;
}

/** Résistance maximale en schéma TT : RA ≤ UL / IΔn. */
export function maxEarthResistance(ul: number, idnMilliAmp: number): number {
  return ul / (idnMilliAmp / 1000);
}

export interface EarthInput {
  electrode: string;
  soil: string;
  rho: number;
  length: number;
  count: number;
  idn: string;
  ul: string;
}

const SOILS = [
  { value: "50", label: "Terrain arable gras, remblai compact humide — 50 Ω·m" },
  { value: "500", label: "Terrain arable maigre, gravier, remblai grossier — 500 Ω·m" },
  { value: "3000", label: "Sol pierreux nu, sable sec, roche imperméable — 3 000 Ω·m" },
  { value: "custom", label: "Résistivité mesurée (à saisir)" },
];

export const earthDef: CalcDef<EarthInput> = {
  kind: "terre",
  title: "Mise à la terre",
  description: "Résistance estimée d'une prise de terre et vérification de sécurité avec la protection différentielle.",
  defaults: { electrode: "piquet", soil: "50", rho: 100, length: 2, count: 1, idn: "500", ul: "50" },
  fields: [
    { key: "electrode", label: "Prise de terre", type: "select", options: [
      { value: "piquet", label: "Piquet vertical" },
      { value: "tranchee", label: "Conducteur horizontal en tranchée" },
      { value: "boucle", label: "Boucle à fond de fouille" },
    ] },
    { key: "soil", label: "Nature du terrain", type: "select", options: SOILS },
    { key: "rho", label: "Résistivité du sol ρ", type: "number", unit: "Ω·m", show: (v) => v.soil === "custom" },
    { key: "length", label: "Longueur enterrée L", type: "number", unit: "m", hint: "Longueur d'un piquet, longueur de tranchée ou périmètre de la boucle." },
    { key: "count", label: "Nombre de piquets", type: "number", show: (v) => v.electrode === "piquet", hint: "Piquets reliés entre eux et espacés d'au moins leur longueur." },
    { key: "idn", label: "Sensibilité du différentiel de tête IΔn", type: "select", options: ["30", "100", "300", "500", "1000"].map((x) => ({ value: x, label: `${x} mA` })) },
    { key: "ul", label: "Tension limite de contact UL", type: "select", options: [{ value: "50", label: "50 V (conditions normales)" }, { value: "25", label: "25 V (locaux mouillés, chantiers)" }] },
  ],
  compute(v) {
    const type = v.electrode as Electrode;
    const rho = v.soil === "custom" ? need(v.rho, "Résistivité") : Number(v.soil);
    const length = need(v.length, "Longueur");
    const count = type === "piquet" ? Math.round(need(v.count, "Nombre de piquets", { min: 1, strict: false })) : 1;
    const r = earthResistance(type, rho, length, count);
    const ul = Number(v.ul);
    const idn = Number(v.idn);
    const rMax = maxEarthResistance(ul, idn);
    const ok = r <= rMax;
    return {
      summary: [
        { label: "Résistance de terre estimée", value: `${fmt(r, 1)} Ω` },
        { label: "Résistance maximale admise", value: `${fmt(rMax, 0)} Ω` },
        { label: "Tension de contact présumée", value: `${fmt(r * (idn / 1000), 1)} V` },
      ],
      checks: [
        {
          label: "RA × IΔn ≤ UL",
          status: ok ? "ok" : "fail",
          detail: ok
            ? `${fmt(r, 1)} Ω ≤ ${fmt(rMax, 0)} Ω : la condition de protection est respectée.`
            : `${fmt(r, 1)} Ω > ${fmt(rMax, 0)} Ω : améliorez la prise de terre (longueur, piquets supplémentaires) ou réduisez IΔn.`,
        },
        { label: "Mesure sur site", status: "info", detail: "La valeur réelle doit être mesurée (telluromètre) après réalisation et contrôlée périodiquement." },
      ],
      steps: [
        type === "piquet"
          ? { title: "Résistance d'un piquet", formula: "R = ρ / L ; n piquets espacés : R ≈ R1 / n", detail: `ρ = ${fmt(rho, 0)} Ω·m, L = ${fmt(length, 1)} m, n = ${count} → R = ${fmt(r, 1)} Ω` }
          : { title: "Résistance d'un conducteur enterré", formula: "R = 2 × ρ / L", detail: `ρ = ${fmt(rho, 0)} Ω·m, L = ${fmt(length, 1)} m → R = ${fmt(r, 1)} Ω` },
        { title: "Résistance maximale", formula: "RA ≤ UL / IΔn", detail: `UL = ${ul} V, IΔn = ${idn} mA → RA max = ${fmt(rMax, 0)} Ω` },
      ],
      hypotheses: [
        "Schéma de liaison à la terre TT, protection par dispositif différentiel.",
        "Formules approchées usuelles ; sol homogène de résistivité moyenne.",
        "Piquets multiples supposés espacés d'au moins leur longueur.",
      ],
      limits: [
        "La résistivité varie fortement avec l'humidité, le gel et la saison : l'estimation ne remplace jamais la mesure.",
        "Les sections du conducteur de terre et des liaisons équipotentielles ne sont pas calculées ici.",
        "Les schémas TN et IT relèvent d'autres vérifications (impédance de boucle de défaut).",
      ],
      references: ["NF C 15-100, article 411.5 (schéma TT) et partie 5-54 (mises à la terre).", "Guide UTE C 15-106 : conducteurs de protection et prises de terre."],
    };
  },
};
