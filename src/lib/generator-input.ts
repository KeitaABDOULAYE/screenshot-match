import { z } from "zod";
const text = z.string().trim().max(120);
const positive = z.number().positive().max(1e6);
export const generatorInputSchema = z.object({
  building: z.enum(["Logement", "Villa", "Appartement", "Bureau", "Commerce", "Atelier", "Usine", "Autre"]),
  surface: positive.nullable(), levels: z.number().int().min(1).max(100).nullable(),
  system: z.enum(["mono", "tri"]), voltage: z.number().positive().max(1000).nullable(),
  earthing: z.enum(["À préciser", "TT", "TN-S", "TN-C", "IT"]),
  ks: z.number().positive().max(1).nullable(), conditions: z.string().max(2000),
  rooms: z.array(z.object({ id: text.min(1), name: text.min(1), usage: text, surface: positive.nullable() })).min(1).max(30),
  equipment: z.array(z.object({
    id: text.min(1), roomId: text.min(1), name: text.min(1),
    type: z.enum(["Éclairage", "Prises", "Équipement"]), quantity: z.number().int().min(1).max(10000),
    power: positive.nullable(), cosphi: z.number().positive().max(1).nullable(), ku: z.number().positive().max(1).nullable(),
    supply: z.enum(["mono", "tri"]), price: z.number().min(0).max(1e9).nullable(),
  })).max(100),
});
export type GeneratorInput = z.infer<typeof generatorInputSchema>;
export const EMPTY_GENERATOR: GeneratorInput = {
  building: "Logement", surface: null, levels: null, system: "mono", voltage: null, earthing: "À préciser", ks: null, conditions: "", rooms: [], equipment: [],
};
