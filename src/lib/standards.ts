import { queryOptions } from "@tanstack/react-query";
import { getStandard, listStandards } from "@/lib/standards.functions";

export const STANDARD_CATEGORIES = [
  { id: "installations", label: "Installations" },
  { id: "protections", label: "Protections" },
  { id: "tableaux", label: "Tableaux et coffrets" },
] as const;
export const STANDARDS_PAGE_SIZE = 6;
/** Related public reference notices, not equivalent or interchangeable standards. */
export function relatedStandards(slug: string) {
  const groups = [
    [{ slug: "nf-c-13-100", label: "NF C 13-100" }, { slug: "nf-c-13-200", label: "NF C 13-200" }],
    [{ slug: "iec-62305-1", label: "IEC 62305-1" }, { slug: "iec-62305-2", label: "IEC 62305-2" }],
    [{ slug: "iec-60947-1", label: "IEC 60947-1" }, { slug: "iec-60947-2", label: "IEC 60947-2" }, { slug: "iec-60947-4-1", label: "IEC 60947-4-1" }],
    [{ slug: "iec-61008-1", label: "IEC 61008-1" }, { slug: "iec-61009-1", label: "IEC 61009-1" }],
  ];
  return groups.find((group) => group.some((s) => s.slug === slug))?.filter((s) => s.slug !== slug) ?? [];
}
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
