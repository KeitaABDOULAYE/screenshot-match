# XYNERGIX CI — Deuxième évolution, premier lot architectural

Date : 2 janvier 2027. Le propriétaire a validé le bilan corrigé avant ces modifications. Ce rapport porte uniquement sur le premier lot ; il ne clôture pas les dix modules du document.

## Ajouts

- Page publique `/plans`, accessible par la navigation principale, et éditeur gratuit en français.
- Document architectural version 1, coordonnées en mètres : dimensions du bâtiment, source, murs avec longueur sur axe, épaisseur et hauteur, pièces rectangulaires, portes et fenêtres liées à un mur.
- Tracé par deux points, sélection, déplacement des murs/pièces à la souris, modification des propriétés et suppression cohérente des ouvertures lors de la suppression d’un mur.
- Ouvertures positionnées par distance depuis le début du mur, largeur/hauteur, allège des fenêtres et charnière des portes. Les ouvertures hors mur/hors hauteur et les superpositions sont refusées.
- Grille réglable et alignement sur grille ; cotations en mètres/centimètres sans conversion destructive du document ; zoom, déplacement de vue et pincement.
- Annuler/rétablir jusqu’à 100 actions ; suppression d’un mur et de ses ouvertures annulée ensemble. Alerte avant sortie avec changements non enregistrés.
- Plans personnels liés aux projets existants : sélection des projets et liste des plans paginées par curseur, sans charger tous les documents.
- Services de création/mise à jour/lecture/suppression. Une sauvegarde doit retourner un identifiant et une révision ; les mises à jour ciblent la révision lue et le déclencheur interdit de changer l’identité du plan. La suppression nécessite confirmation et cible aussi la révision.

## Réutilisations et préservation

Navigation, couleurs, formulaires, panneaux, connexion, droits PRO, TanStack Router/Query, zoom/pan existant et projets Cloud sont réutilisés. Aucun calcul, cours, schéma, devis, coffret, générateur ou rapport historique n’a été remplacé. Le plan ne copie pas les circuits et ne crée aucune liaison électrique.

La table nouvelle est dans le même Lovable Cloud, pas une base indépendante. Un projet peut avoir plusieurs plans. Le propriétaire peut consulter et supprimer ses plans après expiration PRO ; seul le propriétaire avec PRO actif peut créer/modifier, dans un projet lui appartenant. Aucune attribution de PRO artificielle.

Les empreintes actuelles de projects/calculations/quiz_attempts correspondent au relevé de l’audit : un projet conservé (`751878273cefe007b988600c80f88519`), zéro calcul et zéro tentative. Les catalogues comptent toujours 93 cours, 67 matériels, 19 normes et 172 questions ; leurs empreintes de cette exécution ne sont pas comparées aux anciennes car la méthode d’agrégation du relevé initial n’a pas été reproduite. Aucune écriture dans ces catalogues pendant ce lot.

## Fichiers

Ajoutés :
- `src/lib/architecture/plan.ts` : format, validations, géométrie, historique.
- `src/lib/architecture.functions.ts` : services Cloud authentifiés.
- `src/components/architectural-editor.tsx` : dessin, outils et propriétés.
- `src/routes/plans.tsx` : page, garde de sortie et gestion des plans.
- `src/test/architecture.test.ts` et `src/test/architecture-cloud.test.ts`.

Modifiés : `src/components/app-shell.tsx` (un lien), `src/test/calc.test.ts` (un cas de précision), `AGENTS.md` (une règle d’architecture), `roadmap.md` et ce bilan. Types Cloud, arbre de routes et métadonnées de migration ont été régénérés par les outils, pas édités manuellement.

## Migrations appliquées

1. `0016_architectural_plans_versioned.sql` : table `architectural_plans`, références aux projets, données versionnées, révision, index, droits minimaux, RLS propriétaire/PRO et déclencheur de contrôle d’identité/révision.
2. `0017_architectural_plan_policy_query_context.sql` : mêmes droits, appels de contexte utilisateur évalués une fois par requête. Aucun objet historique supprimé ni réécrit.

## Vérifications

- Compilation finale sans erreur.
- `bun run test -- --maxWorkers=2` : 404 tests réussis, 27 fichiers. Onze nouveaux tests couvrent précision, grille, déplacement, bornes, ouvertures, suppression/historique et refus Cloud anonyme.
- Navigateur ordinateur : mur et pièce tracés, porte/fenêtre ajoutées, longueur modifiée, mur déplacé sans changer sa longueur, suppression/annulation/rétablissement, centimètres, dimensions hors plan refusées, zoom/recentrage et garde de sortie.
- Téléphone 390 × 844 : pas de débordement horizontal de la page ; plan cadré à la largeur disponible et navigation accessible.
- Contexte tactile réel : création de mur par deux touchers, longueur exacte de 8 m et pincement à deux doigts augmentant le zoom.
- Compte propriétaire : compte accessible, projet existant chargé, liste des nouveaux plans vide. Requête réelle anonyme refusée et insertion réelle avec PRO expiré refusée (403), sans nouvelle ligne créée.
- Ancien calculateur `/dimensionnement/cables` ouvert ; tous les tests historiques repassés. Cela ne prouve pas toutes les commandes de tous les outils existants.
- La revue indépendante automatique n’a pas démarré car l’espace est sur l’offre gratuite ; ne pas présenter ce lot comme revu intégralement ou certifié sécurisé.

## Exemples et limites

L’espace initial 20 × 15 m n’est pas une dimension réelle de bâtiment. Les paramètres d’ajout sont des exemples modifiables : mur 0,20 m d’épaisseur et 2,80 m de hauteur ; porte 0,90 × 2,10 m au sol ; fenêtre 1,20 × 1,20 m avec allège 0,90 m. Ils ne sont ni des dimensions constructeur ni des prescriptions. Le propriétaire doit renseigner les mesures et leur source.

Les pièces sont des zones rectangulaires sans génération automatique de murs. Les murs sont tracés et cotés sur leur axe ; aucune résolution structurelle des jonctions ni construction automatique de bâtiment. Les portes montrent un battant, pas un modèle fabricant. Sans sauvegarde Cloud, les modifications sont une copie de travail temporaire : rechargement/fermeture les efface.

## Restant à terminer

- Succès réel d’enregistrement, réouverture, mise à jour, conflit de deux sauvegardes et suppression : attendent un compte autorisé PRO actif pour créer un plan de test. Aucun succès réel n’est annoncé pour ces parcours ; la lecture d’un plan sauvegardé après expiration reste aussi non exercée, faute de plan existant.
- Tests pratiques d’isolation de deux propriétaires et scan approfondi de sécurité : non réalisés dans ce lot.
- Lots suivants du bilan : équipements/symboles documentés et liaisons validées ; 3D issue de la même géométrie ; échanges confirmés avec circuits/calculs/documents ; agenda personnel ; PDF et intégration finale.
- Les limites et défauts historiques du bilan corrigé restent ceux de ce bilan ; ce lot n’annonce aucune correction d’un module existant non touché.
