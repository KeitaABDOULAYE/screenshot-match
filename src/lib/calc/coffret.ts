import { CalcError, fmt, type CalcDef, type ReportBody } from "./types";

export interface DinDevice {
  id: string;
  name: string;
  reference: string;
  modules: number;
  row: number;
  start: number;
  characteristics: string;
}
export interface CoffretValues {
  enclosure: string;
  rows: number;
  perRow: number;
  reserve: number;
  devices: DinDevice[];
}
export const EMPTY_COFFRET: CoffretValues = { enclosure: "Apparent plastique", rows: 2, perRow: 13, reserve: 20, devices: [] };

/** Geometry only: widths are supplied by the user, never inferred from a device name. */
export function inspectCoffret(v: CoffretValues) {
  if (!Number.isInteger(v.rows) || v.rows < 1 || v.rows > 8) throw new CalcError("Choisissez de 1 à 8 rangées.");
  if (!Number.isInteger(v.perRow) || v.perRow < 1 || v.perRow > 36) throw new CalcError("Choisissez de 1 à 36 modules par rangée.");
  if (!Number.isFinite(v.reserve) || v.reserve < 0 || v.reserve > 100) throw new CalcError("La réserve doit être comprise entre 0 et 100 %.");
  const ids = new Set<string>();
  const occupied = new Set<string>();
  const issues: string[] = [];
  let requested = 0;
  for (const d of v.devices) {
    if (ids.has(d.id)) throw new CalcError("Les repères des appareils doivent être uniques.");
    ids.add(d.id);
    if (!Number.isInteger(d.modules) || d.modules < 1 || d.modules > 36) throw new CalcError(`Largeur de ${d.name} : renseignez de 1 à 36 modules entiers depuis sa fiche technique.`);
    if (!Number.isInteger(d.row) || !Number.isInteger(d.start) || d.row < 1 || d.start < 1) throw new CalcError(`Position de ${d.name} invalide.`);
    requested += d.modules;
    if (d.row > v.rows || d.start + d.modules - 1 > v.perRow) issues.push(`${d.name} : dépassement de capacité ou rangée inexistante.`);
    for (let slot = d.start; slot < d.start + d.modules; slot++) {
      const key = `${d.row}:${slot}`;
      if (occupied.has(key)) issues.push(`${d.name} : chevauchement au module ${slot}, rangée ${d.row}.`);
      if (d.row <= v.rows && slot <= v.perRow) occupied.add(key);
    }
  }
  const capacity = v.rows * v.perRow;
  const free = capacity - occupied.size;
  const requiredFree = Math.ceil(capacity * v.reserve / 100);
  return { capacity, free, requiredFree, requested, occupied: occupied.size, issues, reserveMet: free >= requiredFree };
}

export function autoArrange(v: CoffretValues): CoffretValues {
  inspectCoffret(v);
  let row = 1;
  let start = 1;
  const devices = v.devices.map((d) => {
    if (d.modules > v.perRow) throw new CalcError(`${d.name} est plus large qu’une rangée.`);
    if (start + d.modules - 1 > v.perRow) { row++; start = 1; }
    if (row > v.rows) throw new CalcError("Capacité insuffisante : augmentez le nombre de rangées avant de réorganiser.");
    const positioned = { ...d, row, start };
    start += d.modules;
    return positioned;
  });
  return { ...v, devices };
}

export function coffretReport(v: CoffretValues): ReportBody {
  const c = inspectCoffret(v);
  return {
    summary: [{ label: "Modules libres", value: `${c.free} / ${c.capacity}` }, { label: "Occupation physique", value: `${c.occupied} modules` }, { label: "Réserve demandée", value: `${c.requiredFree} modules (${fmt(v.reserve, 0)} %)` }],
    checks: [
      { label: "Implantation physique", status: c.issues.length ? "fail" : "info", detail: c.issues.length ? c.issues.join(" ") : "Aucun chevauchement ni dépassement détecté. Ce contrôle est uniquement géométrique." },
      { label: "Réserve configurée", status: c.reserveMet ? "info" : "warn", detail: c.reserveMet ? "La réserve saisie est disponible ; elle ne constitue pas une prescription normative." : "La réserve demandée n’est pas disponible." },
      { label: "Validation électrique", status: "warn", detail: "Non effectuée : dissipation thermique, coordination, câblage, distances et prescriptions applicables à vérifier par une personne compétente." },
    ],
    steps: [{ title: "Capacité", formula: "Capacité = rangées × modules par rangée", detail: `${v.rows} × ${v.perRow} = ${c.capacity} modules.` }, { title: "Occupation et réserve", formula: "Libres = capacité − positions occupées ; réserve = plafond(capacité × taux / 100)", detail: "Les positions en chevauchement ne sont comptées qu’une fois ; les dépassements sont signalés séparément." }],
    table: { head: ["Repère", "Appareil", "Référence", "Largeur", "Position", "Caractéristiques"], rows: v.devices.map((d) => [d.id, d.name, d.reference || "À documenter", `${d.modules} mod.`, `R${d.row} / M${d.start}`, d.characteristics || "À renseigner"]) },
    hypotheses: ["Largeurs entières en modules saisies par l’utilisateur d’après les notices des appareils.", `Coffret : ${v.enclosure}. Réserve choisie par l’utilisateur : ${v.reserve} %.`, "La réorganisation respecte l’ordre de la liste, sans optimiser le raccordement électrique."],
    limits: ["Vue de face d’implantation, pas un schéma de câblage ni une certification de conformité.", "Aucune dimension physique en millimètres ou largeur constructeur n’est déduite du type d’appareil.", "Vérifier les références et les contraintes du fabricant avant réalisation."],
    references: ["Notices du coffret et des appareils à renseigner par l’utilisateur ; aucune valeur constructeur préchargée."],
  };
}

export const coffretDef: CalcDef<CoffretValues> = { kind: "coffret", title: "Vue de face du coffret", description: "Implantation géométrique des appareils sur rails DIN, à vérifier avant réalisation.", defaults: EMPTY_COFFRET, fields: [], compute: coffretReport };