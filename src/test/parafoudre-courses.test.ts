import {describe,expect,it} from 'vitest';
import {courseSchema} from '@/lib/courses';
import parafoudreLessons from '../../.lovable/seed/parafoudre-courses.json';
import tecsupLessons from '../../.lovable/seed/tecsup-courses.json';
import machinesLessons from '../../.lovable/seed/machines-courses.json';
const lessons=[...parafoudreLessons,...tecsupLessons,...machinesLessons];
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe('Cours des guides Legrand, TECSUP et EMSI',()=>{
 it.each(lessons)('valide le contenu original de $slug',lesson=>{
  const c=courseSchema.parse(lesson);
  expect(c.access).toBe('FREE');expect(c.sections).toHaveLength(4);expect(c.exercises).toHaveLength(2);
  expect(c.references.join(' ')).toContain('pages PDF');expect(c.limits.join(' ')).toContain('Côte d’Ivoire');
  expect(c.sections[0]?.diagram?.labels).toHaveLength(4);
 });
});
describe.skipIf(!url||!key)('Publication des nouveaux cours',()=>{
 it.each(lessons)('publie $slug sans altérer son contenu',async lesson=>{
  const r=await fetch(`${url}/rest/v1/course_library?select=access,content&slug=eq.${lesson.slug}&published=eq.true`,{headers:{apikey:key??''}});
  expect(r.ok).toBe(true);const rows=await r.json() as {access:string;content:unknown}[];
  expect(rows).toHaveLength(1);expect(rows[0]?.access).toBe('FREE');expect(courseSchema.parse(rows[0]?.content)).toEqual(courseSchema.parse(lesson));
 });
});
