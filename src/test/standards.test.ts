import { describe, expect, it } from "vitest";
import { normalizeStandardFilters } from "@/lib/standards";

describe("Consultation des références", () => {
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
