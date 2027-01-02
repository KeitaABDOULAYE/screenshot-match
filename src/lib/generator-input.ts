import { z } from "zod";
const text = z.string().trim().max(120);
const positive = z.number().positive().max(1e6);
export const generatorCableSchema = z.object({
  length: positive.nullable(), material: z.enum(['cu', 'al']).nullable(),
  insulation: z.enum(['pvc', 'pr']).nullable(), method: z.enum(['B', 'C', 'E', 'D']).nullable(),
  ambient: z.number().min(-10).max(90).nullable(), grouped: z.number().int().min(1).max(9).nullable(),
  maxDropPct: z.number().positive().max(10).nullable(), reference: z.string().trim().max(500),
});
export const EMPTY_GENERATOR_CABLE: z.infer<typeof generatorCableSchema> = {
  length: null, material: null, insulation: null, method: null, ambient: null, grouped: null, maxDropPct: null, reference: '',
};
export const generatorCableCompositionSchema = z.object({
  phases: z.number().int().min(1).max(3).nullable(), total: z.number().int().min(1).max(5).nullable(),
  neutral: z.boolean().nullable(), pe: z.boolean().nullable(),
  phaseSection: z.number().positive().max(120).nullable(),
  neutralSection: z.number().positive().max(120).nullable(), peSection: z.number().positive().max(120).nullable(),
});
export const EMPTY_GENERATOR_CABLE_COMPOSITION: z.infer<typeof generatorCableCompositionSchema> = {
  phases: null, total: null, neutral: null, pe: null, phaseSection: null, neutralSection: null, peSection: null,
};
export const generatorCablePurchaseSchema = z.object({
  designation: z.string().trim().max(160), reference: z.string().trim().max(160),
  composition: generatorCableCompositionSchema.optional(),
  count: z.number().int().min(1).max(100).nullable(),
  extraLength: z.number().min(0).max(1e6).nullable(), price: z.number().min(0).max(1e9).nullable(),
});
export const EMPTY_GENERATOR_CABLE_PURCHASE: z.infer<typeof generatorCablePurchaseSchema> = {
  designation: '', reference: '', count: null, extraLength: null, price: null,
};
export const generatorDistributionSchema = z.object({
  general: z.number().positive().max(125).nullable(), reference: z.string().trim().max(200),
  differentials: z.array(z.object({
    id: z.string().regex(/^ID\d+$/), rating: z.number().positive().max(125).nullable(),
    sensitivity: z.number().positive().max(1000).nullable(), type: z.enum(['AC', 'A', 'F', 'B']).nullable(),
    reference: z.string().trim().max(160),
  })).min(1).max(6),
});
export const EMPTY_GENERATOR_DISTRIBUTION: z.infer<typeof generatorDistributionSchema> = {
  general: null, reference: '', differentials: [{ id: 'ID0', rating: null, sensitivity: null, type: null, reference: '' }],
};
export const generatorCoffretSchema = z.object({
  enclosure: z.enum(['Apparent plastique', 'Encastré plastique', 'Apparent métallique', 'Encastré métallique']).nullable(),
  rows: z.number().int().min(1).max(8).nullable(), perRow: z.number().int().min(1).max(36).nullable(),
  reserve: z.number().min(0).max(100).nullable(), reference: z.string().trim().max(160),
  devices: z.array(z.object({ key: z.string().min(1).max(160), modules: z.number().int().min(1).max(36).nullable(), reference: z.string().trim().max(160) })).max(120),
});
export const EMPTY_GENERATOR_COFFRET: z.infer<typeof generatorCoffretSchema> = {
  enclosure: null, rows: null, perRow: null, reserve: null, reference: '', devices: [],
};
export const generatorBudgetSchema = z.object({
  prices: z.array(z.object({ key: z.string().min(1).max(160), price: z.number().min(0).max(1e9).nullable(), reference: z.string().trim().max(160) })).max(110),
  extras: z.array(z.object({ id: text.min(1), designation: z.string().trim().max(300), unit: z.string().trim().max(12), quantity: positive, price: z.number().min(0).max(1e9).nullable(), reference: z.string().trim().max(160), coffretRef: z.string().trim().max(20).optional() })).max(100),
  labor: z.number().min(0).max(1e9).nullable(), fees: z.number().min(0).max(1e9).nullable(), observations: z.string().max(1000),
});
export const EMPTY_GENERATOR_BUDGET: z.infer<typeof generatorBudgetSchema> = { prices: [], extras: [], labor: null, fees: null, observations: '' };
export const generatorInputSchema = z.object({
  standardReference: z.string().trim().max(500).optional(),
  building: z.enum(["Logement", "Villa", "Appartement", "Bureau", "Commerce", "Atelier", "Usine", "Autre"]),
  surface: positive.nullable(), levels: z.number().int().min(1).max(100).nullable(),
  system: z.enum(["mono", "tri"]), voltage: z.number().positive().max(1000).nullable(),
  earthing: z.enum(["À préciser", "TT", "TN-S", "TN-C", "IT"]),
  ks: z.number().positive().max(1).nullable(), conditions: z.string().max(2000),
  distribution: generatorDistributionSchema.optional(),
  coffret: generatorCoffretSchema.optional(),
  budget: generatorBudgetSchema.optional(),
  rooms: z.array(z.object({ id: text.min(1), name: text.min(1), usage: text, surface: positive.nullable() })).min(1).max(30),
  equipment: z.array(z.object({
    id: text.min(1), roomId: text.min(1), name: text.min(1),
    type: z.enum(["Éclairage", "Prises", "Équipement"]), quantity: z.number().int().min(1).max(10000),
    power: positive.nullable(), cosphi: z.number().positive().max(1).nullable(), ku: z.number().positive().max(1).nullable(),
    supply: z.enum(["mono", "tri"]), price: z.number().min(0).max(1e9).nullable(),
    cable: generatorCableSchema.optional(),
    cablePurchase: generatorCablePurchaseSchema.optional(),
    distribution: z.object({ phase: z.enum(['L1', 'L2', 'L3']).nullable(), differentialId: text, neutral: z.boolean().nullable().optional() }).optional(),
  })).max(100),
});
export type GeneratorInput = z.infer<typeof generatorInputSchema>;
export const EMPTY_GENERATOR: GeneratorInput = {
  standardReference: 'Série NF C 15-100 révisée 2024',
  building: "Logement", surface: null, levels: null, system: "mono", voltage: null, earthing: "À préciser", ks: null, conditions: "", rooms: [], equipment: [],
};
