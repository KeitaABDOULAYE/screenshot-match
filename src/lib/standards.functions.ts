import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { standardsPublicClient } from "@/lib/standards.server";

export const listStandards = createServerFn({ method: "GET" })
  .inputValidator(z.object({ q: z.string().max(120), cat: z.enum(["", "installations", "protections", "tableaux"]), page: z.number().int().min(1).max(10000) }))
  .handler(async ({ data }) => {
    const client = standardsPublicClient();
    let query = client.from("standards_library")
      .select("slug, designation, title, category, edition, scope, access", { count: "exact" })
      .eq("published", true).eq("access", "FREE");
    if (data.cat) query = query.eq("category", data.cat);
    if (data.q) query = query.textSearch("search_document", data.q, { type: "websearch", config: "french" });
    const start = (data.page - 1) * 6;
    const { data: rows, count, error } = await query.order("slug").range(start, start + 5);
    if (error && error.code !== "PGRST103") throw new Error("La bibliothèque n’a pas pu être chargée.");
    return { items: rows ?? [], total: count ?? 0 };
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
