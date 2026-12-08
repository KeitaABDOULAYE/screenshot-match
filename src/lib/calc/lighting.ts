import { fmt, need, type CalcDef } from "./types";

/** Méthode du flux : N = E × S / (Φ × U × Fm), arrondi à l'entier supérieur. */
export function luminaireCount(lux: number, area: number, flux: number, utilance: number, maintenance: number): number {
  return Math.ceil((lux * area) / (flux * utilance * maintenance) - 1e-9);
}

export const ROOMS = [
  { value: "500", key: "bureau", label: "Bureau, salle de réunion — 500 lx" },
  { value: "300", key: "classe", label: "Salle de classe — 300 lx" },
  { value: "300", key: "atelier", label: "Atelier, travaux moyens — 300 lx" },
  { value: "500", key: "atelier-fin", label: "Atelier, travaux fins — 500 lx" },
  { value: "300", key: "vente", label: "Surface de vente — 300 lx" },
  { value: "500", key: "cuisine", label: "Cuisine professionnelle — 500 lx" },
  { value: "200", key: "sanitaires", label: "Vestiaires, sanitaires, archives — 200 lx" },
  { value: "100", key: "circulation", label: "Circulation, couloir, entrepôt — 100 lx" },
  { value: "75", key: "parking", label: "Parking intérieur — 75 lx" },
  { value: "0", key: "custom", label: "Autre (à saisir)" },
];

export interface LightInput {
  room: string;
  lux: number;
  lengthM: number;
  widthM: number;
  flux: number;
  power: number;
  utilance: number;
  maintenance: number;
}

export const lightingDef: CalcDef<LightInput> = {
  kind: "eclairage",
  title: "Dimensionnement de l'éclairage",
  description: "Nombre de luminaires et puissance totale par la méthode du flux lumineux.",
  defaults: { room: "bureau", lux: 300, lengthM: 8, widthM: 5, flux: 3600, power: 36, utilance: 0.5, maintenance: 0.8 },
  fields: [
    { key: "room", label: "Type de local", type: "select", options: ROOMS.map((r) => ({ value: r.key, label: r.label })) },
    { key: "lux", label: "Niveau d'éclairement souhaité", type: "number", unit: "lx", show: (v) => v.room === "custom" },
    { key: "lengthM", label: "Longueur du local", type: "number", unit: "m" },
    { key: "widthM", label: "Largeur du local", type: "number", unit: "m" },
    { key: "flux", label: "Flux d'un luminaire", type: "number", unit: "lm", hint: "Donnée du fabricant." },
    { key: "power", label: "Puissance d'un luminaire", type: "number", unit: "W" },
    { key: "utilance", label: "Facteur d'utilisation", type: "number", step: 0.05, hint: "0,3 à 0,7 selon la forme du local et la couleur des parois. 0,5 par défaut." },
    { key: "maintenance", label: "Facteur de maintenance", type: "number", step: 0.05, hint: "0,8 en local propre, 0,6 à 0,7 en ambiance poussiéreuse." },
  ],
  compute(v) {
    const room = ROOMS.find((r) => r.key === v.room);
    const lux = v.room === "custom" || !room ? need(v.lux, "Niveau d'éclairement") : Number(room.value);
    const area = need(v.lengthM, "Longueur") * need(v.widthM, "Largeur");
    const flux = need(v.flux, "Flux d'un luminaire");
    const power = need(v.power, "Puissance d'un luminaire");
    const u = need(v.utilance, "Facteur d'utilisation", { max: 1 });
    const m = need(v.maintenance, "Facteur de maintenance", { max: 1 });
    const n = luminaireCount(lux, area, flux, u, m);
    const total = n * power;
    const obtained = (n * flux * u * m) / area;
    return {
      summary: [
        { label: "Nombre de luminaires", value: String(n) },
        { label: "Puissance totale", value: `${fmt(total, 0)} W` },
        { label: "Surface", value: `${fmt(area, 1)} m²` },
        { label: "Éclairement moyen obtenu", value: `${fmt(obtained, 0)} lx` },
        { label: "Puissance surfacique", value: `${fmt(total / area, 1)} W/m²` },
      ],
      checks: [
        { label: "Éclairement moyen", status: "ok", detail: `${fmt(obtained, 0)} lx ≥ ${fmt(lux, 0)} lx souhaités.` },
        { label: "Répartition", status: "info", detail: "Répartissez les luminaires régulièrement pour une bonne uniformité ; l'implantation n'est pas calculée." },
      ],
      steps: [
        { title: "Flux total nécessaire", formula: "Φtotal = E × S / (U × Fm)", detail: `E = ${fmt(lux, 0)} lx, S = ${fmt(area, 1)} m², U = ${fmt(u)}, Fm = ${fmt(m)} → ${fmt((lux * area) / (u * m), 0)} lm` },
        { title: "Nombre de luminaires", formula: "N = Φtotal / Φluminaire (arrondi supérieur)", detail: `Φluminaire = ${fmt(flux, 0)} lm → N = ${n}` },
        { title: "Puissance totale", formula: "P = N × Pluminaire", detail: `${n} × ${fmt(power, 0)} W = ${fmt(total, 0)} W` },
      ],
      hypotheses: [
        "Méthode du flux (éclairement moyen sur le plan utile).",
        "Niveaux d'éclairement proposés à titre indicatif d'après la NF EN 12464-1.",
      ],
      limits: [
        "Le facteur d'utilisation réel dépend de l'indice du local, des réflexions et du luminaire : utilisez les tables du fabricant ou un logiciel photométrique pour une étude.",
        "L'uniformité, l'éblouissement et l'éclairage de sécurité ne sont pas traités.",
      ],
      references: ["NF EN 12464-1 : éclairage des lieux de travail intérieurs."],
    };
  },
};
