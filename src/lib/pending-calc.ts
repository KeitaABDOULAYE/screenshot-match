/** Calcul enregistré en attente de réouverture dans son module (lu une seule fois, côté navigateur). */
import type { SchemaValues } from './calc/schema';
import type { CoffretValues } from './calc/coffret';
import type { QuoteValues } from './calc/devis';
export interface PendingCalc {
  id: string;
  kind: string;
  title: string;
  projectId: string;
  projectName: string;
  inputs: unknown;
}

let pending: PendingCalc | null = null;

export function setPendingCalc(calc: PendingCalc) {
  pending = calc;
}

export function takePendingCalc(kind: string): PendingCalc | null {
  if (!pending || pending.kind !== kind) return null;
  const p = pending;
  pending = null;
  return p;
}

// Browser event hand-off only. Not a saved project and never given a fake calculation id.
let schemaDraft: SchemaValues | null = null;
export function setPendingSchemaDraft(values: SchemaValues) { schemaDraft = structuredClone(values); }
export function takePendingSchemaDraft(): SchemaValues | null {
  const draft = schemaDraft;
  schemaDraft = null;
  return draft;
}

let coffretDraft: CoffretValues | null = null;
export function setPendingCoffretDraft(values: CoffretValues) { coffretDraft = structuredClone(values); }
export function takePendingCoffretDraft(): CoffretValues | null {
  const draft = coffretDraft;
  coffretDraft = null;
  return draft;
}

let quoteDraft: QuoteValues | null = null;
export function setPendingQuoteDraft(values: QuoteValues) { quoteDraft = structuredClone(values); }
export function takePendingQuoteDraft(): QuoteValues | null {
  const draft = quoteDraft;
  quoteDraft = null;
  return draft;
}
