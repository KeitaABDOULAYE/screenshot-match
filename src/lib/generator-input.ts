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
export const generatorInputSchema = z.object({
  building: z.enum(["Logement", "Villa", "Appartement", "Bureau", "Commerce", "Atelier", "Usine", "Autre"]),
  surface: positive.nullable(), levels: z.number().int().min(1).max(100).nullable(),
  system: z.enum(["mono", "tri"]), voltage: z.number().positive().max(1000).nullable(),
  earthing: z.enum(["À préciser", "TT", "TN-S", "TN-C", "IT"]),
  ks: z.number().positive().max(1).nullable(), conditions: z.string().max(2000),
  distribution: generatorDistributionSchema.optional(),
  rooms: z.array(z.object({ id: text.min(1), name: text.min(1), usage: text, surface: positive.nullable() })).min(1).max(30),
  equipment: z.array(z.object({
    id: text.min(1), roomId: text.min(1), name: text.min(1),
    type: z.enum(["Éclairage", "Prises", "Équipement"]), quantity: z.number().int().min(1).max(10000),
    power: positive.nullable(), cosphi: z.number().positive().max(1).nullable(), ku: z.number().positive().max(1).nullable(),
    supply: z.enum(["mono", "tri"]), price: z.number().min(0).max(1e9).nullable(),
    cable: generatorCableSchema.optional(),
    distribution: z.object({ phase: z.enum(['L1', 'L2', 'L3']).nullable(), differentialId: text }).optional(),
  })).max(100),
});
export type GeneratorInput = z.infer<typeof generatorInputSchema>;
export const EMPTY_GENERATOR: GeneratorInput = {
  building: "Logement", surface: null, levels: null, system: "mono", voltage: null, earthing: "À préciser", ks: null, conditions: "", rooms: [], equipment: [],
};
