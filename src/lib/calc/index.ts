/** Catalogue des modules de dimensionnement (titre, description, adresse). */
export const CALCS = [
  { kind: "bilan-puissance", path: "/dimensionnement/bilan-puissance", title: "Bilan de puissance", description: "Récepteurs, coefficients ku et ks, puissance totale et puissance appelée." },
  { kind: "cables", path: "/dimensionnement/cables", title: "Câbles", description: "Section normalisée, courant admissible, mode de pose, température, chute de tension." },
  { kind: "protections", path: "/dimensionnement/protections", title: "Protections", description: "Disjoncteurs, différentiels, fusibles, courbes et coordination avec le câble." },
  { kind: "chute-tension", path: "/dimensionnement/chute-tension", title: "Chute de tension", description: "Monophasé et triphasé, résultat en volts et en pourcentage, comparaison à la limite." },
  { kind: "moteurs", path: "/dimensionnement/moteurs", title: "Moteurs", description: "Intensité nominale, protections et câble d'alimentation." },
  { kind: "terre", path: "/dimensionnement/terre", title: "Mise à la terre", description: "Résistance de terre estimée et vérification de sécurité." },
  { kind: "eclairage", path: "/dimensionnement/eclairage", title: "Éclairage", description: "Nombre de luminaires et puissance totale selon le local." },
] as const;

export type CalcKind = (typeof CALCS)[number]["kind"];

export function calcMeta(kind: string) {
  if (kind === "schema-libre") return { kind: "schema-libre", path: "/schemas-libres", title: "Schéma électrique libre", description: "Composants et bornes explicitement raccordés." } as const;
  if (kind === "schema-variateur") return { kind: "schema-variateur", path: "/schemas-variateur", title: "Puissance et documentation · variateur", description: "Entrée/sortie triphasées et données déclarées." } as const;
  if (kind === "schema-etoile-triangle") return { kind: "schema-etoile-triangle", path: "/schemas-etoile-triangle", title: "Commande et puissance · étoile-triangle", description: "Six bornes, trois contacteurs et transition ouverte." } as const;
  if (kind === "schema-inversion") return { kind: "schema-inversion", path: "/schemas-inversion", title: "Commande et puissance · inversion de sens", description: "Deux contacteurs et verrouillages croisés." } as const;
  if (kind === "generateur") return { kind: "generateur", path: "/generateur", title: "Proposition d’installation", description: "Besoins par pièce et bilan prévisionnel." } as const;
  if (kind === "schema-industriel") return { kind: "schema-industriel", path: "/schemas-industriels", title: "Commande et puissance · démarrage direct", description: "Moteur triphasé et auto-maintien." } as const;
  if (kind === "schema") return { kind: "schema", path: "/schemas", title: "Schéma de distribution électrique", description: "Conducteurs et départs modifiables." } as const;
  if (kind === "coffret") return { kind: "coffret", path: "/coffrets", title: "Vue de face du coffret", description: "Implantation sur rails DIN." } as const;
  return CALCS.find((c) => c.kind === kind);
}
