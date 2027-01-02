import { describe,expect,it } from 'vitest';
import { z } from 'zod';
const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
const question = z.object({id:z.string(),theme:z.string(),level:z.string()});
/** Read-only integration checks: never create, change or delete personal attempts. */
describe.skipIf(!url || !key)('Tirage thématique Lovable Cloud',()=>{
  const read = async(path:string, data?:unknown) => {
    const response=await fetch(`${url}/rest/v1/${path}`,{
      headers:{apikey:key ?? '', 'Content-Type':'application/json'},
      ...(data ? {method:'POST',body:JSON.stringify(data)} : {}),
    });
    expect(response.ok).toBe(true);
    return z.array(question).parse(await response.json());
  };
  it('tire exactement dix questions du thème et du niveau demandés',async()=>{
    const rows=await read('rpc/quiz_pick_theme',{_excluded:[],_level:'intermediaire',_theme:'dimensionnement'});
    expect(rows).toHaveLength(10);
    expect(new Set(rows.map(q=>q.id)).size).toBe(10);
    expect(rows.every(q=>q.theme==='dimensionnement' && q.level==='intermediaire')).toBe(true);
  });
  it.each([['avance','dimensionnement'],['professionnel','industrie']])('tire dix questions gratuites du niveau %s dans %s',async(level,theme)=>{
    const rows=await read('rpc/quiz_pick_theme',{_excluded:[],_level:level,_theme:theme});
    expect(rows).toHaveLength(10);
    expect(new Set(rows.map(q=>q.id)).size).toBe(10);
    expect(rows.every(q=>q.level===level&&q.theme===theme)).toBe(true);
  });
  it('ne remplit pas une série avancée inexistante avec des questions d’un autre niveau',async()=>{
    expect(await read('rpc/quiz_pick_theme',{_excluded:[],_level:'avance',_theme:'bases'})).toEqual([]);
  });
  it('évite les dix plus récentes du thème même après une visite dans un autre thème',async()=>{
    const bases=await read('quiz_questions?select=id,theme,level&theme=eq.bases&published=eq.true&order=id&limit=20');
    const industry=await read('quiz_questions?select=id,theme,level&theme=eq.industrie&published=eq.true&order=id&limit=10');
    expect(bases.length).toBeGreaterThanOrEqual(20);
    const previous=bases.slice(0,10).map(q=>q.id);
    const rows=await read('rpc/quiz_pick_theme',{_excluded:[...industry.map(q=>q.id),...previous,...bases.slice(10).map(q=>q.id)],_level:'',_theme:'bases'});
    expect(rows).toHaveLength(10);
    expect(rows.every(q=>q.theme==='bases' && !previous.includes(q.id))).toBe(true);
  });
});
