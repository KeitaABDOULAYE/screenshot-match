import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { standardsPublicClient } from "@/lib/standards.server";

export const listStandards = createServerFn({ method: "GET" })
  .inputValidator(z.object({ q: z.string().max(120), cat: z.enum(["", "installations", "protections", "tableaux"]), page: z.number().int().min(1).max(10000) }))
  .handler(async ({ data }) => {
    const client = standardsPublicClient();
    const filter = <T extends { eq: (column: string, value: string) => T; textSearch: (column: string, value: string, options: {type:"websearch";config:string}) => T }>(query:T) => {
      let filtered=query;
      if(data.cat)filtered=filtered.eq('category',data.cat);
      if(data.q)filtered=filtered.textSearch('search_document',data.q,{type:'websearch',config:'french'});
      return filtered;
    };
    const counter=filter(client.from('standards_library').select('slug',{count:'exact',head:true}).eq('published',true).eq('access','FREE'));
    const {count,error:countError}=await counter;
    if(countError)throw new Error('La bibliothèque n’a pas pu être chargée.');
    const total=count??0,start=(data.page-1)*6;
    const items: {slug:string;designation:string;title:string;category:string;edition:string;scope:string;access:string}[]=[];
    if(start>=total)return {items,total};
    while(items.length<6) {
      const query=filter(client.from('standards_library').select('slug,designation,title,category,edition,scope,access').eq('published',true).eq('access','FREE'));
      const {data:rows,error}=await query.order('slug').range(start+items.length,start+5);
      if(error)throw new Error('La bibliothèque n’a pas pu être chargée.');
      if(!rows?.length)break;
      items.push(...rows);
      if(start+items.length>=total)break;
    }
    return {items,total};
  });

export const getStandard = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().max(120) }))
  .handler(async ({ data }) => {
    const { data: row, error } = await standardsPublicClient().from("standards_library")
      .select("slug, designation, title, category, edition, scope, objective, notions, limits, source_name, source_url, checked_on, access")
      .eq("slug", data.slug).eq("published", true).eq("access", "FREE").maybeSingle();
    if (error) throw new Error("La fiche n’a pas pu être chargée.");
    return row;
  });
