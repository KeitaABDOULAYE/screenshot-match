export interface LibraryItem {
  name: string;
  specs: string[];
  usage: string;
}

export interface LibraryCategory {
  id: string;
  title: string;
  items: LibraryItem[];
}

/** Caractéristiques générales par famille de matériel. Les valeurs exactes sont celles du fabricant. */
export const LIBRARY: LibraryCategory[] = [
  {
    id: "cables", title: "Câbles électriques",
    items: [
      { name: "H07V-U / H07V-R (fil rigide)", specs: ["Tension assignée 450/750 V", "Âme cuivre, isolant PVC, 70 °C en service", "Pose sous conduit ou goulotte"], usage: "Circuits des installations fixes sous conduit, câblage des tableaux." },
      { name: "U-1000 R2V", specs: ["Tension assignée 0,6/1 kV", "Âme cuivre, isolant PR (90 °C), gaine PVC", "Pose apparente, chemin de câbles, enterré sous fourreau"], usage: "Distribution dans les bâtiments et l'industrie, colonnes et départs de puissance." },
      { name: "U-1000 AR2V", specs: ["Tension assignée 0,6/1 kV", "Âme aluminium, isolant PR (90 °C)", "Raccordement par cosses ou bornes adaptées à l'aluminium"], usage: "Liaisons de forte section : branchements, alimentations de tableaux généraux." },
      { name: "H07RN-F (câble souple)", specs: ["Tension assignée 450/750 V", "Âme cuivre souple, isolant et gaine en caoutchouc", "Bonne tenue mécanique et à l'humidité"], usage: "Appareils mobiles, chantiers, pompes, rallonges industrielles." },
    ],
  },
  {
    id: "disjoncteurs", title: "Disjoncteurs",
    items: [
      { name: "Disjoncteur modulaire", specs: ["Norme NF EN 60898", "Calibres usuels de 2 à 125 A", "Courbes B, C, D", "Pouvoir de coupure courant : 4,5 — 6 — 10 kA"], usage: "Protection des circuits terminaux et divisionnaires en habitation et tertiaire." },
      { name: "Disjoncteur boîtier moulé", specs: ["Norme NF EN 60947-2", "Déclencheurs thermique et magnétique réglables", "Pouvoirs de coupure élevés"], usage: "Têtes de tableaux, départs de puissance en tertiaire et industrie." },
      { name: "Disjoncteur moteur magnéto-thermique", specs: ["Thermique réglable sur l'intensité du moteur", "Magnétique adapté au démarrage", "Sensible à l'absence de phase"], usage: "Protection et commande manuelle des moteurs." },
    ],
  },
  {
    id: "differentiels", title: "Interrupteurs différentiels",
    items: [
      { name: "Interrupteur différentiel", specs: ["Sensibilités : 10, 30, 100, 300, 500 mA", "Calibres usuels : 25, 40, 63 A et plus", "Types AC, A, F, B", "Ne protège pas contre les surintensités"], usage: "Protection des personnes contre les contacts indirects et, en 30 mA, protection complémentaire contre les contacts directs." },
      { name: "Disjoncteur différentiel", specs: ["Réunit protection contre les surintensités et protection différentielle", "Versions sélectives (type S) pour la tête d'installation"], usage: "Protection d'un circuit sensible ou tête d'installation en schéma TT." },
    ],
  },
  {
    id: "parafoudres", title: "Parafoudres",
    items: [
      { name: "Parafoudre de type 1", specs: ["Essayé en onde 10/350 µs (courant de choc Iimp)", "Installé à l'origine de l'installation"], usage: "Bâtiments équipés d'un paratonnerre ou fortement exposés." },
      { name: "Parafoudre de type 2", specs: ["Essayé en onde 8/20 µs (In, Imax)", "Niveau de protection Up à comparer à la tenue des matériels"], usage: "Protection générale des tableaux contre les surtensions atmosphériques ou de manœuvre." },
      { name: "Parafoudre de type 3", specs: ["Faible capacité d'écoulement", "Placé au plus près de l'appareil"], usage: "Protection fine des équipements sensibles, en complément d'un type 2." },
    ],
  },
  {
    id: "contacteurs", title: "Contacteurs",
    items: [
      { name: "Contacteur de puissance", specs: ["Norme NF EN 60947-4-1", "AC-1 : charges résistives", "AC-3 : moteurs à cage, coupure moteur lancé", "AC-4 : marche par à-coups, inversion", "Bobines 24, 48, 230 ou 400 V"], usage: "Commande à distance de moteurs, de chauffage, d'éclairage." },
      { name: "Contacteur modulaire", specs: ["Montage sur rail en tableau", "Versions jour/nuit avec marche forcée"], usage: "Chauffe-eau, éclairage, chauffage en tertiaire et habitation." },
    ],
  },
  {
    id: "relais", title: "Relais thermiques",
    items: [
      { name: "Relais thermique à bilames", specs: ["Réglage sur l'intensité nominale du moteur", "Classes de déclenchement 10 A, 10, 20, 30", "Compensé en température, sensible à la perte de phase"], usage: "Protection des moteurs contre les surcharges, associé à un contacteur et à une protection court-circuit." },
      { name: "Relais électronique de protection moteur", specs: ["Plage de réglage étendue", "Fonctions selon modèle : déséquilibre, blocage rotor, sonde thermique"], usage: "Moteurs importants ou à démarrage difficile." },
    ],
  },
  {
    id: "transformateurs", title: "Transformateurs",
    items: [
      { name: "Transformateur de distribution HTA/BT", specs: ["Puissances normalisées : 100, 160, 250, 400, 630, 800, 1 000 kVA…", "Couplage courant Dyn11", "Tension de court-circuit de l'ordre de 4 à 6 %"], usage: "Alimentation des installations à partir du réseau haute tension." },
      { name: "Transformateur de séparation / de sécurité", specs: ["Séparation électrique entre primaire et secondaire", "Sorties très basse tension de sécurité : 12, 24, 48 V"], usage: "Circuits de commande, éclairage en très basse tension, locaux à risques." },
    ],
  },
  {
    id: "moteurs", title: "Moteurs",
    items: [
      { name: "Moteur asynchrone triphasé à cage", specs: ["Vitesses de synchronisme à 50 Hz : 3 000, 1 500, 1 000, 750 tr/min", "Classes de rendement IE1 à IE4", "Couplage étoile ou triangle selon la tension du réseau", "Indice de protection courant : IP55"], usage: "Pompes, ventilateurs, compresseurs, convoyeurs : le moteur industriel le plus répandu." },
      { name: "Moteur asynchrone monophasé", specs: ["Démarrage par condensateur", "Puissances limitées (quelques kW)"], usage: "Petites machines et pompes sur réseau monophasé." },
    ],
  },
  {
    id: "luminaires", title: "Luminaires",
    items: [
      { name: "Dalle ou réglette LED", specs: ["Flux et puissance donnés par le fabricant", "Efficacité lumineuse couramment supérieure à 100 lm/W", "IP20 en intérieur sec"], usage: "Bureaux, salles de classe, commerces." },
      { name: "Luminaire étanche", specs: ["IP65 ou plus", "Corps résistant aux chocs"], usage: "Ateliers, parkings, locaux humides ou poussiéreux." },
      { name: "Projecteur", specs: ["Faisceau large ou concentré", "IP65 pour l'extérieur"], usage: "Éclairage extérieur, halls de grande hauteur, façades." },
    ],
  },
  {
    id: "tableaux", title: "Tableaux électriques",
    items: [
      { name: "Coffret modulaire", specs: ["Rangées de 13 ou 18 modules de 17,5 mm", "IP30 à IP40 en intérieur", "Prévoir environ 20 % de réserve"], usage: "Tableaux de répartition en habitation et petit tertiaire." },
      { name: "Coffret étanche", specs: ["IP55 à IP65", "Enveloppe isolante ou métallique"], usage: "Extérieur, locaux humides, chantiers." },
      { name: "Armoire de distribution", specs: ["Ensemble conforme à la NF EN 61439", "Jeux de barres, formes de séparation selon le besoin"], usage: "Tableaux généraux basse tension et tableaux industriels." },
    ],
  },
];
