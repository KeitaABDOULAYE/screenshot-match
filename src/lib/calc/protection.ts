import { CalcError, fmt, need, type CalcDef, type ReportCheck } from "./types";
import { nextRating, RCD_RATINGS } from "./tables";

/** Coefficient k3 des fusibles gG : condition In × k3 ≤ Iz (I2 = 1,9 In sous 16 A, 1,6 In à partir de 16 A). */
export function fuseK3(In: number): number {
  return In < 16 ? 1.31 : 1.1;
}

export const CURVES = {
  B: { min: 3, max: 5, use: "grandes longueurs de câble, faibles courants de court-circuit, charges résistives" },
  C: { min: 5, max: 10, use: "usage général : éclairage, prises de courant, charges courantes" },
  D: { min: 10, max: 20, use: "forts courants d'appel : moteurs, transformateurs" },
} as const;

export interface ProtectionResult {
  In: number;
  required: number;
  coordinated: boolean;
}

export function selectProtection(ib: number, iz: number, fuse: boolean): ProtectionResult {
  const In = nextRating(ib);
  if (In === undefined) throw new CalcError("Courant d'emploi supérieur à 630 A : hors du domaine couvert par cet outil.");
  const required = fuse ? In * fuseK3(In) : In;
  return { In, required, coordinated: required <= iz };
}

export interface ProtectionInput {
  current: number;
  iz: number;
  device: string;
  load: string;
  usage: string;
  rcdLoad: string;
}

const RCD_TYPES: Record<string, string> = {
  std: "Type AC : charges courantes sans composante continue.",
  electronic: "Type A : plaques de cuisson, lave-linge, recharge de véhicule en monophasé, appareils à électronique.",
  vfd: "Type B : variateurs de vitesse triphasés, onduleurs, recharge de véhicule en triphasé.",
};

export const protectionDef: CalcDef<ProtectionInput> = {
  kind: "protections",
  title: "Dimensionnement des protections",
  description: "Calibre normalisé, courbe de déclenchement, protection différentielle et coordination avec le câble.",
  defaults: { current: 14, iz: 21, device: "disjoncteur", load: "C", usage: "prises", rcdLoad: "std" },
  fields: [
    { key: "current", label: "Courant d'emploi Ib", type: "number", unit: "A" },
    { key: "iz", label: "Courant admissible du câble Iz", type: "number", unit: "A", hint: "Valeur corrigée (température, groupement) donnée par le module Câbles." },
    { key: "device", label: "Dispositif", type: "select", options: [
      { value: "disjoncteur", label: "Disjoncteur + interrupteur différentiel amont" },
      { value: "disjoncteur-diff", label: "Disjoncteur différentiel" },
      { value: "fusible", label: "Fusible gG + interrupteur différentiel amont" },
    ] },
    { key: "load", label: "Nature de la charge", type: "select", show: (v) => v.device !== "fusible", options: [
      { value: "C", label: "Usage général (éclairage, prises)" },
      { value: "D", label: "Fort courant d'appel (moteur, transformateur)" },
      { value: "B", label: "Grande longueur / faible court-circuit" },
    ] },
    { key: "usage", label: "Circuit", type: "select", options: [
      { value: "prises", label: "Prises ≤ 32 A, salle d'eau, extérieur, habitation" },
      { value: "autre", label: "Autre circuit" },
    ] },
    { key: "rcdLoad", label: "Appareils alimentés", type: "select", options: [
      { value: "std", label: "Charges courantes" },
      { value: "electronic", label: "Électronique / composante continue" },
      { value: "vfd", label: "Variateurs triphasés, onduleurs" },
    ] },
  ],
  compute(v) {
    const ib = need(v.current, "Courant d'emploi");
    const iz = need(v.iz, "Courant admissible Iz");
    const fuse = v.device === "fusible";
    const r = selectProtection(ib, iz, fuse);
    const curveKey = (v.load in CURVES ? v.load : "C") as keyof typeof CURVES;
    const curve = CURVES[curveKey];
    const sensitivity = v.usage === "prises" ? "30 mA" : "selon le schéma de liaison à la terre (souvent 300 mA)";
    const rcdRating = nextRating(r.In, RCD_RATINGS);
    const checks: ReportCheck[] = [
      { label: "Ib ≤ In", status: "ok", detail: `${fmt(ib)} A ≤ ${fmt(r.In, 0)} A` },
      fuse
        ? {
            label: "In × k3 ≤ Iz",
            status: r.coordinated ? "ok" : "fail",
            detail: r.coordinated
              ? `${fmt(r.In, 0)} × ${fmt(fuseK3(r.In))} = ${fmt(r.required, 1)} A ≤ ${fmt(iz, 1)} A`
              : `${fmt(r.required, 1)} A > ${fmt(iz, 1)} A : le câble n'est pas protégé contre les surcharges. Il faut Iz ≥ ${fmt(r.required, 1)} A.`,
          }
        : {
            label: "In ≤ Iz",
            status: r.coordinated ? "ok" : "fail",
            detail: r.coordinated
              ? `${fmt(r.In, 0)} A ≤ ${fmt(iz, 1)} A : le câble est protégé contre les surcharges.`
              : `${fmt(r.In, 0)} A > ${fmt(iz, 1)} A : augmentez la section du câble (Iz ≥ ${fmt(r.In, 0)} A).`,
          },
    ];
    if (v.device !== "disjoncteur-diff" && rcdRating === undefined)
      checks.push({ label: "Interrupteur différentiel", status: "warn", detail: "Au-delà de 125 A, utilisez un disjoncteur avec bloc ou relais différentiel." });
    return {
      summary: [
        { label: fuse ? "Calibre du fusible gG" : "Calibre du disjoncteur", value: `${fmt(r.In, 0)} A` },
        ...(fuse ? [] : [
          { label: "Courbe", value: curveKey },
          { label: "Seuil magnétique", value: `${fmt(curve.min * r.In, 0)} à ${fmt(curve.max * r.In, 0)} A` },
        ]),
        { label: "Sensibilité différentielle", value: sensitivity },
        ...(v.device !== "disjoncteur-diff" && rcdRating !== undefined
          ? [{ label: "Calibre de l'interrupteur différentiel", value: `≥ ${rcdRating} A` }] : []),
        { label: "Type de différentiel", value: (RCD_TYPES[v.rcdLoad] ?? "").split(" :")[0] ?? "" },
      ],
      checks,
      steps: [
        { title: "Calibre", formula: "In = calibre normalisé immédiatement ≥ Ib", detail: `Ib = ${fmt(ib)} A → In = ${fmt(r.In, 0)} A` },
        fuse
          ? { title: "Coordination fusible / câble", formula: "I2 ≤ 1,45 × Iz  ⇔  In × k3 ≤ Iz", detail: `k3 = ${fmt(fuseK3(r.In))} (1,31 sous 16 A ; 1,10 à partir de 16 A)` }
          : { title: "Coordination disjoncteur / câble", formula: "Ib ≤ In ≤ Iz et I2 ≤ 1,45 × Iz", detail: "Pour un disjoncteur, I2 ≤ 1,45 × In : la condition se ramène à In ≤ Iz." },
        ...(fuse ? [] : [{ title: "Courbe de déclenchement", formula: `Courbe ${curveKey} : magnétique entre ${curve.min} et ${curve.max} × In`, detail: `Adaptée à : ${curve.use}.` }]),
        { title: "Protection différentielle", formula: "Type et sensibilité selon l'usage", detail: `${RCD_TYPES[v.rcdLoad] ?? ""} Un interrupteur différentiel ne protège pas contre les surintensités : son calibre doit être au moins égal à celui de la protection placée en amont.` },
      ],
      hypotheses: [
        "Courbes B, C et D des disjoncteurs modulaires (NF EN 60898).",
        "Fusibles de type gG pour la protection des câbles ; les fusibles aM ne protègent que contre les courts-circuits.",
      ],
      limits: [
        "Le pouvoir de coupure doit être supérieur au courant de court-circuit présumé au point d'installation : non calculé ici.",
        "Le déclenchement sur court-circuit minimal en bout de ligne et la sélectivité entre protections ne sont pas vérifiés.",
        "Le choix de la sensibilité différentielle dépend du schéma de liaison à la terre et de la réglementation locale.",
      ],
      references: [
        "NF C 15-100, article 433.1 : coordination entre conducteurs et dispositifs de protection.",
        "NF EN 60898 (disjoncteurs), NF EN 60269 (fusibles), NF EN 61008 / 61009 (dispositifs différentiels).",
      ],
    };
  },
};
