// Données de référence. Source : CEI 60364-5-52 (tableaux B.52.2 à B.52.5, B.52.10 à B.52.13, B.52.17),
// norme dont la NF C 15-100 reprend les méthodes de référence. À vérifier avec l'édition en vigueur
// et les données du fabricant avant toute utilisation contractuelle.

export type Material = "cu" | "al";
export type Insulation = "pvc" | "pr";
export type Method = "B" | "C" | "E" | "D";

export const SECTIONS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];

const N = null;
type Row = (number | null)[];

/** Courants admissibles (A) par section, clé : matériau-isolant-méthode-conducteurs chargés. */
export const AMPACITY: Record<string, Row> = {
  "cu-pvc-B-2": [17.5, 24, 32, 41, 57, 76, 101, 125, 151, 192, 232, 269],
  "cu-pvc-B-3": [15.5, 21, 28, 36, 50, 68, 89, 110, 134, 171, 207, 239],
  "cu-pvc-C-2": [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299],
  "cu-pvc-C-3": [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259],
  "cu-pvc-E-2": [22, 30, 40, 51, 70, 94, 119, 148, 180, 232, 282, 328],
  "cu-pvc-E-3": [18.5, 25, 34, 43, 60, 80, 101, 126, 153, 196, 238, 276],
  "cu-pvc-D-2": [22, 29, 38, 47, 63, 81, 104, 125, 148, 183, 216, 246],
  "cu-pvc-D-3": [18, 24, 31, 39, 52, 67, 86, 103, 122, 151, 179, 203],
  "cu-pr-B-2": [23, 31, 42, 54, 75, 100, 133, 164, 198, 253, 306, 354],
  "cu-pr-B-3": [20, 28, 37, 48, 66, 88, 117, 144, 175, 222, 269, 312],
  "cu-pr-C-2": [24, 33, 45, 58, 80, 107, 138, 171, 209, 269, 328, 382],
  "cu-pr-C-3": [22, 30, 40, 52, 71, 96, 119, 147, 179, 229, 278, 322],
  "cu-pr-E-2": [26, 36, 49, 63, 86, 115, 149, 185, 225, 289, 352, 410],
  "cu-pr-E-3": [23, 32, 42, 54, 75, 100, 127, 158, 192, 246, 298, 346],
  "cu-pr-D-2": [26, 34, 44, 56, 73, 95, 121, 146, 173, 213, 252, 287],
  "cu-pr-D-3": [22, 29, 37, 46, 61, 79, 101, 122, 144, 178, 211, 240],
  "al-pvc-B-2": [N, N, N, N, N, 60, 79, 97, 118, 150, 181, 210],
  "al-pvc-B-3": [N, N, N, N, N, 53, 70, 86, 104, 133, 161, 186],
  "al-pvc-C-2": [N, N, N, N, N, 66, 83, 103, 125, 160, 195, 226],
  "al-pvc-C-3": [N, N, N, N, N, 59, 73, 90, 110, 140, 170, 197],
  "al-pvc-E-2": [N, N, N, N, N, 73, 89, 111, 135, 173, 210, 244],
  "al-pvc-E-3": [N, N, N, N, N, 61, 78, 96, 117, 150, 183, 212],
  "al-pvc-D-2": [N, N, N, N, N, 62, 80, 96, 113, 140, 166, 189],
  "al-pvc-D-3": [N, N, N, N, N, 52, 66, 80, 94, 117, 138, 157],
  "al-pr-B-2": [N, N, N, N, N, 79, 105, 130, 157, 200, 242, 281],
  "al-pr-B-3": [N, N, N, N, N, 71, 93, 116, 140, 179, 217, 251],
  "al-pr-C-2": [N, N, N, N, N, 84, 101, 126, 154, 198, 241, 280],
  "al-pr-C-3": [N, N, N, N, N, 76, 90, 112, 136, 174, 211, 245],
  "al-pr-E-2": [N, N, N, N, N, 91, 108, 135, 164, 211, 257, 300],
  "al-pr-E-3": [N, N, N, N, N, 77, 97, 120, 146, 187, 227, 263],
  "al-pr-D-2": [N, N, N, N, N, 73, 93, 112, 132, 163, 193, 220],
  "al-pr-D-3": [N, N, N, N, N, 61, 78, 94, 112, 138, 164, 186],
};

export const METHOD_LABELS: Record<Method, string> = {
  B: "B1 — conducteurs isolés sous conduit (apparent ou encastré)",
  C: "C — câble fixé directement sur une paroi",
  E: "E — câble multiconducteur à l'air libre / chemin de câbles perforé",
  D: "D1 — câble dans un conduit enterré",
};

export const MATERIAL_LABELS: Record<Material, string> = { cu: "Cuivre", al: "Aluminium" };
export const INSULATION_LABELS: Record<Insulation, string> = {
  pvc: "PVC (70 °C)",
  pr: "PR / EPR (90 °C)",
};

/** Résistivité en service normal ρ1 = 1,25 × ρ20 (Ω·mm²/m), convention NF C 15-100. */
export const RHO1: Record<Material, number> = { cu: 0.0225, al: 0.036 };
/** Réactance linéique conventionnelle des conducteurs (Ω/m). */
export const LAMBDA = 0.00008;

/** Facteurs de groupement, circuits jointifs en une couche ou en faisceau (B.52.17, ligne 1). */
export const GROUP_FACTORS = [1, 0.8, 0.7, 0.65, 0.6, 0.57, 0.54, 0.52, 0.5];

/** Calibres normalisés des dispositifs de protection (A). */
export const RATINGS = [2, 4, 6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630];
/** Calibres courants des interrupteurs différentiels (A). */
export const RCD_RATINGS = [25, 40, 63, 80, 100, 125];

export function ampacity(material: Material, insulation: Insulation, method: Method, loaded: 2 | 3): Row {
  return AMPACITY[`${material}-${insulation}-${method}-${loaded}`] ?? [];
}

export function nextRating(current: number, list: number[] = RATINGS): number | undefined {
  return list.find((r) => r >= current);
}

/** Facteur de température : k = √((θmax − θa) / (θmax − θref)). θref = 30 °C dans l'air, 20 °C dans le sol. */
export function tempFactor(insulation: Insulation, method: Method, ambient: number): number {
  const max = insulation === "pvc" ? 70 : 90;
  const ref = method === "D" ? 20 : 30;
  if (ambient >= max) return 0;
  return Math.sqrt((max - ambient) / (max - ref));
}

/** Section minimale du conducteur de protection de même nature que les phases (règle simplifiée). */
export function peSection(phase: number): number {
  if (phase <= 16) return phase;
  if (phase <= 35) return 16;
  return SECTIONS.find((s) => s >= phase / 2) ?? phase / 2;
}

export const MATERIAL_OPTIONS = (Object.keys(MATERIAL_LABELS) as Material[]).map((value) => ({
  value,
  label: MATERIAL_LABELS[value],
}));
export const INSULATION_OPTIONS = (Object.keys(INSULATION_LABELS) as Insulation[]).map((value) => ({
  value,
  label: INSULATION_LABELS[value],
}));
export const METHOD_OPTIONS = (Object.keys(METHOD_LABELS) as Method[]).map((value) => ({
  value,
  label: METHOD_LABELS[value],
}));
export const SECTION_OPTIONS = SECTIONS.map((s) => ({ value: String(s), label: `${String(s).replace(".", ",")} mm²` }));

export const REF_52 =
  "CEI 60364-5-52 / NF C 15-100 partie 5-52 : courants admissibles, facteurs de correction, chutes de tension.";
