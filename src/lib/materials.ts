import { z } from 'zod';
export const MATERIAL_PAGE_SIZE = 6;
export const MATERIAL_CATEGORIES = [
  {id:'cables',title:'Câbles électriques'}, {id:'disjoncteurs',title:'Disjoncteurs'}, {id:'differentiels',title:'Interrupteurs différentiels'}, {id:'parafoudres',title:'Parafoudres'}, {id:'contacteurs',title:'Contacteurs'}, {id:'relais',title:'Relais thermiques'}, {id:'transformateurs',title:'Transformateurs'}, {id:'moteurs',title:'Moteurs'}, {id:'luminaires',title:'Luminaires'}, {id:'tableaux',title:'Tableaux électriques'}, {id:'accessoires',title:'Petits matériels et accessoires'}, {id:'commande',title:'Commande et appareillage'}, {id:'energie',title:'Sources et conversion'}, {id:'mesures',title:'Mesures électriques'}, {id:'terre-foudre',title:'Terre et protection foudre'},
] as const;
export function normalizeMaterialFilters(raw: {q?:string|undefined;cat?:string|undefined;type?:string|undefined;page?:number|undefined}) {
  return {q:(raw.q ?? '').trim().slice(0,120),cat:MATERIAL_CATEGORIES.some(c=>c.id===raw.cat)?raw.cat!:'',type:raw.type==='reference'?'reference' as const:raw.type==='famille'?'famille' as const:'' as const,page:Math.max(1,Math.min(10000,Math.floor(Number.isFinite(raw.page)?raw.page!:1)))};
}
export const materialSchema = z.object({access:z.enum(['FREE','PRO']).default('FREE'),slug:z.string(),category:z.string(),name:z.string(),specs:z.array(z.string()),usage:z.string(),scope:z.enum(['famille','reference']),sources:z.array(z.object({label:z.string(),url:z.string().url().refine(url=>url.startsWith('https://'),'HTTPS requis')}))});
export type Material = z.infer<typeof materialSchema>;
export const materialDetailsSchema=z.object({sections:z.array(z.object({heading:z.string(),paragraphs:z.array(z.string())})),references:z.array(z.string())});
export const materialComparisonSchema = z.object({ slugs:z.array(z.string().min(1).max(120)).min(2).max(4) }).refine(v=>new Set(v.slugs).size===v.slugs.length,'Choisissez des fiches distinctes.');
