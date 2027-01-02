# XYNERGIX CI — Audit préalable à la deuxième évolution

Date : 2 janvier 2027. Document directeur : XYNERGIX_CI_2em_EVOLUTION.docx, neuf pages lues intégralement.

## 1. Conclusion

L’application doit être étendue, pas reconstruite. Son architecture de calculs purs, rapports communs, éditeurs de schémas, projets Cloud et exports PDF constitue une base réutilisable. L’implantation actuelle ne constitue pas encore l’éditeur architectural demandé : elle décrit un rectangle, des zones rectangulaires, des murs sans épaisseur/ouvertures et des points rattachés à des départs.

Aucune fonctionnalité applicative, aucun abonnement et aucune donnée métier n’ont été modifiés pendant cet audit. Aucune migration réalisée. Les nouveaux outils ne sont pas annoncés livrés.

## 2. Architecture et inventaire

- React 19, TypeScript strict, TanStack Start et Router, React Query, Tailwind 4 ; 217 fichiers sous src au moment de l’inventaire.
- Routes publiques : accueil, sept dimensionnements, calculatrices, schémas de distribution, schéma libre, démarrage direct, inversion, étoile-triangle, variateur, coffrets, générateur, bibliothèques, normes, aide et formation.
- Routes privées : compte, projets/historique, détail de projet, devis de projet et devis issu du générateur. Le parent privé vérifie la session, sans modifier le caractère public des calculs.
- Calculs dans src/lib/calc ; chaque CalcDef produit un Report avec résultats, contrôles, étapes, hypothèses, limites et références. CalcPage et ReportView sont réutilisables.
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

La session du propriétaire a été restaurée pour vérifier le compte et l’historique. La base contient un compte/profil, un abonnement expiré, un projet et aucun calcul ni résultat de quiz enregistré. Aucun accès PRO actif disponible : sauvegarde/mise à jour PRO réelle, export PRO et lecture intégrale PRO ne sont pas validés par cet audit. Les réglages hébergés des fournisseurs de connexion, le parcours Google, l’inscription et les emails ne sont pas vérifiés ; le code montre les contrôles de connexion email et Google existants.

Règles commerciales conservées : tous les calculs et quiz gratuits ; quiz illimités. Projets/sauvegarde/PDF/générateur et contenus approfondis PRO. 1 000 FCFA/mois, essai sept jours, aucun paiement simulé. Accès choisis par le propriétaire : dessin 2D et visualisation 3D gratuits ; sauvegarde et reprise des plans en PRO ; agenda gratuit avec compte connecté. Aucun droit existant n’est modifié.

## 4. Écart par module du document

| Module demandé | Réutilisable | À développer / vérifier |
| --- | --- | --- |
| 1. Plan architectural 2D | Coordonnées en mètres, rectangle, zones, murs déclarés, zoom/pan, SVG | Murs avec épaisseur, géométrie de pièces, ouvertures, dessin/sélection/glisser, grille/alignement, cotations, annuler/rétablir, vraie sauvegarde/reprise |
| 2. Implantation électrique | Points liés à un départ/zone, libellés | Types de symboles documentés, propriétés, orientation, hauteur et pièce ; bibliothèque extensible sans normalisation non démontrée |
| 3. Circuits et liaisons | Départs stables, connexions explicites, phases/N/PE, cheminements géométriques | Liens interrupteur/luminaire et prises, catégories de tracés, modifications de connexion, équipements par circuit, échanges persistants avec les autres modules |
| 4. Vue 3D | Coordonnées du plan à réutiliser | Murs/pièces/ouvertures, hauteur, caméra, intérieur/extérieur, masquage, équipements positionnés et synchronisation avec la même source 2D |
| 5. Types de projets | Habitation/Tertiaire/Industriel/Agricole/Autre, modèles de bâtiments existants | Organisation résidentielle/tertiaire et association de plusieurs plans au projet, sans renommer destructivement les anciens domaines |
| 6. Agenda | Compte et projet existants, composants date disponibles | Événements personnels Cloud, interventions, association projet, vues jour/semaine/mois, modifications/suppression, échéances |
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

Aucun remplacement des outils existants n’est requis par cet audit.

1. Valider le bilan ; appliquer les accès choisis des nouveaux outils. Définir un modèle de plan versionné lié au projet existant et des références de circuit stables. Préparer des migrations additives et les tests de compatibilité avant les écritures.
2. Livrer l’éditeur 2D avec géométrie en unités réelles, murs/pièces/ouvertures, sélection, grille, cotations, annuler/rétablir et sauvegarde/reprise ; réutiliser le zoom/pan en adaptant les gestes tactiles.
3. Ajouter équipements et liaisons validées, orientation/propriétés/pièce/circuit et cheminements ; ne créer aucune connexion par proximité.
4. Ajouter une 3D dérivée du même plan, chargée à la demande, avec ouvertures/hauteurs, équipements et caméra. Ne pas conserver une deuxième copie indépendante de la géométrie.
5. Relier plans, circuits et documents existants : réutiliser les calculs, signaler les résultats à revoir et demander confirmation avant tout transfert qui change un schéma. Un ancien rapport reste historique.
6. Ajouter l’agenda personnel Cloud et ses vues, puis l’intégration au projet et aux échéances.
7. Finaliser PDF, parcours mobiles, tests avec compte PRO autorisé et second utilisateur, contrôle de non-régression et rapport de livraison.

### Direction de données proposée, non migrée

Une table de plans liée à projects, contenant une version de format, les données architecturales/équipements/liaisons et paramètres de vue, avec contrôle de version de sauvegarde. Une table d’événements personnels avec lien facultatif au projet. Les références de circuits doivent pointer vers le document de schéma existant quand il est choisi, plutôt que recopier ses paramètres sans suivi. Définir les validations et limites de taille avant le choix final des colonnes ; pas de table par représentation 2D/3D.

## 7. Vérifications effectuées

- Compilation disponible au démarrage : build OK ; aucune modification du code applicatif pendant cet audit.
- Suite du projet : 25 fichiers de test, 393 tests réussis, y compris tests Cloud en lecture.
- Navigateur ordinateur 1280 × 1800 : calcul câble modifiable et courant nul refusé ; ajout d’un départ, représentation multifilaire, création d’une implantation et ajout de zone/mur.
- Ouverture des coffrets, schémas libres et quatre schémas industriels, calculatrices, sept dimensionnements, bibliothèques, normes, aide et quiz. Ouverture ne signifie pas test exhaustif de chaque commande.
- Catalogue : 93 cours et passage à la page suivante. Téléphone 390 × 844 : cours visibles et menu disponible ; contrôle visuel effectué. Les liens de formation sont dans une barre horizontale défilante existante.
- Le générateur affiche son verrouillage PRO avec le compte expiré ; aucun droit fictif accordé.
- Sans connexion, /projets renvoie à la connexion. Avec la session propriétaire, compte et historique accessibles ; création de projet verrouillée sans PRO.
- Aucun test d’écriture ou de suppression dans les données métier. Un projet conservé, empreinte identique avant/après : 751878273cefe007b988600c80f88519. Aucun calcul ni résultat de quiz ajouté.
- Catalogues de référence : 93 cours, 67 matériels, 19 normes, 172 questions. Empreintes initiales : cours 8905a0325366dd2dfc3fdbd82edf604f ; matériels f5ec952ecffe9da3e33f8316bf638023 ; normes 472326801fb3b75c8c939310e4a1f54e ; quiz 0f0f48e70ab3bbf14b480c50cb1844e8.
- Les scans disponibles ne montrent aucune finding, mais les scans de dépendances/base ne sont pas à jour et aucun résultat de scan profond n’est disponible. Cela ne permet pas de déclarer l’application sécurisée ; lancer un scan depuis l’onglet Sécurité pour compléter ce point.
- L’examinateur indépendant n’a étudié que le dernier diff et ses dépendances, pas tous les modules inchangés ; ses zéro défaut critique/élevé ne sont pas une certification de cet audit complet.

## 8. Changements de cette étape et limites

Ajout du présent rapport et de l’état de référence JSON ; mise à jour de roadmap.md et mémorisation des consignes durables. Aucun fichier applicatif modifié ; aucune migration ni fonctionnalité nouvelle. Les dix modules de la deuxième évolution restent à réaliser progressivement après ce préalable.

Restent non vérifiés : inscription/Google/emails, tous les gestes de tous les anciens éditeurs, écritures et exports réels PRO, isolation pratique avec deux utilisateurs, performance sur grands projets, tous les réglages d’authentification et audit de sécurité approfondi. Les preuves disponibles ne permettent pas d’en annoncer le fonctionnement complet.
