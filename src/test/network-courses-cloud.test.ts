import {describe,expect,it} from 'vitest';
import {courseSchema} from '@/lib/courses';
import {courseQuizTheme} from '@/lib/quiz-themes';
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url||!key)('Cours foudre et réseaux issus des documents',()=>{
 it.each(['foudre-systeme-protection','reseaux-distribution-architecture','reseaux-plan-protection','qualite-continuite-fourniture'])('publie %s avec sources et limites explicites',async slug=>{const r=await fetch(`${url}/rest/v1/course_library?select=access,content&slug=eq.${slug}&published=eq.true`,{headers:{apikey:key??''}});expect(r.ok).toBe(true);const rows=await r.json() as {access:string;content:unknown}[];expect(rows).toHaveLength(1);expect(rows[0]?.access).toBe('FREE');const c=courseSchema.parse(rows[0]?.content);expect(c.sections).toHaveLength(4);expect(c.exercises).toHaveLength(2);expect(c.sections[0]?.diagram).toBeDefined();expect(c.references.join(' ')).toContain('pages PDF');expect(c.limits.join(' ')).toContain('Pas de dimensionnement foudre ou HTA');expect(courseQuizTheme(slug)).toBe('dimensionnement');});
});
