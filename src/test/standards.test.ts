import { describe, expect, it } from "vitest";
import { normalizeStandardFilters, relatedStandards } from "@/lib/standards";

describe("Consultation des références", () => {
  it("relie les domaines HTA distincts sans relier la fiche à elle-même", () => {
    expect(relatedStandards("nf-c-13-100")).toEqual([{ slug: "nf-c-13-200", label: "NF C 13-200" }]);
    expect(relatedStandards("nf-c-13-200")).toEqual([{ slug: "nf-c-13-100", label: "NF C 13-100" }]);
  });
  it("relie les principes foudre à l’évaluation du risque", () => {
    expect(relatedStandards("iec-62305-1")).toEqual([{ slug: "iec-62305-2", label: "IEC 62305-2" }]);
  });
  it("relie les trois référentiels industriels et laisse les inconnus sans lien", () => {
    expect(relatedStandards("iec-60947-4-1").map((r) => r.slug)).toEqual(["iec-60947-1", "iec-60947-2"]);
    expect(relatedStandards("inconnue")).toEqual([]);
  });
  it("conserve une catégorie connue et nettoie la recherche", () => {
    expect(normalizeStandardFilters({ q: "  courant alternatif  ", cat: "protections", page: 2 })).toEqual({ q: "courant alternatif", cat: "protections", page: 2 });
  });
  it("ignore une catégorie inconnue sans masquer le catalogue", () => {
    expect(normalizeStandardFilters({ cat: "inconnue" }).cat).toBe("");
  });
  it("borne la recherche et la pagination avant la requête", () => {
    expect(normalizeStandardFilters({ q: "x".repeat(121), page: -3 })).toEqual({ q: "x".repeat(120), cat: "", page: 1 });
    expect(normalizeStandardFilters({ page: Infinity }).page).toBe(1);
    expect(normalizeStandardFilters({ page: 10001 }).page).toBe(10000);
    expect(normalizeStandardFilters({ page: 2.9 }).page).toBe(2);
  });
});
