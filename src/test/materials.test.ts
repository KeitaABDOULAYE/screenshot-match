import { describe, expect, it } from 'vitest';
import { MATERIAL_PAGE_SIZE, normalizeMaterialFilters, materialSchema, materialComparisonSchema } from '@/lib/materials';
describe('Catalogue des matériels',()=>{
  it('compare seulement deux à quatre références distinctes',()=>{
    expect(materialComparisonSchema.parse({slugs:['a','b']}).slugs).toEqual(['a','b']);
    for(const slugs of [[],['a'],['a','a'],['a','b','c','d','e']])expect(materialComparisonSchema.safeParse({slugs}).success).toBe(false);
  });
  it('combine recherche, famille, type et page',()=>expect(normalizeMaterialFilters({q:'  GV2ME14  ',cat:'disjoncteurs',type:'reference',page:2})).toEqual({q:'GV2ME14',cat:'disjoncteurs',type:'reference',page:2}));
  it('borne les filtres inconnus, recherches et pages',()=>{
    expect(normalizeMaterialFilters({cat:'inconnu',type:'inconnu',page:NaN})).toEqual({q:'',cat:'',type:'',page:1});
    expect(normalizeMaterialFilters({page:99999,q:'x'.repeat(200)}).page).toBe(10000);
    expect(normalizeMaterialFilters({q:'x'.repeat(200)}).q).toHaveLength(120);
    expect(MATERIAL_PAGE_SIZE).toBe(6);
  });
  it('refuse des liens documentaires non HTTPS',()=>{
    const row={slug:'a',category:'disjoncteurs',name:'A',specs:[],usage:'Essai',scope:'reference'};
    expect(materialSchema.safeParse({...row,sources:[{label:'Document',url:'javascript:alert(1)'}]}).success).toBe(false);
    expect(materialSchema.safeParse({...row,sources:[{label:'Document',url:'https://www.se.com/'}]}).success).toBe(true);
  });
});