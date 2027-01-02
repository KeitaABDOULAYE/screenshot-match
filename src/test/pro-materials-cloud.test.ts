import {describe,expect,it} from 'vitest';
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url||!key)('Guides PRO des matériels',()=>{
 it('publie trente-huit aperçus sans exposer les détails et conserve les 29 fiches FREE',async()=>{const r=await fetch(`${url}/rest/v1/material_library?select=slug,access,specs&published=eq.true&limit=100`,{headers:{apikey:key??''}});expect(r.ok).toBe(true);const rows=await r.json() as {access:string;specs:string[]}[];expect(rows).toHaveLength(67);expect(rows.filter(r=>r.access==='FREE')).toHaveLength(29);expect(rows.filter(r=>r.access==='PRO')).toHaveLength(38);expect(rows.filter(r=>r.access==='PRO').every(r=>r.specs.length===0)).toBe(true);});
 it('refuse la lecture anonyme des détails',async()=>{const r=await fetch(`${url}/rest/v1/material_content_pro?select=content&limit=1`,{headers:{apikey:key??''}});expect([401,403]).toContain(r.status);});
});
