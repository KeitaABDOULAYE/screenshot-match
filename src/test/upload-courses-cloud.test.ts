import {describe,expect,it} from 'vitest';
import {courseSchema} from '@/lib/courses';
import {courseQuizTheme} from '@/lib/quiz-themes';
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
const lessons=[['arc-electrique-coupure','industrie','pages PDF 26 à 38'],['fusibles-categories-emploi','dimensionnement','pages PDF 38 et 39'],['relais-thermiques-bilames','industrie','pages PDF 39 à 44'],['contacteur-electroaimant','industrie','pages PDF 45 à 50'],['guide-residentiel-lecture','dimensionnement','pages PDF 3'],['energie-mesure-pilotage','bases','page PDF 20']] as const;
describe.skipIf(!url||!key)('Cours issus des documents fournis',()=>{
 it.each(lessons)('publie %s avec référence paginée et thème %s',async(slug,theme,page)=>{const r=await fetch(`${url}/rest/v1/course_library?select=access,content&slug=eq.${slug}&published=eq.true`,{headers:{apikey:key??''}});expect(r.ok).toBe(true);const rows=await r.json() as {access:string;content:unknown}[];expect(rows).toHaveLength(1);expect(rows[0]?.access).toBe('FREE');const c=courseSchema.parse(rows[0]?.content);expect(c.sections.length).toBeGreaterThanOrEqual(3);expect(c.exercises).toHaveLength(2);expect(c.references.join(' ')).toContain(page);expect(c.sections[0]?.diagram?.labels.length).toBeGreaterThanOrEqual(2);expect(c.limits.join(' ')).toContain('Côte d’Ivoire');expect(courseQuizTheme(slug)).toBe(theme);});
});
