import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { MATERIAL_PAGE_SIZE, materialSchema, type Material } from '@/lib/materials';
export const listMaterials = createServerFn({method:'GET'})
  .inputValidator(z.object({q:z.string().max(120),cat:z.string().max(40),type:z.enum(['','reference','famille']),page:z.number().int().min(1).max(10000)}))
  .handler(async ({data})=>{
    const {standardsPublicClient} = await import('@/lib/standards.server');
    const client = standardsPublicClient();
    const start=(data.page-1)*MATERIAL_PAGE_SIZE;
    const items: Material[]=[];
    let counter=client.from('material_library').select('slug',{count:'exact',head:true}).eq('published',true);
    if (data.cat) counter=counter.eq('category',data.cat);
    if (data.type) counter=counter.eq('scope',data.type);
    if (data.q) counter=counter.textSearch('search_document',data.q,{type:'websearch',config:'french'});
    const {count,error:countError}=await counter;
    if (countError) throw new Error('Le catalogue n’a pas pu être chargé. Réessayez.');
    const total=count ?? 0;
    if (start>=total) return {items,total};
    while (items.length<MATERIAL_PAGE_SIZE) {
      let query=client.from('material_library').select('slug,category,name,specs,usage,scope,sources').eq('published',true);
      if (data.cat) query=query.eq('category',data.cat);
      if (data.type) query=query.eq('scope',data.type);
      if (data.q) query=query.textSearch('search_document',data.q,{type:'websearch',config:'french'});
      const {data:rows,error}=await query.order('category').order('slug').range(start+items.length,start+MATERIAL_PAGE_SIZE-1);
      if (error) throw new Error('Le catalogue n’a pas pu être chargé. Réessayez.');
      if (!rows?.length) break;
      items.push(...rows.map(row=>materialSchema.parse(row)));
      if (start+items.length>=total) break;
    }
    return {items,total};
  });