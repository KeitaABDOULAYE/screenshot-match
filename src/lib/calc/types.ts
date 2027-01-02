export type Status = "ok" | "warn" | "fail" | "info";

export interface ReportLine {
  label: string;
  value: string;
}

export interface ReportCheck {
  label: string;
  status: Status;
  detail: string;
}

export interface ReportStep {
  title: string;
  formula: string;
  detail: string;
}

export interface ReportDrawing { title: string; svg: string }

/** Résultat normalisé d'un calcul : affiché à l'écran, enregistré dans un projet et exporté en PDF. */
export interface Report {
  title: string;
  inputs: ReportLine[];
  summary: ReportLine[];
  checks: ReportCheck[];
  steps: ReportStep[];
  table?: { head: string[]; rows: string[][] };
  hypotheses: string[];
  limits: string[];
  references: string[];
  drawings?: ReportDrawing[];
}

export type ReportBody = Omit<Report, "title" | "inputs">;

export class CalcError extends Error {}

export interface FieldDef<T> {
  key: keyof T & string;
  label: string;
  type: "number" | "select";
  unit?: string;
  options?: { value: string; label: string }[];
  hint?: string;
  step?: number;
  show?: (v: T) => boolean;
}

export interface CalcDef<T> {
  kind: string;
  title: string;
  description: string;
  defaults: T;
  fields: FieldDef<T>[];
  compute: (v: T) => ReportBody;
  /** Ajuste les valeurs liées quand un champ change (ex. tension selon le réseau). */
  derive?: (next: T, prev: T) => T;
}

export type System = "mono" | "tri";

export const SYSTEM_OPTIONS = [
  { value: "mono", label: "Monophasé" },
  { value: "tri", label: "Triphasé" },
];

export function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "—";
  return n.toFixed(digits).replace(".", ",");
}

export function need(value: number, label: string, opts: { min?: number; max?: number; strict?: boolean } = {}): number {
  const min = opts.min ?? 0;
  const strict = opts.strict ?? true;
  if (!Number.isFinite(value)) throw new CalcError(`Renseignez : ${label}.`);
  if (strict ? value <= min : value < min)
    throw new CalcError(`${label} doit être ${strict ? "supérieur" : "supérieur ou égal"} à ${fmt(min, 0)}.`);
  if (opts.max !== undefined && value > opts.max)
    throw new CalcError(`${label} doit être inférieur ou égal à ${String(opts.max).replace(".", ",")}.`);
  return value;
}

/** Bascule la tension par défaut quand on change de réseau (230 V mono / 400 V tri). */
export function deriveVoltage<T extends { system: string; voltage: number }>(next: T, prev: T): T {
  if (next.system === prev.system) return next;
  return { ...next, voltage: next.system === "tri" ? 400 : 230 };
}

export const DISCLAIMER =
  "Calcul d'aide au dimensionnement. Il ne remplace ni l'étude complète de l'installation, ni la vérification selon la norme en vigueur (NF C 15-100 lorsque applicable), ni les données du fabricant.";
