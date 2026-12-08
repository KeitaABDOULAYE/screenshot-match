export const PRO_PRICE_FCFA = 1000;
export const TRIAL_DAYS = 7;

export interface SubscriptionDates {
  trial_ends_at: string | null;
  pro_until: string | null;
}

/** Même règle que la fonction is_pro de la base : essai en cours ou accès PRO non expiré. */
export function isProActive(sub: SubscriptionDates | null | undefined, now: Date = new Date()): boolean {
  if (!sub) return false;
  const t = now.getTime();
  return [sub.trial_ends_at, sub.pro_until].some((d) => d !== null && new Date(d).getTime() > t);
}

export const FREE_FEATURES = [
  "Tous les calculs de dimensionnement",
  "Calculatrices électriques",
  "Schéma unifilaire",
  "Bibliothèque de matériels",
  "Cours, formules, exercices et quiz",
];

export const PRO_FEATURES = [
  "Gestion complète des projets",
  "Enregistrement et modification des calculs",
  "Historique des projets",
  "Export des résultats en PDF",
];
