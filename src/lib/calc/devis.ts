import { CalcError, type CalcDef, type ReportBody } from './types';

export interface QuoteLine { id: string; designation: string; unit: string; quantity: number; unitPrice: number | null }
export interface QuoteValues {
  reference: string; client: string; issuer: string; date: string; observations: string;
  labor: number | null; fees: number | null; lines: QuoteLine[];
}
export const EMPTY_QUOTE: QuoteValues = { reference: '', client: '', issuer: '', date: '', observations: '', labor: null, fees: null, lines: [] };
export const money = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} FCFA`;
/** XOF totals are rounded per line to whole francs, then summed. Null prices are not free items. */
export function quoteTotals(v: QuoteValues) {
  if (v.lines.length > 200) throw new CalcError('Le devis est limité à 200 lignes.');
  const ids = new Set<string>();
  const missing: string[] = [];
  const checkAmount = (n: number | null, label: string) => {
    if (n === null) { missing.push(label); return; }
    if (!Number.isFinite(n) || n < 0 || n > 1e12) throw new CalcError(`${label} : montant positif ou nul requis (maximum 1 000 milliards FCFA).`);
  };
  const amounts = v.lines.map((line, i) => {
    if (!line.id || ids.has(line.id)) throw new CalcError('Les identifiants des lignes doivent être uniques.');
    ids.add(line.id);
    if (!line.designation.trim()) missing.push(`Désignation de la ligne ${i + 1}`);
    if (!Number.isFinite(line.quantity) || line.quantity <= 0 || line.quantity > 1e6) throw new CalcError(`Ligne ${i + 1} : quantité strictement positive requise (maximum 1 000 000).`);
    checkAmount(line.unitPrice, `Prix de la ligne ${i + 1}`);
    if (line.unitPrice === null) return null;
    const amount = Math.round(line.quantity * line.unitPrice);
    if (!Number.isSafeInteger(amount)) throw new CalcError(`Ligne ${i + 1} : montant trop élevé.`);
    return amount;
  });
  checkAmount(v.labor, 'Main-d’œuvre'); checkAmount(v.fees, 'Frais complémentaires');
  if (!v.lines.length) missing.push('Au moins une ligne de matériel');
  const material = amounts.reduce<number>((total, a) => total + (a ?? 0), 0);
  const total = material + Math.round(v.labor ?? 0) + Math.round(v.fees ?? 0);
  if (!Number.isSafeInteger(total)) throw new CalcError('Le total dépasse la précision de calcul disponible.');
  return { amounts, material, total, missing, complete: missing.length === 0 };
}
export function quoteReport(v: QuoteValues): ReportBody {
  const t = quoteTotals(v);
  return {
    summary: [{ label: t.complete ? 'Total du devis' : 'Sous-total renseigné (devis incomplet)', value: money(t.total) }, { label: 'Matériel renseigné', value: money(t.material) }, { label: 'Main-d’œuvre', value: v.labor === null ? 'Non renseignée' : money(Math.round(v.labor)) }, { label: 'Frais complémentaires', value: v.fees === null ? 'Non renseignés' : money(Math.round(v.fees)) }],
    checks: [{ label: 'Complétude du chiffrage', status: t.complete ? 'info' : 'warn', detail: t.complete ? 'Les quantités et montants sont renseignés. Les prix restent ceux saisis par l’utilisateur.' : `À renseigner : ${t.missing.join(' ; ')}. Le sous-total ne constitue pas un devis complet.` }],
    steps: [{ title: 'Totaux en FCFA', formula: 'Ligne = arrondi(quantité × prix unitaire) ; total = somme des lignes + main-d’œuvre + frais', detail: 'Arrondi à un franc par ligne et sur chaque forfait avant addition. Aucun prix ni taxe ne sont ajoutés automatiquement.' }],
    table: { head: ['Désignation', 'Quantité', 'Unité', 'Prix unitaire', 'Montant'], rows: v.lines.map((l, i) => [l.designation || 'À renseigner', String(l.quantity).replace('.', ','), l.unit, l.unitPrice === null ? 'À renseigner' : `${l.unitPrice.toLocaleString('fr-FR')} FCFA`, t.amounts[i] === null || t.amounts[i] === undefined ? 'À renseigner' : money(t.amounts[i]!)]) },
    hypotheses: ['Prix et quantités fournis par l’utilisateur, sans catalogue de prix préchargé.', 'Main-d’œuvre et frais sont des forfaits en FCFA.', 'Aucune TVA, remise ou majoration automatique ; précisez les conditions fiscales et commerciales dans les observations.'],
    limits: ['Chiffrage à relire avant transmission au client. Il ne vaut ni validation technique ni facture.', v.observations ? `Observations : ${v.observations}` : 'Observations commerciales non renseignées.'],
    references: ['Prix fournisseurs et références matérielles à vérifier par l’utilisateur.'],
  };
}
export const quoteDef: CalcDef<QuoteValues> = { kind: 'devis', title: 'Devis électrique', description: 'Quantitatif et chiffrage modifiables.', defaults: EMPTY_QUOTE, fields: [], compute: quoteReport };
