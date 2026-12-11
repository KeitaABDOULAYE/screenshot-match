export interface Course {
  slug: string;
  title: string;
  level: "Bases" | "Intermédiaire";
  minutes: number;
  summary: string;
  sections: { heading: string; paragraphs: string[]; formula?: string }[];
  tool?: { label: string; path: "/dimensionnement/chute-tension" | "/dimensionnement/cables" | "/dimensionnement/protections" | "/dimensionnement/terre" | "/dimensionnement/moteurs" | "/calculatrices" };
}

export const COURSES: Course[] = [
  {
    slug: "grandeurs-loi-ohm", title: "Grandeurs électriques et loi d'Ohm", level: "Bases", minutes: 8,
    summary: "Tension, courant, résistance, puissance : les quatre grandeurs à maîtriser avant tout calcul.",
    tool: { label: "Ouvrir les calculatrices", path: "/calculatrices" },
    sections: [
      { heading: "Tension, courant, résistance", paragraphs: ["La tension U (en volts) est la différence de potentiel entre deux points. Le courant I (en ampères) est le débit de charges qui traverse un conducteur. La résistance R (en ohms) s'oppose au passage du courant."], formula: "U = R × I" },
      { heading: "Puissance et énergie", paragraphs: ["La puissance P (en watts) est l'énergie consommée par seconde. L'énergie facturée s'exprime en kilowattheures : c'est la puissance multipliée par la durée d'utilisation."], formula: "P = U × I = R × I²   ;   E (kWh) = P (kW) × t (h)" },
      { heading: "Résistance d'un conducteur", paragraphs: ["La résistance d'un fil augmente avec sa longueur et diminue avec sa section. C'est pourquoi une ligne longue demande une section plus grosse.", "À 20 °C, la résistivité ρ vaut environ 0,0185 Ω·mm²/m pour le cuivre et 0,0294 Ω·mm²/m pour l'aluminium."], formula: "R = ρ × L / S" },
    ],
  },
  {
    slug: "puissances-alternatif", title: "Puissances en monophasé et en triphasé", level: "Bases", minutes: 10,
    summary: "Puissance active, réactive, apparente et facteur de puissance, en monophasé comme en triphasé.",
    tool: { label: "Ouvrir les calculatrices", path: "/calculatrices" },
    sections: [
      { heading: "Trois puissances", paragraphs: ["La puissance active P (kW) produit le travail utile. La puissance réactive Q (kvar) magnétise les moteurs et les transformateurs. La puissance apparente S (kVA) dimensionne les câbles et les sources."], formula: "S² = P² + Q²   ;   cos φ = P / S" },
      { heading: "Monophasé", paragraphs: ["Entre phase et neutre, la tension vaut 230 V sur un réseau 230/400 V."], formula: "P = U × I × cos φ" },
      { heading: "Triphasé", paragraphs: ["En triphasé équilibré, on utilise la tension entre phases (400 V) et le courant en ligne.", "À puissance égale, le courant en triphasé est nettement plus faible qu'en monophasé : les sections sont réduites."], formula: "P = √3 × U × I × cos φ" },
    ],
  },
  {
    slug: "chute-de-tension", title: "Comprendre la chute de tension", level: "Bases", minutes: 9,
    summary: "Pourquoi la tension baisse le long d'un câble et comment la limiter.",
    tool: { label: "Calculer une chute de tension", path: "/dimensionnement/chute-tension" },
    sections: [
      { heading: "Origine", paragraphs: ["Un câble possède une résistance et une réactance. Le courant qui le traverse provoque une perte de tension entre l'origine et le récepteur."] },
      { heading: "Formule", paragraphs: ["b vaut 2 en monophasé et √3 en triphasé. On prend ρ1 = 1,25 × ρ20 pour tenir compte de l'échauffement du conducteur, et λ ≈ 0,08 mΩ/m."], formula: "ΔU = b × Ib × L × (ρ1/S × cos φ + λ × sin φ)" },
      { heading: "Limites usuelles", paragraphs: ["Pour une installation alimentée par le réseau public basse tension, la NF C 15-100 retient 3 % pour l'éclairage et 5 % pour les autres usages (6 % et 8 % avec un poste privé).", "Ces limites s'entendent depuis l'origine de l'installation : les chutes des tronçons successifs s'additionnent."] },
    ],
  },
  {
    slug: "section-cable", title: "Choisir la section d'un câble", level: "Intermédiaire", minutes: 12,
    summary: "La démarche complète : courant d'emploi, protection, courant admissible, facteurs de correction, chute de tension.",
    tool: { label: "Dimensionner un câble", path: "/dimensionnement/cables" },
    sections: [
      { heading: "Les étapes", paragraphs: ["1. Calculer le courant d'emploi Ib du circuit. 2. Choisir le calibre In de la protection, immédiatement supérieur à Ib. 3. Déterminer les facteurs de correction. 4. Lire dans les tableaux la section dont le courant admissible corrigé Iz est au moins égal à In. 5. Vérifier la chute de tension et augmenter la section si nécessaire."], formula: "Ib ≤ In ≤ Iz   avec   Iz = Iz0 × k1 × k2" },
      { heading: "Facteurs de correction", paragraphs: ["k1 dépend de la température ambiante : un câble posé dans un local chaud évacue moins bien sa chaleur.", "k2 dépend du groupement : plusieurs circuits jointifs s'échauffent mutuellement."], formula: "k1 = √((θmax − θa) / (θmax − θref))" },
      { heading: "Mode de pose", paragraphs: ["Le même câble n'admet pas le même courant sous conduit, fixé sur une paroi, sur chemin de câbles ou enterré. Les normes classent les poses en méthodes de référence (B, C, E, D…)."] },
    ],
  },
  {
    slug: "protection-circuits", title: "Protéger un circuit", level: "Intermédiaire", minutes: 11,
    summary: "Surcharges, courts-circuits, défauts d'isolement : quel appareil pour quel risque.",
    tool: { label: "Dimensionner une protection", path: "/dimensionnement/protections" },
    sections: [
      { heading: "Trois risques, trois fonctions", paragraphs: ["La surcharge est un courant un peu trop élevé pendant longtemps : elle est traitée par le déclencheur thermique ou le fusible gG.", "Le court-circuit est un courant très élevé : il est coupé par le déclencheur magnétique ou le fusible.", "Le défaut d'isolement fait fuir le courant vers la terre : il est détecté par le dispositif différentiel."] },
      { heading: "Courbes de déclenchement", paragraphs: ["Courbe B : magnétique entre 3 et 5 In. Courbe C : entre 5 et 10 In, usage général. Courbe D : entre 10 et 20 In, pour les forts courants d'appel."] },
      { heading: "Coordination avec le câble", paragraphs: ["Le câble est protégé contre les surcharges si In ≤ Iz pour un disjoncteur. Pour un fusible gG, il faut In × k3 ≤ Iz avec k3 = 1,31 sous 16 A et 1,10 à partir de 16 A."], formula: "Ib ≤ In ≤ Iz   et   I2 ≤ 1,45 × Iz" },
    ],
  },
  {
    slug: "mise-a-la-terre", title: "Mise à la terre et schéma TT", level: "Intermédiaire", minutes: 10,
    summary: "Le rôle de la prise de terre et la condition de sécurité avec le différentiel.",
    tool: { label: "Vérifier une prise de terre", path: "/dimensionnement/terre" },
    sections: [
      { heading: "À quoi sert la terre", paragraphs: ["Relier les masses métalliques à la terre permet au courant de défaut de s'écouler et au différentiel de couper l'alimentation avant qu'une tension dangereuse n'apparaisse."] },
      { heading: "Condition de protection", paragraphs: ["En schéma TT, la résistance de la prise de terre RA et la sensibilité IΔn du différentiel doivent limiter la tension de contact à UL (50 V, ou 25 V en conditions mouillées).", "Avec un différentiel 500 mA : RA ≤ 100 Ω. Avec 300 mA : RA ≤ 167 Ω."], formula: "RA × IΔn ≤ UL" },
      { heading: "Estimer une prise de terre", paragraphs: ["Pour un piquet vertical de longueur L dans un sol de résistivité ρ : R ≈ ρ / L. Pour une boucle à fond de fouille de périmètre L : R ≈ 2ρ / L. Seule la mesure sur site donne la valeur réelle."], formula: "R = ρ / L   (piquet)   ;   R = 2ρ / L   (boucle)" },
    ],
  },
];

export const FORMULAS: { group: string; items: { name: string; formula: string; note: string }[] }[] = [
  { group: "Lois de base", items: [
    { name: "Loi d'Ohm", formula: "U = R × I", note: "U en V, R en Ω, I en A" },
    { name: "Puissance en continu", formula: "P = U × I = R × I² = U² / R", note: "P en W" },
    { name: "Énergie", formula: "E = P × t", note: "kWh = kW × h" },
    { name: "Résistance d'un conducteur", formula: "R = ρ × L / S", note: "ρ en Ω·mm²/m, L en m, S en mm²" },
  ] },
  { group: "Alternatif", items: [
    { name: "Puissance active monophasée", formula: "P = U × I × cos φ", note: "U entre phase et neutre" },
    { name: "Puissance active triphasée", formula: "P = √3 × U × I × cos φ", note: "U entre phases" },
    { name: "Puissance apparente", formula: "S = √(P² + Q²)", note: "S en VA, Q en var" },
    { name: "Compensation", formula: "Qc = P × (tan φ1 − tan φ2)", note: "Qc en kvar pour P en kW" },
  ] },
  { group: "Dimensionnement", items: [
    { name: "Chute de tension", formula: "ΔU = b × Ib × L × (ρ1/S × cos φ + λ × sin φ)", note: "b = 2 en mono, √3 en tri" },
    { name: "Coordination câble / protection", formula: "Ib ≤ In ≤ Iz ; I2 ≤ 1,45 × Iz", note: "Iz = Iz0 × facteurs de correction" },
    { name: "Intensité d'un moteur triphasé", formula: "In = Pu / (√3 × U × η × cos φ)", note: "Pu puissance utile en W" },
    { name: "Condition de terre (TT)", formula: "RA × IΔn ≤ UL", note: "UL = 50 V ou 25 V" },
    { name: "Nombre de luminaires", formula: "N = E × S / (Φ × U × Fm)", note: "E en lux, S en m², Φ en lumens" },
  ] },
];

export const EXERCISES: { title: string; statement: string; solution: string[] }[] = [
  { title: "Courant d'un chauffe-eau", statement: "Un chauffe-eau de 3 000 W est alimenté en 230 V monophasé (cos φ = 1). Quel courant absorbe-t-il et quel calibre de disjoncteur choisir ?", solution: ["I = P / U = 3 000 / 230 = 13,0 A.", "Le calibre normalisé immédiatement supérieur est 16 A."] },
  { title: "Chute de tension d'une ligne de prises", statement: "Un circuit monophasé 230 V de 16 A, long de 20 m, est câblé en 2,5 mm² cuivre (cos φ = 1). Calculez la chute de tension.", solution: ["ΔU = 2 × Ib × L × ρ1 / S = 2 × 16 × 20 × 0,0225 / 2,5 = 5,76 V.", "ΔU % = 5,76 / 230 = 2,5 % : inférieur à la limite de 5 %."] },
  { title: "Intensité d'un moteur", statement: "Un moteur triphasé 400 V a une puissance utile de 7,5 kW, un rendement de 88 % et un cos φ de 0,85. Quelle est son intensité nominale ?", solution: ["In = Pu / (√3 × U × η × cos φ) = 7 500 / (1,732 × 400 × 0,88 × 0,85).", "In ≈ 14,5 A. Le relais thermique est réglé à cette valeur."] },
  { title: "Prise de terre", statement: "Un piquet de 2 m est planté dans un sol de résistivité 100 Ω·m. Le différentiel de tête est de 500 mA. La prise de terre convient-elle ?", solution: ["R ≈ ρ / L = 100 / 2 = 50 Ω.", "RA max = UL / IΔn = 50 / 0,5 = 100 Ω.", "50 Ω ≤ 100 Ω : la condition est respectée, à confirmer par une mesure."] },
  { title: "Éclairage d'un bureau", statement: "Un bureau de 8 m × 5 m doit être éclairé à 500 lux avec des luminaires de 3 600 lm. Facteur d'utilisation 0,5, facteur de maintenance 0,8. Combien de luminaires ?", solution: ["Flux nécessaire = E × S / (U × Fm) = 500 × 40 / (0,5 × 0,8) = 50 000 lm.", "N = 50 000 / 3 600 = 13,9, soit 14 luminaires."] },
];

export const QUIZ: { question: string; choices: string[]; answer: number; why: string }[] = [
  { question: "Quelle relation doit être respectée entre le courant d'emploi, le calibre de la protection et le courant admissible du câble ?", choices: ["In ≤ Ib ≤ Iz", "Ib ≤ In ≤ Iz", "Iz ≤ In ≤ Ib"], answer: 1, why: "La protection doit laisser passer le courant d'emploi et déclencher avant que le câble ne soit surchargé." },
  { question: "En triphasé équilibré, la puissance active vaut :", choices: ["P = U × I × cos φ", "P = 3 × U × I", "P = √3 × U × I × cos φ"], answer: 2, why: "Avec U la tension entre phases et I le courant en ligne." },
  { question: "Quelle courbe de disjoncteur convient à un moteur à fort courant de démarrage ?", choices: ["Courbe B", "Courbe C", "Courbe D"], answer: 2, why: "La courbe D déclenche entre 10 et 20 In et supporte les forts appels de courant." },
  { question: "Un interrupteur différentiel 30 mA protège :", choices: ["Les personnes contre les défauts d'isolement", "Le câble contre les surcharges", "Le circuit contre les courts-circuits"], answer: 0, why: "Il ne détecte que les courants de fuite : une protection contre les surintensités reste nécessaire." },
  { question: "Si la longueur d'un câble double, sa chute de tension :", choices: ["Est divisée par deux", "Reste identique", "Double"], answer: 2, why: "La chute de tension est proportionnelle à la longueur." },
  { question: "En schéma TT avec un différentiel 500 mA et UL = 50 V, la résistance de terre maximale est :", choices: ["50 Ω", "100 Ω", "500 Ω"], answer: 1, why: "RA ≤ UL / IΔn = 50 / 0,5 = 100 Ω." },
  { question: "Quand la température ambiante augmente, le courant admissible d'un câble :", choices: ["Augmente", "Diminue", "Ne change pas"], answer: 1, why: "Le câble évacue moins bien sa chaleur : on applique un facteur de correction inférieur à 1." },
  { question: "Quel fusible protège un câble contre les surcharges ?", choices: ["Le fusible aM", "Le fusible gG", "Aucun fusible"], answer: 1, why: "Le fusible aM ne protège que contre les courts-circuits ; il accompagne un relais thermique." },
];

export const TIPS = [
  "Notez toujours les hypothèses d'un calcul : mode de pose, température, nombre de circuits groupés.",
  "Relevez l'intensité sur la plaque signalétique d'un moteur plutôt que de la calculer quand c'est possible.",
  "Additionnez les chutes de tension de l'origine jusqu'au récepteur, tronçon par tronçon.",
  "Prévoyez une réserve dans les tableaux et sur les sources pour les extensions futures.",
  "Une prise de terre se mesure : l'estimation par la résistivité ne suffit pas.",
];
