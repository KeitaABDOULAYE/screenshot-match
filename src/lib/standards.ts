import { queryOptions } from "@tanstack/react-query";
import { getStandard, listStandards } from "@/lib/standards.functions";

export const STANDARD_CATEGORIES = [
  { id: "installations", label: "Installations" },
  { id: "protections", label: "Protections" },
  { id: "tableaux", label: "Tableaux et coffrets" },
] as const;
export const STANDARDS_PAGE_SIZE = 6;
export function normalizeStandardFilters(input: { q?: string | undefined; cat?: string | undefined; page?: number | undefined }): { q: string; cat: "" | typeof STANDARD_CATEGORIES[number]["id"]; page: number } {
  return {
    q: (input.q ?? "").trim().slice(0, 120),
    cat: STANDARD_CATEGORIES.find((c) => c.id === input.cat)?.id ?? "",
    page: Number.isFinite(input.page) ? Math.max(1, Math.min(10000, Math.floor(input.page ?? 1))) : 1,
  };
}
export function standardsQuery(input: { q?: string | undefined; cat?: string | undefined; page?: number | undefined }) {
  const filters = normalizeStandardFilters(input);
  return queryOptions({ queryKey: ["standards", filters], queryFn: () => listStandards({ data: filters }), staleTime: 60000 });
}
export const standardQuery = (slug: string) => queryOptions({
  queryKey: ["standard", slug], queryFn: () => getStandard({ data: { slug } }), staleTime: 60000,
});
