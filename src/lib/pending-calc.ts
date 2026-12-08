/** Calcul enregistré en attente de réouverture dans son module (lu une seule fois, côté navigateur). */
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
