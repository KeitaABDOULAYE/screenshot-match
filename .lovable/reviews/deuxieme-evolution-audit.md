# XYNERGIX CI — Audit préalable à la deuxième évolution

Date : 2 janvier 2027. Version 2 — bilan corrigé après demande du propriétaire. Document directeur : XYNERGIX_CI_2em_EVOLUTION.docx, neuf pages lues intégralement.

## 0. Erreurs du premier bilan et corrections

Ce document remplace la première version pour les conclusions et qualifications ci-dessous. Il constitue un audit préalable documenté, mais pas une validation fonctionnelle exhaustive de toute l’application. Le développement reste suspendu : la demande de correction n’est pas une approbation de modification.

| Erreur ou formulation trop large de la version 1 | Correction | Preuve / conséquence |
| --- | --- | --- |
| « Audit terminé » pouvait être compris comme audit complet et fonctionnement validé | Inventaire et revue ciblée effectués ; couverture fonctionnelle partielle. Les parcours non exercés restent explicitement ouverts. | 393 tests ne couvrent pas tous les parcours ; l’examinateur indépendant a lu le dernier diff seulement. |
| « Un compte/profil » assimilait un profil à un compte d’authentification | Un profil et un abonnement ont été comptés ; cela ne démontre pas le nombre total de comptes d’authentification. | Relecture actuelle : profiles = 1, subscriptions = 1 ; aucun décompte d’auth.users utilisé pour cette conclusion. |
| « Chaque CalcDef produit un Report » était techniquement inexact | compute produit un ReportBody ; CalcPage complète le titre et les entrées pour constituer le Report. | src/lib/calc/types.ts:36,51–57 ; src/components/calc/calc-page.tsx:71–73. |
| « Vraie sauvegarde/reprise à développer » pouvait laisser croire que l’implantation n’est jamais sauvegardée | L’implantation actuelle est incluse dans le document de schéma sauvegardé en PRO ; le nouveau plan architectural autonome manque. La sauvegarde actuelle n’a pas été exercée avec PRO actif dans cet audit. | src/components/schema-floor.tsx:75 ; src/routes/schemas.tsx:62,136. |
| « Les dix modules restent à réaliser » masquait la réutilisation de fonctions existantes | Les modules 1–3,5,7–10 possèdent des briques partielles ; 3D et agenda ne sont pas repérés dans l’inventaire. Les exigences restantes sont détaillées, pas comptées comme dix modules totalement absents. | Matrice corrigée ci-dessous. |
| Les types d’équipements, unités et gestes étaient résumés trop brièvement | Tous les types électriques demandés, mètres/centimètres, actions, caméra et vues d’agenda sont désormais énumérés. | Modules 1–6 du document source. |
| « Les données sont inchangées » pouvait suggérer une vérification de toutes les tables | Aucune écriture métier faite ; empreintes avant/après des projets, calculs et tentatives comparées. Les empreintes des catalogues n’ont été relevées qu’au départ ; pas de contrôle global de toutes les tables/auth. | État de référence et limites de preuve en section 7. |
| « Aucun remplacement n’est requis » était trop catégorique | Aucun remplacement n’est justifié par les preuves actuelles. Tout remplacement ultérieur exige une nécessité démontrée et votre validation. | Règle finale du document ; choix d’architecture à confirmer par le prototype technique futur. |
| L’absence de migrations dans la copie pouvait faire conclure qu’il n’existe aucun historique Cloud | Aucun fichier de migration n’est présent dans la copie examinée ; l’historique Cloud n’a pas été consulté. La reproductibilité reste à vérifier, sans diagnostiquer une absence de migrations en base. | Inventaire de supabase et observation limitée de l’examinateur. |
| L’absence de signalement de sécurité pouvait être lue comme « sécurisé » | Les résultats disponibles n’ont pas de signalement ; scans base/dépendances non à jour, pas de scan profond fourni. Aucune certification de sécurité. | Résultats relus le 2 janvier 2027 ; section 7. |

## 1. Conclusion

L’application doit être étendue, pas reconstruite. Son architecture de calculs purs, rapports communs, éditeurs de schémas, projets Cloud et exports PDF constitue une base réutilisable. L’implantation actuelle ne constitue pas encore l’éditeur architectural demandé : elle décrit un rectangle, des zones rectangulaires, des murs sans épaisseur/ouvertures et des points rattachés à des départs.

Aucune fonctionnalité applicative, aucun abonnement et aucune donnée métier n’ont été modifiés pendant cet audit ni sa correction. Aucune migration réalisée. Les nouveaux outils ne sont pas annoncés livrés. Les corrections ci-dessous concernent le rapport, pas les défauts de l’application.

## 2. Architecture et inventaire

- React 19, TypeScript strict, TanStack Start et Router, React Query, Tailwind 4 ; 217 fichiers sous src au moment de l’inventaire.
- Routes publiques : accueil, sept dimensionnements, calculatrices, schémas de distribution, schéma libre, démarrage direct, inversion, étoile-triangle, variateur, coffrets, générateur, bibliothèques, normes, aide et formation.
- Routes privées : compte, projets/historique, détail de projet, devis de projet et devis issu du générateur. Le parent privé vérifie la session, sans modifier le caractère public des calculs.
- Calculs dans src/lib/calc ; compute de chaque CalcDef retourne un ReportBody, que CalcPage complète en Report avec titre, entrées, résultats, contrôles, étapes, hypothèses, limites et références. CalcPage et ReportView sont réutilisables.
- Les schémas et coffrets ont leurs éditeurs et dessins SVG ; react-zoom-pan-pinch est déjà installé.
- Le générateur réutilise bilan, câbles, schéma, coffret et devis. Ses transferts vers les éditeurs sont des brouillons en mémoire, pas une synchronisation durable.
- Les sauvegardes actuelles utilisent projects.installation, calculations.inputs et calculations.report. Les instantanés facultatifs Report.drawings alimentent les PDF ; les anciens rapports sans dessin restent supportés.
- Les catalogues de cours, matériels et normes sont recherchés/paginés dans Cloud. Les formules, conseils et exercices historiques locaux restent utilisés ; ce ne sont pas tous des doublons à supprimer.
- Aucun module architectural 3D, aucune dépendance Three.js et aucune page Agenda repérés.

## 3. Données, comptes et accès

### Structure observée en lecture seule

| Table | Rôle actuel |
| --- | --- |
| projects | Identification, propriétaire, installation JSON, avancement |
| calculations | Documents liés au projet : type, entrées JSON, rapport JSON, dates |
| profiles | Nom, profession, niveau d’expérience, propriétaire |
| subscriptions | Essai et dates d’accès PRO |
| quiz_questions / quiz_attempts | Banque publique, résultats personnels notés par déclencheur |
| course_library / course_content_pro | Aperçus publics et cours complets PRO séparés |
| material_library / material_content_pro | Fiches publiques et détails PRO séparés |
| standards_library | Notices pédagogiques publiques |

Toutes ces tables ont RLS activée. Les projets/documents sont lisibles et supprimables par leur propriétaire ; leurs insertions/modifications demandent PRO. Les nouveaux plans et événements n’ont pas encore de table dédiée. calculations.project_id possède une clé étrangère vers projects ; supprimer le projet supprime ses documents, comportement existant à préserver sans l’appliquer inconsidérément aux futurs événements.

Les privilèges SQL des tables historiques projects, calculations, profiles et subscriptions sont larges pour anon/authenticated, mais les politiques RLS limitent les opérations. Les tables de catalogues sont en lecture seule ; les textes PRO n’accordent aucune lecture à anon. Le futur lot doit utiliser des privilèges minimaux, sans désactiver RLS.

La session du propriétaire a été restaurée pour vérifier le compte et l’historique. Le relevé initial constate un profil, un abonnement expiré, un projet et aucun calcul ni résultat de quiz enregistré. Le nombre total de comptes d’authentification n’a pas été établi. Le 2 janvier à la correction : les décomptes des cinq tables sont identiques, sans nouvelle comparaison globale d’empreintes. Aucun accès PRO actif disponible : sauvegarde/mise à jour PRO réelle, export PRO et lecture intégrale PRO ne sont pas validés par cet audit. Les réglages hébergés des fournisseurs de connexion, le parcours Google, l’inscription et les emails ne sont pas vérifiés ; le code montre les contrôles de connexion email et Google existants.

Règles commerciales conservées : tous les calculs et quiz gratuits ; quiz illimités. Projets/sauvegarde/PDF/générateur et contenus approfondis PRO. 1 000 FCFA/mois, essai sept jours, aucun paiement simulé. Accès choisis par le propriétaire : dessin 2D et visualisation 3D gratuits ; sauvegarde des plans en PRO ; agenda gratuit avec compte connecté. Le dessin et les changements dans une copie de travail restent gratuits ; enregistrer ces changements dans Cloud nécessite PRO. La simple consultation de données déjà sauvegardées doit préserver les droits existants des projets, actuellement lisibles par leur propriétaire même après expiration. Ne pas transformer « sauvegarde PRO » en retrait automatique de toutes les données. Aucun droit existant n’est modifié.

## 4. Écart par module du document

| Module demandé | Réutilisable | À développer / vérifier |
| --- | --- | --- |
| 1. Plan architectural 2D | Coordonnées en mètres, rectangle, zones, murs déclarés, zoom/pan, SVG | Murs de longueur/épaisseur modifiables, pièces/espaces, portes/fenêtres, dimensions réelles, affichage mètres/centimètres, sélectionner/déplacer/supprimer, grille/alignement, cotations, annuler/rétablir ; sauvegarde/reprise du nouveau format architectural, sans retirer la sauvegarde intégrée actuelle |
| 2. Implantation électrique | Points liés à un départ/zone, libellés | Points lumineux, interrupteurs simples et va-et-vient, prises ordinaires/spécialisées, boîtes de dérivation, tableaux, points d’alimentation et équipements divers ; propriétés/désignation, déplacement/orientation/modification/suppression, pièce/circuit ; bibliothèque documentée extensible, normalisation à vérifier |
| 3. Circuits et liaisons | Départs stables, connexions explicites, phases/N/PE, cheminements géométriques | Liens interrupteur/luminaire, circuits de prises, références de circuit, catégories visuelles et traits/couleurs distincts, connexions modifiables, liste des équipements par circuit, échanges persistants avec schémas et dimensionnement ; validation utilisateur obligatoire |
| 4. Vue 3D | Coordonnées du plan à réutiliser | Murs/pièces/portes/fenêtres, hauteur de murs, rotation/zoom/déplacement caméra, vues extérieure/intérieure, masquage de parois, équipements à leurs positions ; modifications 2D répercutées dans la 3D depuis la même source |
| 5. Types de projets | Habitation/Tertiaire/Industriel/Agricole/Autre, modèles de bâtiments existants | Organisation résidentielle/tertiaire et association de plusieurs plans au projet, sans renommer destructivement les anciens domaines |
| 6. Agenda | Compte et projet existants, composants date disponibles | Créer événements/interventions, date/heure/description, associer un rendez-vous à un projet, vues jour/semaine/mois, modifier/supprimer, échéances importantes ; sauvegarde personnelle Cloud, gratuit avec compte |
| 7. Intégration | Calculs, schémas, coffrets, générateur, avancement, devis et Report/PDF | Contrat de partage des circuits, liens vers les documents, transferts confirmés et invalidation des documents concernés |
| 8. Sauvegardes | Propriétaire, projet, dates, RLS, JSON des documents | Modèle versionné des plans, paramètres 3D, concurrence de sauvegarde, validations serveur et migrations additives |
| 9. Interface | Navigation marine/cyan, boutons et formulaires, mobile | Grande surface de travail, outils, symboles, propriétés, 2D/3D ; accès regroupés sans surcharger l’accueil |
| 10. Qualité | 393 tests et parcours actuels | Tests géométriques, gestes, annuler/rétablir, 2D/3D, Cloud, isolation de deux utilisateurs, échanges et PDF |

## 5. Points techniques à traiter avant les lots concernés

1. La liste des projets et le détail chargé avec tous les documents n’ont pas de pagination (src/lib/projects.ts). La croissance des plans/documents rend nécessaire une lecture bornée, sans masquer silencieusement des projets au plafond du service. Le jeu actuel n’atteint pas ce plafond.
2. Les données JSON des anciens documents sont souvent converties par assertion de type, notamment dans le détail de projet et la réouverture. Ajouter une validation versionnée aux nouvelles données ; préserver les anciens formats et ne pas réinterpréter un ancien rapport.
3. CalcPage.updateSaved ne demande pas le retour d’une ligne modifiée ; un résultat sans erreur ne prouve pas qu’une ligne a changé. Le nouveau service de sauvegarde doit confirmer identifiant/version et refuser un conflit. Ne pas annoncer cette anomalie comme une perte observée : elle est issue de la lecture du code.
4. SaveDialog crée éventuellement le projet puis le document par deux écritures : un échec de la seconde peut laisser un projet vide. La future sauvegarde multi-objet doit être atomique ou gérer explicitement cette situation.
5. Les brouillons pending-calc sont consommés une fois en mémoire. Un rechargement efface les modifications non sauvegardées ; prévoir une alerte de sortie et un retour explicite aux plans enregistrés, sans prétendre que cette mémoire est une sauvegarde.
6. Les chemins actuels sont horizontaux ; leur longueur n’inclut ni hauteur, descentes, réserve ni quantité d’achat. La 3D ne doit pas transformer ces longueurs en métrés réels automatiquement.
7. Aucun symbole constructeur ni dimension normative ne doit être inventé ; référentiel choisi NF C 15-100 révisée 2024, sans certifier les tables historiques pour cette édition.
8. Les fichiers de contenus de référence sont conservés, mais l’examinateur indépendant note qu’une base neuve ne recevrait pas automatiquement ces contenus par le seul code. Ce point concerne une recréation éventuelle, pas la base existante ; la deuxième évolution ne doit pas recréer cette base.

## 6. Stratégie de réalisation progressive

Aucun remplacement des outils existants n’est justifié par les preuves actuelles. Cette proposition n’autorise ni une réécriture, ni une nouvelle base indépendante, ni un remplacement sans validation.

1. Valider le bilan ; appliquer les accès choisis des nouveaux outils. Définir un modèle de plan versionné lié au projet existant et des références de circuit stables. Préparer des migrations additives et les tests de compatibilité avant les écritures.
2. Livrer l’éditeur 2D avec géométrie en unités réelles, murs/pièces/ouvertures, sélection, grille, cotations, annuler/rétablir et sauvegarde/reprise ; réutiliser le zoom/pan en adaptant les gestes tactiles.
3. Ajouter équipements et liaisons validées, orientation/propriétés/pièce/circuit et cheminements ; ne créer aucune connexion par proximité.
4. Ajouter une 3D dérivée du même plan, chargée à la demande, avec ouvertures/hauteurs, équipements et caméra. Ne pas conserver une deuxième copie indépendante de la géométrie.
5. Relier plans, circuits et documents existants : réutiliser les calculs, signaler les résultats à revoir et demander confirmation avant tout transfert qui change un schéma. Un ancien rapport reste historique.
6. Ajouter l’agenda personnel Cloud et ses vues, puis l’intégration au projet et aux échéances.
7. Finaliser PDF, parcours mobiles, tests avec compte PRO autorisé et second utilisateur, contrôle de non-régression et rapport de livraison.

### Direction de données proposée, non migrée

Option technique à valider, pas schéma final : une table de plans liée à projects, contenant une version de format, les données architecturales/équipements/liaisons et paramètres de vue, avec contrôle de version de sauvegarde. Une table d’événements personnels avec lien facultatif au projet. Les références de circuits doivent pointer vers le document de schéma existant quand il est choisi, plutôt que recopier ses paramètres sans suivi. Définir les validations et limites de taille avant le choix final des colonnes ; pas de table par représentation 2D/3D.

## 7. Vérifications effectuées

- Compilation disponible au démarrage : build OK ; aucune modification du code applicatif pendant cet audit.
- Suite du projet exécutée lors du premier bilan à 04:29:46 UTC : 25 fichiers, 393 tests réussis, y compris tests Cloud. Ce résultat historique a été relu dans le journal, pas réexécuté pendant la correction documentaire. Plusieurs tests Cloud sont conditionnels aux variables de connexion : une autre exécution pourrait les ignorer. Les tests du tirage peuvent appeler des fonctions par requête POST sans écrire de résultat métier.
- Navigateur ordinateur 1280 × 1800 : calcul câble modifiable et courant nul refusé ; ajout d’un départ, représentation multifilaire, création d’une implantation et ajout de zone/mur.
- Ouverture des coffrets, schémas libres et quatre schémas industriels, calculatrices, sept dimensionnements, bibliothèques, normes, aide et quiz. Ouverture ne signifie pas test exhaustif de chaque commande.
- Catalogue : 93 cours et passage à la page suivante. Téléphone 390 × 844 : cours visibles et menu disponible ; contrôle visuel effectué. Les liens de formation sont dans une barre horizontale défilante existante.
- Le générateur affiche son verrouillage PRO avec le compte expiré ; aucun droit fictif accordé.
- Sans connexion, /projets renvoie à la connexion. Avec la session propriétaire, compte et historique accessibles ; création de projet verrouillée sans PRO.
- Pendant l’audit initial, aucun test d’écriture ou de suppression dans les données métier. Un projet conservé, empreinte identique avant/après : 751878273cefe007b988600c80f88519. Aucun calcul ni résultat de quiz ajouté.
- Catalogues de référence au premier relevé (pas recomptés pendant la correction) : 93 cours, 67 matériels, 19 normes, 172 questions. Empreintes initiales : cours 8905a0325366dd2dfc3fdbd82edf604f ; matériels f5ec952ecffe9da3e33f8316bf638023 ; normes 472326801fb3b75c8c939310e4a1f54e ; quiz 0f0f48e70ab3bbf14b480c50cb1844e8.
- Les scans disponibles ne montrent aucun signalement, mais les scans de dépendances/base ne sont pas à jour et aucun résultat de scan profond n’est disponible. Cela ne permet pas de déclarer l’application sécurisée ; lancer un scan depuis l’onglet Sécurité pour compléter ce point.
- L’examinateur indépendant n’a étudié que le dernier diff et ses dépendances, pas tous les modules inchangés ; ses zéro défaut critique/élevé ne sont pas une certification de cet audit complet.

## 8. Changements de cette étape et limites

Version 2 : correction du rapport, annotation de l’état de référence JSON et mise à jour de roadmap.md. Un nouveau fichier téléchargeable versionné conserve la première livraison. Aucun fichier applicatif modifié ; aucune migration ni fonctionnalité nouvelle. Les fonctions manquantes des dix modules restent à développer progressivement, en réutilisant les briques identifiées. La demande de correction ne vaut pas approbation du développement.

Restent non vérifiés : inscription/Google/emails, tous les gestes de tous les anciens éditeurs, écritures et exports réels PRO, isolation pratique avec deux utilisateurs, performance sur grands projets, tous les réglages d’authentification et audit de sécurité approfondi. Les preuves disponibles ne permettent pas d’en annoncer le fonctionnement complet.


## 9. Défauts observés dans le code — distincts des erreurs du bilan

Ces défauts ne sont pas corrigés dans l’application. Aucun niveau de sécurité n’est inventé. Leur impact est issu de la lecture du code, sauf preuve utilisateur explicitement mentionnée.

| Priorité | Constat confirmé | Effet possible | Vérification nécessaire avant correction applicative |
| --- | --- | --- | --- |
| Haute — fiabilité | src/components/calc/calc-page.tsx:81–92 — CalcPage.updateSaved retourne normalement si editing/report absent et ne confirme pas de ligne modifiée ; onSuccess affiche néanmoins « Calcul mis à jour ». | Faux succès pour une opération sans mise à jour ; pas une perte de données observée. | Cas sans rapport, identifiant absent, droit expiré, ligne modifiée et retour confirmé. Les sauvegardes schéma/coffret/générateur/devis demandent déjà select(id).single() : ne pas généraliser à tous les modules. |
| Haute — cohérence | src/components/calc/calc-page.tsx:204–220 — SaveDialog écrit d’abord le nouveau projet, puis le document sans transaction commune. | Projet vide après échec de la deuxième écriture, ou nouvelle tentative créant un deuxième projet. | Échec injecté sur la seconde écriture, reprise contrôlée et absence de doublon ; ne supprimer aucun projet réel pour tester. |
| Haute avant croissance | src/lib/projects.ts:41–65 — projectsQuery et projectQuery chargent leurs listes sans pagination ; tri sans identifiant de départage. | Liste de projets/documents tronquée au plafond du service ; export global possiblement incomplet. | Dataset isolé au-delà du plafond, pagination stable, compte exact et export exhaustif. Aucun dépassement constaté dans le petit jeu actuel. |
| Moyenne — compatibilité | src/routes/_authenticated/projets.$id.tsx:95–96,163,174 — les JSON de documents sont convertis en types sans validation complète à certaines consultations/réouvertures. | Un document ancien ou malformé peut casser la consultation/édition. | Échantillons anciens valides, champs facultatifs absents, document invalide et message lisible ; ne modifier aucun ancien rapport pour le normaliser. |
| Moyenne — pertes de brouillon | src/lib/pending-calc.ts:14–24,28–49 — pending-calc transmet en mémoire et efface le brouillon à consommation ; les éditeurs gardent leur état local. | Rechargement ou sortie perdant le travail non sauvegardé. | Sortie/retour, annulation, rechargement, avertissement et distinction entre brouillon et enregistrement Cloud. |

## 10. Points manquants dans l’audit et le cadrage — à compléter

### 10.1 Modèle architectural et précision

- Définir unité interne, origine, axes, arrondi d’affichage et tolérance de mesure ; la grille n’est pas une preuve de précision. Tester mètres/centimètres et plan non rectangulaire.
- Définir jonctions des murs, épaisseur, longueur utile, limites des pièces, ouvertures rattachées aux murs, recouvrements interdits et comportement lors d’un déplacement/suppression. Une zone rectangulaire existante n’est pas automatiquement une pièce fermée.
- Fixer les limites de taille et d’historique annuler/rétablir ; une action de glissement ne doit pas remplir l’historique à chaque pixel.
- Ne pas importer automatiquement les anciennes implantations : prévoir une conversion explicite, testée, conservant l’original.

### 10.2 Circuits partagés et intégration de tous les outils

- Choisir un propriétaire de référence pour chaque circuit, avec identifiants stables : un document de schéma existant quand sélectionné, ou un circuit de travail non encore rattaché. Ne pas exiger un projet PRO pour dessiner gratuitement.
- Définir le traitement d’un circuit supprimé, renommé ou modifié, d’un équipement supprimé et des liens orphelins. Afficher ce qui devient à revoir sans fabriquer une connexion.
- Spécifier les échanges avec chacun des neuf outils cités : calculs, câbles, protections, unifilaire, multifilaire, coffrets, générateur, historique, PDF. Les liens de navigation actuels ne suffisent pas à prouver une synchronisation.
- Conserver les rapports historiques ; aucune propagation silencieuse ne remplace un résultat ou devis sauvegardé. Les transferts qui modifient un document demandent confirmation.

### 10.3 Sauvegardes, sécurité des accès et compatibilité

- Vérifier l’historique des migrations Cloud, contraintes, valeurs par défaut, politiques et privilèges pour les futurs objets ; la copie de code seule ne documente pas la reproductibilité.
- Définir création/lecture/modification/suppression de plans et événements, droits après expiration PRO et propriété des références de projet/document/circuit. La lecture RLS seule ne prouve pas l’isolation pratique de deux comptes.
- Tester un événement gratuit lié à un projet possédé sans rendre l’agenda PRO ; refuser un projet d’un autre utilisateur.
- Prévoir conflit de version entre deux onglets, échec réseau, reprise, validation des données et confirmation de sauvegarde ; ne pas annoncer une sauvegarde automatique sans la mettre en œuvre et la tester.
- Vérifier la politique d’effacement : suppression volontaire du projet, plan, circuit ou événement ; ne pas recopier la cascade actuelle des calculs sans décision adaptée aux nouveaux objets.

### 10.4 Agenda et visualisation 3D

- Date/heure : définir fuseau d’affichage et de stockage, durée ou heure de fin si nécessaire, événements chevauchants et passage jour/semaine/mois ; ces paramètres ne sont pas encore arrêtés. Aucun rappel email ni notification n’est demandé par le document.
- 3D : spécifier hauteur et altitude des éléments, lien exact aux ouvertures 2D, masquage sans suppression et cohérence après annuler/rétablir. La caméra ne doit pas modifier la géométrie.
- Prévoir chargement à la demande, absence de WebGL ou de contexte graphique, retour 2D sans perte et test sur téléphone réel. Aucune performance 3D n’a été mesurée puisqu’il n’existe pas de vue 3D repérée.

### 10.5 Interface, PDF et tests d’acceptation

- L’espace actuel est limité par AppShell (largeur max et menu) ; une surface de travail adaptée doit être étudiée sans modifier les anciennes pages. Tester sélection, clavier, tactile et concurrence zoom/dessin/déplacement ; aucun audit d’accessibilité complet n’a été fait.
- PDF actuel : instantanés SVG, dimensions bornées, jusqu’à 80 planches par dessin, validation autonome. La vue 3D ne sera pas exportable par la seule capture SVG ; définir son image et sa place dans le rapport. Tester cotations, légende, échelle indiquée ou absence d’échelle, lisibilité et téléchargement sans déclarer le PDF métriquement à l’échelle par défaut.
- Tests existants non suffisants : generator-access vérifie une fonction pure avec un booléen fourni, pas toute la chaîne d’authentification ; app-routing ne teste que la correspondance de la page d’accueil, pas toutes les pages.
- Préparer la matrice d’acceptation de chaque nouvelle commande : géométrie précise, annuler/rétablir, équipement/circuit, connexion invalidée, sauvegarde/reprise autorisée/refusée, isolation entre deux comptes, conflit de sauvegarde, 2D/3D et agenda. Ne pas ajouter maintenant des tests vides pour des fonctions non développées.
- Distinguer code présent, contrôle unitaire, réponse isolée et parcours Cloud réel. Un accès PRO expiré limite les tests positifs PRO ; il n’empêche pas l’analyse, le dessin gratuit ou les tests négatifs.

## 11. État corrigé avant toute modification applicative

| Élément | État actuel du bilan |
| --- | --- |
| Erreurs et omissions du premier rapport | Corrigées et explicitées dans cette version |
| Code, données métier, droits et migrations | Inchangés dans cette correction |
| 393 tests et parcours navigateur | Preuves de l’audit initial, pas nouveaux tests exécutés pour cette révision |
| Audit complet de sécurité, authentification hébergée, écritures PRO et deux utilisateurs | Non achevé / non vérifié |
| Nouvelles fonctions architecturales, électriques, 3D et agenda | Non livrées ; exigences et briques réutilisables identifiées |
| Début du développement | Suspendu jusqu’à votre validation du bilan corrigé |
