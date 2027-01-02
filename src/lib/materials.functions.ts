import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { MATERIAL_PAGE_SIZE, materialComparisonSchema, materialDetailsSchema, materialSchema, type Material } from '@/lib/materials';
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
      let query=client.from('material_library').select('slug,category,name,specs,usage,scope,sources,access').eq('published',true);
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
export const getProMaterial = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({slug:z.string().max(120)})).handler(async({data,context})=>{
 const {data:active,error:accessError}=await context.supabase.rpc('is_pro',{_user_id:context.userId});
 if(accessError)throw new Error('Impossible de vérifier l’accès PRO.');
 if(!active)return {details:null,denied:true};
 const {data:row,error}=await context.supabase.from('material_content_pro').select('content').eq('slug',data.slug).maybeSingle();
 if(error)throw new Error('La fiche approfondie n’a pas pu être chargée.');
 return {details:row?materialDetailsSchema.parse(row.content):null,denied:false};
});
export const compareMaterials = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(materialComparisonSchema).handler(async({data,context})=>{
  const {data:active,error:accessError}=await context.supabase.rpc('is_pro',{_user_id:context.userId});
  if(accessError)throw new Error('Impossible de vérifier l’accès PRO.');
  const items:{material:Material;details:z.infer<typeof materialDetailsSchema>|null}[]=[];
  if(active!==true)return {denied:true,items};
  // At most four references, one row at a time; use the caller's RLS for PRO texts.
  for(const slug of data.slugs){
    const {data:row,error}=await context.supabase.from('material_library').select('slug,category,name,specs,usage,scope,sources,access').eq('slug',slug).eq('published',true).maybeSingle();
    if(error||!row)throw new Error('Une fiche sélectionnée est indisponible. Modifiez votre sélection.');
    const material=materialSchema.parse(row);
    let details:z.infer<typeof materialDetailsSchema>|null=null;
    if(material.access==='PRO'){
      const {data:full,error:fullError}=await context.supabase.from('material_content_pro').select('content').eq('slug',slug).maybeSingle();
      if(fullError)throw new Error('La comparaison détaillée n’a pas pu être chargée.');
      details=full?materialDetailsSchema.parse(full.content):null;
    }
    items.push({material,details});
  }
  return {denied:false,items};
});
