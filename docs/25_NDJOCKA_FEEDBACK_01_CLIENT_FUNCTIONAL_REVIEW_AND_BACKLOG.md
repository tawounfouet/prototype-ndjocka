# 25 - NDJOCKA | Retour fonctionnel du commanditaire et backlog V0.1

> **Statut :** DRAFT - à soumettre au commanditaire pour validation.  
> **Version du document :** 0.1 - 2026-12-01.  
> **Produit :** Les Amis du NDJOCKA.  
> **Périmètre :** prototype React/Vite `tawounfouet/prototype-ndjocka`, branche `main`.  
> **Référence technique analysée :** V0.1, commit `3d22a805fc054c010cf495a60a97208ade486fc0`.  
> **Démonstration :** <https://prototype-ndjocka.vercel.app>.  
> **Source primaire :** `Etude fonctionnelle du site les amis du NDJOCKA.docx`, 4 pages, transmis le 2026-12-01.  
> **Portée du présent livrable :** analyse, traçabilité, priorisation proposée, questions et critères de recette. **Aucune modification fonctionnelle ni décision métier n'est réputée approuvée par la création de ce document.**

## 0. Objet, méthode et règles de lecture

Ce document traduit les premiers retours du commanditaire sur la maquette de gestion de la tontine en un backlog vérifiable, en distinguant strictement :

- **EXPRIMÉ** : demande ou appréciation explicite du document source ;
- **CONSTAT V0.1** : écart observé dans le code ou le fonctionnement actuel du prototype ;
- **PROPOSÉ** : option de réalisation, priorité ou critère de recette suggéré par l'équipe de conception ;
- **PENDING** : question sans réponse validée, qui ne doit pas devenir une règle financière ou une obligation dans le code ;
- **VALIDÉ** : à utiliser uniquement après arbitrage enregistré avec date et responsable.

La priorité **P0 / P1 / P2** est une proposition de séquencement technique et produit, **pas** une priorité officiellement attribuée par le commanditaire. « FY25 à FY35 », « Périodique (MTD) », « Cumulée (YTD) », « épargne », « repas », « réunion », « bénéficiaire » et « durée de projection » sont conservés dans le vocabulaire du document source.

**Important :** le prototype actuel utilise des données fictives en mémoire, sans backend, authentification, stockage persistant ni autorisations. Une interaction de démonstration ne vaut pas exécution ou enregistrement d'une opération financière réelle. Voir `README.md` et `docs/MIGRATION.md`.

## 1. Lecture source page par page

| Source | Exigences ou constats exprimés | Interprétation et prudence |
| --- | --- | --- |
| Page 1 | Supprimer le bandeau supérieur « Espace Administration / Espace Membre / Duo » ; plein écran ; menu de profil avec profil utilisateur, règlement intérieur, messagerie et notifications destinées à tous ou à un membre ; insérer trois « prompts » avant les KPI. | Le terme « prompts » est repris tel quel ; il semble désigner des filtres d'affichage, **à confirmer**. Les droits d'accès et l'identité de l'utilisateur connecté ne sont pas définis. |
| Page 2 | FY25 à FY35, MTD/YTD, mois ; huit KPI liés aux sélections ; répartition des fonds à gauche ; remplacer l'évolution de la caisse par les bénéficiaires mensuels et ajouter un cadre des hôtes des réunions ; appréciation positive des dernières opérations. | Les définitions de « à date », de l'exercice FY, des stocks vs flux et des intérêts de décembre restent ouvertes. Préserver les « Dernières opérations ». |
| Page 3 | Cotisation avec membre/mois/montant/repas ; épargne avec membre/montant ; raccourcis vers « Nouveau prêt » et « Enregistrer un remboursement » ; présence parmi « Présent / Absent / Retard » ; page 1 du prêt appréciée, sauf supposition sur deux blocs inférieurs. | Une seule option de présence doit être choisie. La disparition des deux blocs est une **supposition**, non une exigence ferme. |
| Page 4 | Corriger la colorimétrie des valeurs du taux et de la durée ; proposer les mois de projection de 1 à 12 ; capture de l'étape 3 sans demande textuelle nouvelle. | Ne pas déduire une nouvelle règle de calcul ou une durée maximale légale / métier du prêt à partir de la seule demande de projection. |

## 2. Bilan de l'existant V0.1 (« AS-IS »)

| Zone | État technique constaté | Écart avec la cible |
| --- | --- | --- |
| Composition et navigation | `src/App.jsx` affiche un bandeau de démonstration permettant de basculer entre administration, membre et « duo ». | Bandeau à retirer de l'expérience métier. Définir autrement l'accès aux espaces. |
| Dashboard | `src/features/dashboard/AdminDashboardView.jsx` présente cinq cartes KPI, une évolution de caisse, une répartition des fonds, les dernières opérations et les actions rapides. | Trois filtres, huit KPI et deux calendriers absents. Certains chiffres sont codés en dur. |
| Profil | Dans `AdminDashboardView.jsx`, la zone « Administrateur / Superviseur » avec chevron est visuelle, sans menu de profil complet. | Profil, règlement intérieur et messagerie non opérationnels. |
| Notifications | Popover avec deux événements de démonstration prédéfinis. | Pas de ciblage par membre ni d'envoi réel ; pas de backend. |
| Opérations rapides | `src/features/operations/QuickActionModal.jsx` propose un formulaire générique membre/montant pour certaines opérations. | Mois, repas, épargne et présence non modélisés dans ce formulaire. |
| Prêt | `src/features/loans/LoansModule.jsx` contient détail et assistant de création en 3 étapes ; l'action « Nouveau prêt » du dashboard ouvre actuellement l'onglet « Prêts », pas directement l'étape 1 de création. | Navigation à rendre explicite, contraste à corriger, durée de projection à ajuster. |
| Projection | La sélection de durée de l'étape 2 présente 3, 6, 12, 18 et 24 mois ; les données et le modèle d'intérêts sont ceux d'une démo. | Besoin exprimé d'un choix de 1 à 12 mois ; lien entre durée du prêt et horizon de projection à arbitrer. |
| Persistence et sécurité | État React en mémoire, sans identités ni enregistrement durable. | Pas de mise en service réelle des flux financiers, sanctions ou communications. |

Les constats ci-dessus se rapportent à l'état du dépôt au commit indiqué dans l'en-tête. Les évolutions ultérieures nécessitent une nouvelle vérification.

## 3. Backlog fonctionnel traçable

### 3.1 Interface, navigation et profil

| ID | Source | Demande exprimée | Priorité proposée | Critère d'acceptation (PROPOSÉ) | Statut |
| --- | --- | --- | --- | --- | --- |
| FB-001 | p. 1 | Retirer le bandeau Administration / Membre / Duo. | P0 | Le bandeau de démonstration n'apparaît plus sur les écrans métier en format mobile et desktop ; l'accès à l'espace adapté au rôle est documenté. | À spécifier |
| FB-002 | p. 1 | Afficher l'interface en plein écran. | P0 | L'espace principal utilise la largeur disponible sans cadre « mode maquette » ; aucun débordement horizontal non voulu sur mobile. | À spécifier |
| FB-003 | p. 1 | Menu utilisateur > Profil et photo / informations de l'utilisateur connecté. | P1 | Le chevron ouvre un menu accessible ; « Profil » affiche les données de l'utilisateur courant ; en démonstration, l'identité fictive est annoncée. | PENDING - identité |
| FB-004 | p. 1 | Accès au règlement intérieur depuis le menu utilisateur. | P1 | Une entrée mène à un document identifiable et versionné ; aucun texte de règlement n'est inventé. | PENDING - contenu |
| FB-005 | p. 1 | Messagerie administrateur, notification générale ou ciblée par membre. | P1 | Choix du destinataire (« tous » ou un membre) et rédaction possibles en prototype ; l'envoi réel nécessite rôles, backend et validation explicite. | PENDING - rôles/canal |

### 3.2 Tableau de bord périodique et KPI

| ID | Source | Demande exprimée | Priorité proposée | Critère d'acceptation (PROPOSÉ) | Statut |
| --- | --- | --- | --- | --- | --- |
| FB-006 | p. 1-2 | Sélecteur d'année FY25 à FY35. | P0 | Le sélecteur propose exactement les onze libellés FY25...FY35 ; la relation à des dates réelles attend validation. | PENDING - exercice |
| FB-007 | p. 2 | Sélecteur de vue « Périodique (MTD) » / « Cumulée (YTD) ». | P0 | Les deux modes peuvent être sélectionnés ; leur sémantique métier est affichée et validée avant calcul définitif. | PENDING - définition |
| FB-008 | p. 2 | Sélecteur de mois. | P0 | De janvier à décembre, un mois sélectionné est visible et la période de référence peut être changée. | À spécifier |
| FB-009 | p. 2 | Huit KPI qui varient selon année, vue et mois. | P0 | Les huit indicateurs prévus en section 4 sont visibles, avec unités, période et états « données manquantes » ; pas de valeurs historiques inventées. | PENDING - formules |

### 3.3 Graphiques, calendriers et opérations récentes

| ID | Source | Demande exprimée | Priorité proposée | Critère d'acceptation (PROPOSÉ) | Statut |
| --- | --- | --- | --- | --- | --- |
| FB-010 | p. 2 | Placer « Répartition des fonds » à gauche. | P1 | Le bloc est affiché avant les calendriers, et reste lisible sur petits écrans. | À spécifier |
| FB-011 | p. 2 | Remplacer « Évolution de la caisse » par les bénéficiaires pour chaque mois. | P1 | Les douze mois sont affichés, avec bénéficiaire(s) associés ou indication explicite « à renseigner ». | PENDING - attribution |
| FB-012 | p. 2 | Ajouter une liste du membre recevant la réunion, mois par mois, dans un autre cadre. | P1 | Un cadre distinct associe les douze mois à leur hôte ou à une valeur non renseignée. | PENDING - calendrier |
| FB-013 | p. 2 | Conserver « Dernières opérations », explicitement apprécié. | P0 - préservation | Le composant reste présent, avec opérations récentes et libellés compréhensibles après réorganisation du dashboard. | Exigence exprimée |

### 3.4 Actions rapides et enregistrement des événements

| ID | Source | Demande exprimée | Priorité proposée | Critère d'acceptation (PROPOSÉ) | Statut |
| --- | --- | --- | --- | --- | --- |
| FB-014 | p. 3 | Cotisation : membre, mois, montant de cotisation et montant du repas. | P0 | Les quatre champs sont disponibles ; les règles de saisie et de comptabilisation du repas sont explicites, sans imputation financière présumée. | PENDING - repas |
| FB-015 | p. 3 | Saisie d'épargne : membre et montant. | P1 | Une action « Saisir une épargne » ouvre une saisie distincte avec membre et montant ; l'articulation avec la cotisation est à valider. | PENDING - définition |
| FB-016 | p. 3 | « Nouveau prêt » doit ouvrir la page de création de prêt. | P0 | Un clic conduit directement à l'étape 1 du parcours « Nouveau prêt », et non à la liste ou au détail des prêts. | À spécifier |
| FB-017 | p. 3 | « Saisir un remboursement » doit ouvrir « Enregistrer un remboursement ». | P0 | Le raccourci mène au formulaire identifié « Enregistrer un remboursement » ; le rattachement au prêt et les règles de ventilation restent à confirmer. | PENDING - affectation |
| FB-018 | p. 3 | « Saisir un retard ou une absence » : membre et choix exclusif Présent / Absent / Retard. | P1 | Un membre est sélectionnable ; exactement un état est obligatoire pour valider ; la réunion et la sanction éventuelle sont à définir. | PENDING - réunion/sanction |

### 3.5 Parcours de prêt

| ID | Source | Demande exprimée | Priorité proposée | Critère d'acceptation (PROPOSÉ) | Statut |
| --- | --- | --- | --- | --- | --- |
| FB-019 | p. 3 | Étape 1 : préserver le parcours apprécié ; possible retrait de deux blocs inférieurs. | P1 | Étape 1 reste utilisable ; aucune suppression sans confirmation du commanditaire des deux blocs concernés. | PENDING - supposition |
| FB-020 | p. 4 | Étape 2 : améliorer le contraste des valeurs du taux et de la projection. | P0 | Valeurs sélectionnées et options sont lisibles sur fond clair, sur Safari iPhone et desktop, avec focus visible. | À spécifier |
| FB-021 | p. 4 | Étape 2 : mois de projection de 1 à 12. | P0 | Le champ offre chaque mois entier de 1 à 12 ; affichage et récapitulatif restent cohérents. La politique de durée du prêt n'est pas déduite automatiquement. | PENDING - portée |
| FB-022 | p. 4 | Étape 3 : capture sans demande de changement textuelle. | P0 - préservation | La récapitulation et la navigation arrière restent fonctionnelles après modifications de l'étape 2. | Pas de changement demandé |

## 4. Catalogue des huit KPI demandés

| Code | Libellé fidèle au besoin | Informations à afficher | Définition / calcul à confirmer |
| --- | --- | --- | --- |
| KPI-01 | Cotisations cumulées à date | Montant avec exercice, mode et mois sélectionnés. | En MTD, la notion « cumulées à date » appelle clarification ; cotisations encaissées ou exigibles ? |
| KPI-02 | Valeur totale de l'épargne à date | Montant d'épargne à la date ou sur la période. | Stock disponible, encours individuel agrégé ou sommes versées sur la période ? |
| KPI-03 | Prêts accordés + ratio non remboursé | Montant total et ratio en %. | Dénominateur du ratio, capital restant dû et inclusion éventuelle des intérêts. |
| KPI-04 | Intérêts perçus à date / intérêts prévisionnels sur décembre | Deux valeurs clairement distinctes. | Encaissement réel vs calcul théorique ; décembre de l'exercice affiché ou décembre courant ? |
| KPI-05 | Montant total des remboursements effectués à date | Montant et période affichée. | Capital seul ou capital + intérêts + éventuelles pénalités ? |
| KPI-06 | Nombre de membres actifs | Effectif selon les sélections. | Règles d'adhésion, entrée, sortie, suspension et date d'effet. |
| KPI-07 | Nombre de prêts actifs | Nombre de prêts actifs selon les sélections. | Statuts et règles de clôture / défaut / remboursement anticipé. |
| KPI-08 | Nombre total des retards | Nombre et période. | Retards de cotisation, de remboursement, de présence ou tous types ? Un événement ou un membre en retard ? |

**Principe proposé pour éviter les erreurs de lecture :** présenter clairement une **valeur de flux** (mouvements pendant la période) ou une **valeur de stock** (situation à la date de clôture de la période), selon la définition future de chaque KPI. Ne pas appliquer uniformément un simple `SUM` entre MTD et YTD aux huit indicateurs.

**Règle provisoire de démonstration :** tant que les définitions et données ne sont pas validées, afficher « donnée de démonstration » ou « donnée indisponible » ; ne pas faire passer les montants fixes actuels pour des résultats comptables calculés à partir des filtres.

## 5. Modèle métier minimal à instruire, non validé

Les concepts ci-dessous sont **PROPOSÉS pour structurer les questions**, sans présumer de règles de gestion :

| Entité candidate | Attributs / associations proposés | Décision nécessaire |
| --- | --- | --- |
| Exercice | Identifiant FY, dates de début/fin, statut | Signification exacte de FY25...FY35. |
| Période | Exercice, mois, début/fin, mode MTD/YTD | Règles de période et dates d'arrêté. |
| Membre | Identifiant, statut, dates d'effet, profil, photo éventuelle | Conditions d'activation, données personnelles et rôles. |
| Cotisation | Membre, mois, montant, montant de repas, date, statut | Nature et affectation du repas ; validation et annulation. |
| Épargne | Membre, montant, date, statut | Compte distinct ou composante des cotisations. |
| Attribution de tontine | Exercice, mois, bénéficiaire(s), version / décision | Multiplicité, ordre et modalités de réattribution. |
| Réunion | Exercice, mois, hôte, date éventuelle, statut | Unicité, changement d'hôte et gestion des dates. |
| Présence | Réunion, membre, statut exclusif, auteur, date de saisie | Retard et absence, historique et sanctions éventuelles. |
| Prêt | Membre, capital, taux, dates, durée, statut, conditions | Formule d'intérêts et workflow de validation. |
| Remboursement | Prêt, membre, montant, date, ventilation, statut | Allocation capital / intérêts et traitement des excédents. |
| Notification / message | Auteur, destinataire(s), contenu, date, statut | Canal, droits, preuve de livraison, confidentialité. |
| Règlement intérieur | Version, document approuvé, entrée en vigueur | Fourniture du texte et gestion de ses versions. |

Une implémentation persistante nécessitera une politique d'audit, d'accès, de correction et de traçabilité, particulièrement pour les montants, les sanctions et la messagerie.

## 6. Registre des décisions PENDING

| ID | Question à faire arbitrer | Impact si non tranchée | Responsable de validation | Statut |
| --- | --- | --- | --- | --- |
| DEC-001 | FY25...FY35 désigne-t-il des années civiles ou des exercices décalés ? | KPI, calendrier et filtres | Commanditaire / métier | PENDING |
| DEC-002 | MTD = mouvements du seul mois et YTD = cumul du début de FY au mois choisi ? | Agrégation temporelle | Commanditaire / métier | PENDING |
| DEC-003 | Quelle est la définition précise de chacun des huit KPI, notamment « à date » ? | Cohérence des montants / effectifs | Commanditaire / trésorerie | PENDING |
| DEC-004 | Comment calculer « montant non remboursé / montant prêté » ? | Ratio de prêts | Commanditaire / trésorerie | PENDING |
| DEC-005 | Que signifie « prévisionnels sur décembre » dans un autre exercice ou mois ? | Prévision d'intérêts | Commanditaire / trésorerie | PENDING |
| DEC-006 | Le « montant du repas » est-il collecté avec la cotisation, par qui et dans quel fonds ? | Comptabilisation et reporting | Commanditaire / trésorerie | PENDING |
| DEC-007 | L'épargne est-elle distincte de la cotisation ? | Soldes et opérations | Commanditaire / trésorerie | PENDING |
| DEC-008 | Plusieurs bénéficiaires par mois sont-ils permis ? Comment gérer les permutations ? | Calendrier bénéficiaires | Commanditaire / métier | PENDING |
| DEC-009 | Une réunion et son hôte sont-ils obligatoires chaque mois ? | Calendrier et présences | Commanditaire / métier | PENDING |
| DEC-010 | Présent / Absent / Retard : y a-t-il sanction, justificatif et date d'effet ? | Contrôles et sanctions | Commanditaire / métier | PENDING |
| DEC-011 | Le remboursement doit-il viser un prêt précis ? Quelle ventilation ? | Exactitude financière | Commanditaire / trésorerie | PENDING |
| DEC-012 | « 1 à 12 mois » limite-t-il seulement la projection ou également la durée autorisée d'un prêt ? | Formulaire et calcul | Commanditaire / métier | PENDING |
| DEC-013 | Quels sont exactement les deux blocs à retirer à l'étape 1 du prêt ? | Interface de prêt | Commanditaire | PENDING |
| DEC-014 | Quel contenu et quelle version du règlement intérieur utiliser ? | Publication documentaire | Commanditaire | PENDING |
| DEC-015 | Quels rôles (administrateur / membre / autres), profils, informations visibles et droits de diffusion ? | Authentification et messagerie | Commanditaire / responsable données | PENDING |
| DEC-016 | Après retrait du bandeau de démo, comment accède-t-on à l'espace membre ? | Navigation et expérience | Commanditaire | PENDING |
| DEC-017 | Quelle devise officielle, quelle précision monétaire et quelles règles d'arrondi ? | Tous les montants et projections | Commanditaire / trésorerie | PENDING |
| DEC-018 | Quels KPI, tableaux et opérations doivent être filtrés par la même période, et lesquels restent des vues à date ? | Compréhension du dashboard | Commanditaire / métier | PENDING |

Une décision n'est **VALIDÉE** que lorsqu'ont été consignés : une réponse, un décideur, une date, un lien vers la preuve et l'impact sur les exigences. La simple mise en œuvre d'un comportement fictif ne clôt pas une décision.

## 7. Scénarios de recette proposés

| ID | Parcours | Résultat attendu | Exigences |
| --- | --- | --- | --- |
| REC-001 | Ouvrir la production dans Safari iPhone, puis sur desktop | Application visible, sans écran blanc, sans débordement horizontal ; aucun bandeau « Duo ». | FB-001, FB-002 |
| REC-002 | Ouvrir le menu de profil au chevron | Options Profil, Règlement intérieur, Messagerie identifiables ; aucune identité réelle simulée comme authentifiée. | FB-003 à FB-005 |
| REC-003 | Parcourir FY25 à FY35 | Onze options présentes ; aucune période silencieusement mappée sur des dates non approuvées. | FB-006 |
| REC-004 | Basculer MTD/YTD et changer de mois | Les sélections apparaissent et pilotent les données compatibles, ou signalent explicitement l'absence de calcul validé. | FB-007 à FB-009 |
| REC-005 | Vérifier les huit KPI | Huit intitulés, valeurs/états, unités et périmètre temporel compréhensibles. | FB-009 |
| REC-006 | Lire fonds, bénéficiaires et hôtes | Répartition à gauche en desktop ; deux listes mensuelles distinctes ; état « à renseigner » si nécessaire. | FB-010 à FB-012 |
| REC-007 | Consulter « Dernières opérations » | Composant conservé, lisible et accessible sur mobile. | FB-013 |
| REC-008 | Enregistrer une cotisation de démo | Membre, mois, cotisation et repas saisissables ; contrôles cohérents ; aucune persistance réelle prétendue. | FB-014 |
| REC-009 | Saisir une épargne de démo | Formulaire séparé membre/montant, sans calcul de solde non validé. | FB-015 |
| REC-010 | Cliquer « Nouveau prêt » | Étape 1 de création affichée directement. | FB-016 |
| REC-011 | Cliquer « Saisir un remboursement » | Page/formulaire « Enregistrer un remboursement », sans écritures fictives présentées comme réelles. | FB-017 |
| REC-012 | Saisir une présence | Sélection d'un membre et d'une seule option Présent / Absent / Retard ; saisie invalide bloquée. | FB-018 |
| REC-013 | Étape 2 du prêt sur mobile | Valeurs du taux/durée lisibles ; chaque entier de 1 à 12 disponible ; récapitulatif mis à jour. | FB-020, FB-021 |
| REC-014 | Étapes 1 à 3 du prêt | Aller/retour et validations fonctionnent ; aucun bloc n'est supprimé avant arbitrage. | FB-019, FB-022 |
| REC-015 | Rafraîchir ou revenir sur la maquette | L'utilisateur est informé que les données de démonstration ne sont pas persistées. | Transversal, limite technique |
| REC-016 | Ouvrir messagerie / profil sans authentification réelle | Les fonctions réelles sensibles sont désactivées ou clairement présentées comme des simulations. | FB-003, FB-005, DEC-015 |

**Automatisation proposée :** tests unitaires des agrégations et de la plage de projection ; E2E Playwright sur mobile et desktop ; tests d'accessibilité des formulaires et contrastes ; vérification d'absence de messages envoyés ou d'écritures persistées en mode démonstration.

## 8. Plan de livraison proposé et dépendances

### Itération R1 - Ajustements immédiats de maquette (P0)

- FB-001 / FB-002 : retirer le switcher de démonstration et mettre l'écran au format métier, avec solution d'accès aux vues **à faire confirmer**.
- FB-016 / FB-017 : raccourcis vers les vrais points d'entrée « Nouveau prêt » et « Enregistrer un remboursement » (version prototype).
- FB-020 : revoir contraste et lisibilité des champs taux / projection.
- FB-021 : proposer 1 à 12 mois dans le sélecteur de projection, sans décider de la durée contractuelle des prêts.
- FB-013 / FB-022 : tests de non-régression des zones à préserver.

**Gate R1 :** démonstration mobile/desktop validée, sans écran blanc, navigation cohérente et aucun comportement financier présenté comme définitif.

### Itération R2 - Dashboard de l'exercice et calendriers (P0/P1)

- FB-006 à FB-009 : filtres FY, MTD/YTD et mois, huit KPI avec définition par indicateur.
- FB-010 à FB-012 : répartition des fonds et calendriers distincts bénéficiaires / réunions.
- Jeux de données de démonstration cohérents et étiquetés, ou valeurs non renseignées selon l'arbitrage.

**Gate R2 :** DEC-001 à DEC-005 et DEC-008, DEC-009, DEC-018 arbitrées pour calculer des montants métier. Tant que ce n'est pas le cas, seules des maquettes d'affichage sont acceptables.

### Itération R3 - Opérations de tontine (P0/P1)

- FB-014, FB-015, FB-018 : formulaires métier distincts ; liaison membre/mois/réunion/prêt selon l'opération.
- Définir les contrôles d'intégrité et les statuts avant persistance.

**Gate R3 :** DEC-006, DEC-007, DEC-010, DEC-011 et DEC-017 validées avant tout calcul financier exploitable.

### Itération R4 - Identité, contenu et communication (P1)

- FB-003 à FB-005 : profil utilisateur, règlement intérieur versionné, messagerie et notifications.
- Ne pas activer de messagerie réelle ou de profil nominatif connecté sans authentification, autorisation et protection des données.

**Gate R4 :** DEC-014 à DEC-016 validées ; revue sécurité et confidentialité réalisée.

## 9. Matrice exigence -> preuve -> contrôle -> décision -> prochaine action

| Exigences | Preuve attendue | Contrôle | Décision | Prochaine action |
| --- | --- | --- | --- | --- |
| FB-001, FB-002 | Captures mobile/desktop | Recette visuelle sans bandeau | PROPOSÉ | Maquetter l'interface plein écran et faire valider l'accès aux espaces. |
| FB-003 à FB-005 | Prototype menu + matrice des rôles | Navigation, droits et absence d'envoi réel | PENDING | Obtenir règlement, rôles, destinataires et politique d'authentification. |
| FB-006 à FB-009 | Dataset de référence + définition des huit KPI | Comparer MTD/YTD/mois et valeurs attendues | PENDING | Organiser atelier KPI et formaliser les formules. |
| FB-010 à FB-012 | Planning des douze mois | Vérifier bénéficiaires / hôtes séparés et cas vides | PENDING | Obtenir un exemple de planning validé. |
| FB-013 | Capture et test de non-régression | Dernières opérations visibles | EXPRIMÉ | Conserver durant la refonte du dashboard. |
| FB-014, FB-015 | Maquettes des deux formulaires | Champs, contraintes, validation métier | PENDING | Clarifier repas et épargne. |
| FB-016, FB-017 | Tests navigation de raccourcis | Bonne page ouverte depuis dashboard | PROPOSÉ | Corriger les points d'entrée. |
| FB-018 | Test choix exclusif | Un seul statut de présence possible | PENDING | Clarifier rattachement à la réunion et sanction. |
| FB-019 à FB-022 | Parcours prêt en 3 étapes + captures | Contrastes, 1..12, récapitulatif | MIXTE | Corriger visuel et plages ; confirmer les blocs à supprimer. |

## 10. Risques, garde-fous et Go / No-Go

| Risque | Gravité | Garde-fou |
| --- | --- | --- |
| KPI calculés sur des règles non arrêtées | Élevée | Bloquer le calcul métier ou afficher explicitement « données de démonstration ». |
| Confusion cotisation / repas / épargne | Élevée | Modèle et affectations distincts, validés avant écriture persistante. |
| Interprétation « projection 1..12 » comme durée autorisée du prêt | Élevée | Ne modifier aucune règle contractuelle sans DEC-012. |
| Notifications prétendument envoyées sans backend | Élevée | Mode prototype non expéditeur, aucun contact réel. |
| Incohérence de période entre stocks et flux | Élevée | Règle de période spécifique par KPI. |
| Régression Safari mobile et écran blanc | Moyenne à élevée | E2E démarrage, navigation et capture mobile sur déploiement. |
| Suppression non demandée d'éléments appréciés | Moyenne | Préserver « Dernières opérations » et étape 3 ; exiger arbitrage pour les deux blocs. |

**Go pour une nouvelle itération de maquette :** oui, dans le périmètre des corrections UX explicites, des formulaires factices et d'un affichage marqué « démonstration ».

**No-Go pour une utilisation financière réelle :** absence de règles approuvées, données durables, authentification, droits, journal d'audit et vérifications de calcul. La mise en ligne Vercel d'une maquette ne constitue pas une homologation métier.

## 11. Historique des validations et des versions

| Date | Version | Événement / décision | Preuve | Statut |
| --- | --- | --- | --- | --- |
| 2026-12-01 | 0.1 | Formalisation du premier document de retours du commanditaire en backlog, scénarios de recette et décisions ouvertes. | `Etude fonctionnelle du site les amis du NDJOCKA.docx`, p. 1-4 | Rédigé, non validé |

Les futurs arbitrages doivent être ajoutés ici avec date, acteur, décision et lien vers la preuve. Ne pas écraser l'historique des décisions `PENDING`.

## 12. Prochaines actions recommandées

1. Faire relire et valider ce registre par le commanditaire ; confirmer en particulier DEC-001 à DEC-005 et DEC-012.
2. Transformer les lignes FB-001 à FB-022 en tickets de développement **après** validation des périmètres et dépendances, en conservant les identifiants de traçabilité.
3. Commencer R1 sur une branche dédiée, avec PR, CI verte et vérification Safari mobile avant fusion dans `main`.
4. Ne pas remplacer les chiffres fictifs par de prétendus calculs historiques avant l'obtention d'un référentiel de données et de formules approuvés.
5. Relier chaque ticket à son exigence FB, sa décision DEC éventuelle et son scénario de recette REC ; ajouter les captures de validation.

---

**Références :**

- Source contractuelle de travail : `Etude fonctionnelle du site les amis du NDJOCKA.docx` (4 pages, huit images et remarques textuelles) ; ce document n'est pas reproduit intégralement dans le dépôt.
- Dépôt prototype : <https://github.com/tawounfouet/prototype-ndjocka>.
- Historique technique : [`MIGRATION.md`](MIGRATION.md).
- Ce backlog ne modifie ni les données financières réelles, ni les comptes, ni les messages ni les autorisations.