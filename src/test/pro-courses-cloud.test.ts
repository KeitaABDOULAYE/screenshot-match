import {describe,expect,it} from 'vitest';
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url||!key)('Aperçus des cours PRO dans Lovable Cloud',()=>{
 it('publie huit aperçus sans exposer les sections et exercices complets',async()=>{const r=await fetch(`${url}/rest/v1/course_library?select=slug,access,content&access=eq.PRO&order=slug&limit=100`,{headers:{apikey:key??''}});expect(r.ok).toBe(true);const rows=await r.json() as {slug:string;access:string;content:{sections:unknown[];exercises:unknown[]}}[];expect(rows).toHaveLength(8);for(const row of rows){expect(row.access).toBe('PRO');expect(row.content.sections).toEqual([]);expect(row.content.exercises).toEqual([]);}});
 it('interdit la lecture anonyme de tous les textes approfondis',async()=>{const r=await fetch(`${url}/rest/v1/course_content_pro?select=content&limit=1`,{headers:{apikey:key??''}});expect([401,403]).toContain(r.status);});
 it('conserve les cours gratuits et ajoute les cours des trois nouveaux documents',async()=>{const r=await fetch(`${url}/rest/v1/course_library?select=slug&access=eq.FREE&limit=100`,{headers:{apikey:key??''}});expect(r.ok).toBe(true);expect(await r.json()).toHaveLength(36);});
});
