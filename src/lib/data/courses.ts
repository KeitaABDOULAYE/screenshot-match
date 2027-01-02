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
  { title: "Courant d'un chauffe-eau", statement: "Exemple fictif : un chauffe-eau de 3 000 W est alimenté en 230 V monophasé sinusoïdal (cos φ = 1). Quel courant absorbe-t-il ? Que reste-t-il à vérifier pour la protection ?", solution: ["I = P / U = 3 000 / 230 ≈ 13,04 A.", "16 A est un calibre supérieur à ce courant, mais cela ne suffit pas à sélectionner la protection.", "Vérifier notamment câble et pose, courant admissible corrigé, court-circuit, pouvoir de coupure, notice et prescriptions applicables."] },
  { title: "Chute de tension d'une ligne de prises", statement: "Exemple fictif : circuit monophasé 230 V, 16 A, parcours de 20 m, cuivre 2,5 mm², cos φ = 1 et ρ1 donné = 0,0225 Ω·mm²/m. Calculez la chute et comparez à un objectif donné de 5 %.", solution: ["ΔU = 2 × Ib × L × ρ1 / S = 2 × 16 × 20 × 0,0225 / 2,5 = 5,76 V.", "ΔU % = 100 × 5,76 / 230 ≈ 2,50 %, inférieur à l’objectif de l’exercice de 5 %.", "L’objectif et la résistivité sont donnés, pas prescrits pour votre installation. Ajouter les autres tronçons et vérifier la limite réellement applicable."] },
  { title: "Intensité d'un moteur", statement: "Exemple fictif : moteur triphasé équilibré sinusoïdal, 400 V entre phases, puissance utile 7,5 kW, rendement 88 % et cos φ = 0,85. Estimez le courant à cette charge.", solution: ["I = Pu / (√3 × U × η × cos φ) = 7 500 / (√3 × 400 × 0,88 × 0,85).", "I ≈ 14,47 A. C’est une estimation, pas une valeur de plaque ni un réglage automatique.", "Le courant assigné, la protection, le démarrage et le réglage réel nécessitent plaque et notice constructeur."] },
  { title: "Prise de terre", statement: "Exemple fictif : piquet de 2 m, sol homogène de résistivité 100 Ω·m, modèle simplifié R ≈ ρ/L. En TT, avec IΔn = 500 mA et UL donné = 50 V, comparez l’estimation à UL/IΔn.", solution: ["R estimée ≈ ρ / L = 100 / 2 = 50 Ω dans le modèle donné.", "UL / IΔn = 50 / 0,5 = 100 Ω.", "50 Ω ≤ 100 Ω : la comparaison numérique est satisfaite, sans validation de l’installation.", "La résistance réelle se mesure ; géométrie, sol, dispositif différentiel, continuité et conditions applicables restent à vérifier."] },
  { title: "Éclairage d'un bureau", statement: "Exemple fictif : bureau de 8 m × 5 m, objectif donné de 500 lux, luminaires de 3 600 lm, facteur d’utilisation 0,5 et de maintenance 0,8. Combien de luminaires selon la méthode du flux ?", solution: ["Flux nécessaire = E × S / (U × Fm) = 500 × 40 / (0,5 × 0,8) = 50 000 lm.", "N = 50 000 / 3 600 ≈ 13,89, arrondi par excès à 14 luminaires.", "Objectif et facteurs sont des données de l’exercice, pas des valeurs prescrites. Implantation, uniformité, éblouissement et photométrie restent à étudier."] },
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
