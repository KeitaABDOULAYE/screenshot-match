import { describe,expect,it } from 'vitest';
import { z } from 'zod';
import { LIBRARY } from '@/lib/data/library';
import { materialSchema } from '@/lib/materials';
const url=process.env['SUPABASE_URL'];const key=process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url||!key)('Matériels publiés dans Lovable Cloud',()=>{
  const read=async (slug:string)=>{
    const response=await fetch(`${url}/rest/v1/material_library?select=slug,category,name,specs,usage,scope,sources&slug=eq.${encodeURIComponent(slug)}&limit=1`,{headers:{apikey:key ?? ''}});
    expect(response.ok).toBe(true);
    const rows=z.array(materialSchema).parse(await response.json());expect(rows).toHaveLength(1);return rows[0]!;
  };
  it('conserve les 26 fiches générales sans changer les caractéristiques',async()=>{
    for (const cat of LIBRARY) for (const [index,item] of cat.items.entries()) {
      const row=await read(`${cat.id}-${String(index+1).padStart(2,'0')}`);
      expect(row).toMatchObject({category:cat.id,name:item.name,specs:item.specs,usage:item.usage,scope:'famille',sources:[]});
    }
  });
  it.each(['schneider-a9f74116','schneider-lc1d09p7','schneider-gv2me14'])('documente %s avec des sources officielles',async slug=>{
    const row=await read(slug);expect(row.scope).toBe('reference');expect(row.sources.length).toBeGreaterThan(0);
    expect(row.sources.every(source=>['www.se.com','iportal.se.com'].includes(new URL(source.url).hostname))).toBe(true);
  });
});