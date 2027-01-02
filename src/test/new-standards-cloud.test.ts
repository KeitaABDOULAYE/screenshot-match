import {describe,expect,it} from 'vitest';
const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url||!key)('Référentiels français documentés',()=>{
 it.each(['nf-en-iec-61439-1','nf-en-60898-1','nf-en-61008-1','nf-en-61009-1','nf-en-iec-60947-1','nf-en-iec-62305-1'])('conserve une notice publique datée pour %s',async slug=>{const r=await fetch(`${url}/rest/v1/standards_library?select=slug,edition,source_url,checked_on,access&slug=eq.${slug}&published=eq.true`,{headers:{apikey:key??''}});expect(r.ok).toBe(true);const rows=await r.json() as {source_url:string;checked_on:string;access:string}[];expect(rows).toHaveLength(1);expect(rows[0]?.checked_on).toBe('2027-01-02');expect(rows[0]?.access).toBe('FREE');expect(new URL(rows[0]!.source_url).hostname).toBe('www.boutique.afnor.org');});
});
