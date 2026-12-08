import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export interface Installation {
  siteType?: string;
  network?: string;
  earthing?: string;
  location?: string;
}

export const SITE_TYPES = ["Habitation", "Tertiaire", "Industriel", "Agricole", "Autre"];
export const NETWORKS = ["Monophasé 230 V", "Triphasé 400 V"];
export const EARTHINGS = ["TT", "TN-S", "TN-C", "IT"];

export function installationLines(i: Installation) {
  return [
    { label: "Type d'installation", value: i.siteType ?? "" },
    { label: "Réseau", value: i.network ?? "" },
    { label: "Schéma de liaison à la terre", value: i.earthing ?? "" },
    { label: "Lieu", value: i.location ?? "" },
  ].filter((l) => l.value);
}

export const projectsQuery = queryOptions({
  queryKey: ["projects"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("projects")
      .select("id, name, description, installation, updated_at, calculations(count)")
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const projectQuery = (id: string) =>
  queryOptions({
    queryKey: ["projects", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, description, installation, created_at, updated_at, calculations(id, kind, title, inputs, report, created_at, updated_at)")
        .eq("id", id)
        .order("created_at", { referencedTable: "calculations", ascending: true })
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("id, full_name, profession, experience_level").maybeSingle();
    if (error) throw error;
    return data;
  },
});
