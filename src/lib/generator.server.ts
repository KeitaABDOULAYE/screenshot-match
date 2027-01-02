import { generatorReport } from "@/lib/calc/generator";
import type { GeneratorInput } from "@/lib/generator-input";

/** Called with a server-verified database right, never a client entitlement. */
export function generatorForAccess(isPro: unknown, input: GeneratorInput) {
  if (isPro !== true) return { allowed: false as const };
  return { allowed: true as const, report: { title: "Proposition d’installation · premier lot", inputs: [
    { label: "Bâtiment", value: input.building },
    { label: "Alimentation", value: `${input.system === 'mono' ? 'Monophasé' : 'Triphasé'} · ${input.voltage ?? 'à préciser'} V` },
    { label: "Surface totale", value: input.surface === null ? 'À préciser' : `${input.surface} m²` },
    { label: "Niveaux", value: input.levels === null ? 'À préciser' : String(input.levels) },
  ], ...generatorReport(input) } };
}
