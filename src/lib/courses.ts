import { z } from 'zod';
export const COURSE_PAGE_SIZE = 6;
export const COURSE_CATEGORIES = [
  { id: 'generale', label: 'Électricité générale' },
  { id: 'dimensionnement', label: 'Dimensionnement' },
  { id: 'installations', label: 'Installations et protections' },
  { id: 'industrie', label: 'Électrotechnique industrielle' },
] as const;
export const COURSE_LEVELS = ['Bases', 'Intermédiaire', 'Avancé', 'Professionnel'] as const;
export function normalizeCourseFilters(raw: { q?: string | undefined; cat?: string | undefined; niveau?: string | undefined; page?: number | undefined }) {
  return {
    q: (raw.q ?? '').trim().slice(0, 120),
    cat: COURSE_CATEGORIES.find(c => c.id === raw.cat)?.id ?? ('' as const),
    niveau: COURSE_LEVELS.find(l => l === raw.niveau) ?? ('' as const),
    page: Math.min(10000, Math.max(1, Math.floor(raw.page ?? 1) || 1)),
  };
}
export const courseSchema = z.object({
  access: z.enum(['FREE','PRO']).default('FREE'), slug: z.string(), title: z.string(), level: z.enum(COURSE_LEVELS), category: z.enum(['generale','dimensionnement','installations','industrie']), minutes: z.number().positive(), summary: z.string(),
  sections: z.array(z.object({ heading: z.string(), paragraphs: z.array(z.string()), formula: z.string().optional(), diagram:z.object({title:z.string().max(160),labels:z.array(z.string().max(80)).min(2).max(8)}).optional() })),
  exercises: z.array(z.object({ title: z.string(), statement: z.string(), solution: z.array(z.string()) })),
  limits: z.array(z.string()), references: z.array(z.string()),
  tool: z.object({ label: z.string(), path: z.enum(['/calculatrices','/dimensionnement/bilan-puissance','/dimensionnement/chute-tension','/dimensionnement/cables','/dimensionnement/protections','/dimensionnement/terre','/dimensionnement/eclairage','/dimensionnement/moteurs','/schemas-industriels','/schemas-etoile-triangle','/schemas-variateur','/schemas-inversion','/coffrets']) }).optional(),
});
