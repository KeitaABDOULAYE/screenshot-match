import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { COURSE_PAGE_SIZE, courseSchema } from '@/lib/courses';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { standardsPublicClient } from '@/lib/standards.server';
export const listCourses = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ q: z.string().max(120), cat: z.enum(['','generale','dimensionnement','installations','industrie']), niveau: z.enum(['','Bases','Intermédiaire','Avancé','Professionnel']), page: z.number().int().min(1).max(10000) }))
  .handler(async ({ data }) => {
    const client = standardsPublicClient();
    const start = (data.page - 1) * COURSE_PAGE_SIZE;
    // Fill one screen even if the service's row cap is lower than our page size.
    const items: { slug: string; title: string; level: string; category: string; minutes: number; summary: string; access:string }[] = [];
    let counter = client.from('course_library').select('slug', { count: 'exact', head: true }).eq('published', true);
    if (data.cat) counter = counter.eq('category', data.cat);
    if (data.niveau) counter = counter.eq('level', data.niveau);
    if (data.q) counter = counter.textSearch('search_document', data.q, { type: 'websearch', config: 'french' });
    const { count, error: countError } = await counter;
    if (countError) throw new Error('Les cours n’ont pas pu être chargés. Réessayez.');
    const total = count ?? 0;
    if (start >= total) return { items, total };
    while (items.length < COURSE_PAGE_SIZE) {
      let query = client.from('course_library').select('slug,title,level,category,minutes,summary,access', { count: 'exact' }).eq('published', true);
      if (data.cat) query = query.eq('category', data.cat);
      if (data.niveau) query = query.eq('level', data.niveau);
      if (data.q) query = query.textSearch('search_document', data.q, { type: 'websearch', config: 'french' });
      const { data: rows, error } = await query.order('slug').range(start + items.length, start + COURSE_PAGE_SIZE - 1);
      if (error && error.code !== 'PGRST103') throw new Error('Les cours n’ont pas pu être chargés. Réessayez.');
      if (!rows?.length || error) break;
      items.push(...rows);
      if (start + items.length >= total) break;
    }
    return { items, total };
  });
export const getCourse = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    if (data.slug.length > 120) return null;
    const { data: row, error } = await standardsPublicClient().from('course_library').select('content,access').eq('slug', data.slug).eq('published', true).maybeSingle();
    if (error) throw new Error('Le cours n’a pas pu être chargé. Réessayez.');
    return row ? courseSchema.parse({...((row.content??{}) as Record<string,unknown>),access:row.access}) : null;
  });

export const getProCourse = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({slug:z.string().max(120)})).handler(async({data,context})=>{
 const {data:active,error:accessError}=await context.supabase.rpc('is_pro',{_user_id:context.userId});
 if(accessError)throw new Error('Impossible de vérifier l’accès PRO.');
 if(!active)return {course:null,denied:true};
 const {data:row,error}=await context.supabase.from('course_content_pro').select('content').eq('slug',data.slug).maybeSingle();
 if(error)throw new Error('Le cours approfondi n’a pas pu être chargé.');
 return {course:row?courseSchema.parse({...((row.content??{}) as Record<string,unknown>),access:'PRO'}):null,denied:false};
});
