import type { GeneratorInput } from '@/lib/generator-input';
import { fmt } from './types';

export type CableTakeoff = { status: 'pending'; detail: string } | {
  status: 'legacy' | 'documented'; quantity: number; unitPrice: number | null; designation: string; detail: string;
};
/** Purchase quantities only: extra stock and identical products never change the electrical route or create parallel conductors. */
export function generatorCableTakeoff(e: GeneratorInput['equipment'][number]): CableTakeoff {
  const length = e.cable?.length;
  if (length == null) return { status: 'pending', detail: 'Longueur du parcours électrique à renseigner.' };
  const p = e.cablePurchase;
  if (!p) return { status: 'legacy', quantity: length, unitPrice: null, designation: 'Câble à préciser', detail: 'Ancien métré : un parcours repris sans composition ni surplus implicite ; désignation, notice et quantité d’achat à vérifier.' };
  if (!p.designation.trim() || !p.reference.trim() || p.count === null || p.extraLength === null)
    return { status: 'pending', detail: 'Métré d’achat à compléter : désignation, notice, nombre de câbles identiques et surplus d’achat par câble. Aucun remplacement implicite par un parcours.' };
  const quantity = (length + p.extraLength) * p.count;
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e6)
    return { status: 'pending', detail: 'Quantité d’achat hors du domaine du devis : maximum 1 000 000 m par article.' };
  return { status: 'documented', quantity, unitPrice: p.price, designation: p.designation,
    detail: `Métré d’achat = (${fmt(length)} m de parcours + ${fmt(p.extraLength)} m de surplus par câble) × ${p.count} câble(s) identique(s) = ${fmt(quantity)} m. Notice déclarée : ${p.reference}. Surplus de stock non posé ; nombre de câbles acheté sans création de conducteurs en parallèle. Composition et compatibilité à vérifier.` };
}
