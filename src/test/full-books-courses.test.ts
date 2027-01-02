import {describe,expect,it} from 'vitest';
import {courseSchema} from '@/lib/courses';
import lessons from '../../.lovable/seed/full-books-courses.json';
import coverage from '../../.lovable/reviews/full-books-coverage.json';
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe('Pages restantes TECSUP et Machines électriques',()=>{
 it.each([{book:'tecsup',last:329,count:279},{book:'machines',last:129,count:79}])('couvre chaque page restante de $book sans omission',({book,last,count})=>{
  const pages=coverage.pages.filter(p=>p.book===book);expect(pages).toHaveLength(count);
  expect(pages.map(p=>p.page)).toEqual(Array.from({length:count},(_,i)=>i+51));expect(pages.at(-1)?.page).toBe(last);
  for(const p of pages){expect(p.nativeRead&&p.imageOcrRead&&p.visualSurvey).toBe(true);expect(p.topic.length).toBeGreaterThan(0);expect(p.ocrSha256).toMatch(/^[a-f0-9]{64}$/);}
 });
 it.each(lessons)('valide $slug avec exercices, sources et limites',lesson=>{
  const c=courseSchema.parse(lesson);expect(c.access).toBe('FREE');expect(c.sections).toHaveLength(4);expect(c.exercises).toHaveLength(2);
  expect(c.references.join(' ')).toContain('pages PDF');expect(c.limits.join(' ')).toContain('Côte d’Ivoire');
 });
});
describe.skipIf(!url||!key)('Cours complémentaires publiés dans Lovable Cloud',()=>{
 it.each(lessons)('rend $slug accessible sans remplacer son contenu',async lesson=>{
  const r=await fetch(`${url}/rest/v1/course_library?select=access,content&slug=eq.${encodeURIComponent(lesson.slug)}&published=eq.true`,{headers:{apikey:key??''}});
  expect(r.ok).toBe(true);const rows=await r.json() as {access:string;content:unknown}[];expect(rows).toHaveLength(1);
  expect(rows[0]?.access).toBe('FREE');expect(courseSchema.parse(rows[0]?.content)).toEqual(courseSchema.parse(lesson));
 });
});
