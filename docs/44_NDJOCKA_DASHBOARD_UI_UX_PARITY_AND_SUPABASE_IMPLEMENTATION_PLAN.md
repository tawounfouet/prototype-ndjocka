# 44 - NDJOCKA | Plan d'implémentation - Parité UI/UX du dashboard historique et données Excel Supabase

**Projet :** Les Amis du NDJOCKA  
**Date :** 2026-12-05  
**Type :** Spécification d'implémentation P0 / P1, plan de refactorisation et critères de recette  
**Statut :** READY FOR IMPLEMENTATION - DOCUMENT SEUL, AUCUNE MODIFICATION APPLICATIVE DANS CE LOT  
**Dépôt :** tawounfouet/prototype-ndjocka  
**Branche cible :** feat/ndjocka-hosted-recette-members-loans  
**PR existante :** #11, ouverte en brouillon au moment du cadrage  
**Référence technique lue :** commit 65c784bead6183ef86a7d1ebde7b9a5468e1941b  
**Références :** docs/39, docs/40, docs/41, docs/42 et surtout docs/43_NDJOCKA_IMPORT_HISTORIQUE_EXCEL_2026_SOURCE_READONLY.md

---

## 0. Décision d'architecture

**Décision : restaurer la présentation de l'ancien DashboardOverview et remplacer UNIQUEMENT la provenance et le mapping des données en environnement hébergé.**

Ne pas concevoir un troisième dashboard différent. Ne pas replacer des fixtures dans Supabase. Ne pas réduire les huit KPI à six cartes et un encart. Ne pas réutiliser les montants de la maquette à des fins d'affichage métier.

Deux modes d'alimentation, **un design system et un composant de présentation** :

1. **Local avec Supabase local :** fixtures explicitement identifiées comme démonstration ; elles restent disponibles pour le développement et les tests.
2. **Preview / hébergé :** historique Excel 2026 chargé dans Supabase, RLS admin actif, lecture seule et statut « Source Excel - non certifiée ».

La présence d'une session ou d'une URL Vercel ne doit jamais provoquer un fallback vers la maquette. L'invariant existant de src/lib/supabase.js reste la référence : isLocalRecette ne vaut vrai qu'en DEV avec une URL Supabase loopback autorisée.

### Pourquoi cette refactorisation est nécessaire

Le dépôt contient actuellement :

- src/features/dashboard/DashboardOverview.jsx : **190 lignes**, interface historique complète, import de REPARTITION_DATA depuis demoData, filtres FY/MTD/YTD de démonstration, huit cartes KPI, trois grands panneaux, liste des opérations et actions rapides.
- src/features/dashboard/HistoricalExcelDashboard.jsx : **134 lignes**, lecture des prêts, remboursements et membres Supabase et six cartes KPI présentées différemment, sans la hiérarchie visuelle d'origine.
- src/features/dashboard/AdminDashboardView.jsx : branchement conditionnel, DashboardOverview en local et HistoricalExcelDashboard hors local.
- src/features/loans/api/loansRepository.js : lecture RLS de ndjocka_historical_loans, ndjocka_historical_repayments et ndjocka_members.
- src/features/dashboard/DashboardOverview.test.js : tests des filtres de démonstration ; ceux-ci ne valident pas encore de véritables filtres financiers source.
- src/features/loans/lib/loanInsights.js : agrégat limité à la page consultée, explicitement non utilisable comme total d'un portefeuille incomplet.

**Problème actuel :** une décision de source de données entraîne un changement de présentation UI/UX. Cette dépendance doit disparaître.

---

## 1. Objectifs et limites

### 1.1 Objectif P0 : parité visuelle

Le dashboard hébergé doit retrouver :

- La **sidebar noire** et ses accents dorés, le header crème, la hiérarchie visuelle déjà portée par AdminDashboardView.
- La carte supérieure **« Vue d'ensemble »**, avec année, vue et période dans la grille existante.
- La grille de **huit KPI sur quatre colonnes desktop**, deux colonnes intermédiaires et une colonne mobile.
- Les cartes crème, les bordures fines dorées, les icônes circulaires beige-or, la typographie serif des titres, les ombres et espacements de la maquette.
- La deuxième rangée **trois panneaux** : répartition, bénéficiaires de la tontine, hôtes des réunions. Les deux derniers restent sans données inventées si aucune source fiable n'est validée.
- La troisième rangée **« Dernières opérations »** et **« Actions rapides »**, proportion approximative 8/12 + 4/12 sur grand écran.
- Des états de chargement, erreur, vide, données manquantes et accès refusé utilisant les mêmes styles, sans écrasement du shell.

La capture de l'ancien tableau de bord sur prototype-ndjocka.vercel.app est une **référence de design uniquement**, pas une référence de chiffres.

### 1.2 Objectif P1 : alimentation réelle et interactions

Les modules et liens doivent être alimentés par les lignes Excel 2026 importées dans Supabase Free :

- 23 membres réels dans ndjocka_members.
- 43 prêts dans ndjocka_historical_loans.
- 39 remboursements inscrits dans ndjocka_historical_repayments.
- Une anomalie enregistrée dans ndjocka_historical_import_issues, HIST-001.
- Aucun membre fictif, aucun prêt TEST-LOAN en ligne.

Le dashboard est **strictement consultatif**. Les agrégats sont des **observations de source** et ne constituent ni un arrêté comptable, ni un octroi certifié, ni un paiement vérifié par banque.

### 1.3 Hors périmètre et NO-GO

- Aucune migration Supabase supplémentaire nécessaire pour ce refactoring UI.
- Aucun ajout, suppression ou modification des lignes Excel importées.
- Aucun déblocage de décaissement, d'écriture financière, d'intérêts contractuels ou de remboursement réel.
- Aucun retrait de l'authentification Supabase ou des politiques RLS.
- Pas de fusion automatique dans main et pas de vercel deploy --prod.
- Pas de pourcentages de répartition de fonds, de cotisations, d'épargne, de tontine ou d'hôtes inventés.
- Pas de calcul de soldes « à date » lorsque seules les valeurs actuelles du fichier sont connues.
- Pas de migration automatique des fonctionnalités démo vers la production.

---

## 2. Contrat visuel : composants à conserver sans redessiner

| Élément historique | Source dans le dépôt | Action | Critère de parité |
| --- | --- | --- | --- |
| Sidebar noire, logo doré et header crème | AdminDashboardView.jsx | Conserver | Même structure et comportements desktop/mobile |
| Conteneur « Vue d'ensemble » | DashboardOverview.jsx | Extraire vers un composant commun | Même hiérarchie, fonds, bordures et padding |
| Filtres Année / Vue / Période | DashboardOverview.jsx | Conserver le rendu, remplacer le modèle de filtre | 3 colonnes desktop, lisibles sur mobile |
| 8 KPI en cartes 4 x 2 | DashboardOverview.jsx | Conserver le rendu et injecter des KPI normalisés | 8 cartes, icônes or et métadonnées source |
| Répartition des fonds | DashboardOverview.jsx | Conserver le conteneur mais changer la sémantique | Aucune ventilation fictive |
| Bénéficiaires de la tontine | DashboardOverview.jsx | Conserver le panneau et afficher l'indisponibilité | Aucun nom inventé |
| Hôtes des réunions | DashboardOverview.jsx | Conserver le panneau et afficher l'indisponibilité | Aucun hôte inventé |
| Dernières opérations | DashboardOverview.jsx | Rebrancher sur les remboursements Excel | 7 dernières écritures source, libellé explicite |
| Actions rapides | DashboardOverview.jsx | Conserver la forme, filtrer les actions selon les droits | Aucun bouton d'écriture réelle activé |
| Bandeaux provenance et anomalies | HistoricalExcelDashboard.jsx et LoanVisuals.jsx | Réintégrer dans le layout commun | Source non certifiée visible partout |

### 2.1 Styles de référence constatés

Conserver en priorité les classes Tailwind de l'ancien composant :

- Fond principal : #FDFBF6.
- Fond carte KPI : dégradé #FFFDF8 vers #F7EFE0.
- Bordure : #E4D3B2.
- Icône : disque #F0D8A5, pictogramme #694712.
- Titre : #21180E avec font-serif.
- Texte secondaire : #67543A / #826F51.
- Barre de répartition : fond #EFE6D4.
- Grille KPI : grid-cols-1 sm:grid-cols-2 xl:grid-cols-4.
- Grille panneaux : grid-cols-1 lg:grid-cols-3.
- Grille bas de page : grid-cols-1 xl:grid-cols-12, largeurs 8/12 et 4/12.

Extraire ces variantes dans une petite couche de présentation cohérente ou des classes partagées. **Ne pas remplacer le rendu existant par un nouveau framework de cartes sans nécessité démontrée.**

---

## 3. Contrat des données et limites sémantiques

### 3.1 Tables autorisées à la consultation

| Table | Usage autorisé | Accès |
| --- | --- | --- |
| public.ndjocka_members | Annuaire, nombre de fiches, références de membres | RLS admin actif |
| public.ndjocka_historical_loans | Nombre de prêts, capitaux initiaux, statuts et reste affiché par la source | RLS admin actif |
| public.ndjocka_historical_repayments | Nombre et montant des remboursements inscrits, dernières lignes source | RLS admin actif |
| public.ndjocka_historical_import_issues | Alertes de rapprochement | RLS admin actif |
| public.ndjocka_historical_batches | Métadonnées de lot | Privé, ne pas interroger depuis le navigateur |
| ndjocka_staging.* | Reprise et réconciliation privées | Ne pas exposer au navigateur |
| public.ndjocka_loans | Ancienne table de fixtures hébergées, actuellement vide | Ne pas utiliser pour les KPI réels |
| public.ndjocka_recette_members | Ancienne table de fixtures hébergées, actuellement vide | Ne pas utiliser dans le dashboard réel |

Toute lecture côté navigateur passe par le client public Supabase avec la session Auth et les RLS existantes. Aucune clé service_role et aucun accès SQL privilégié dans le bundle Vite.

### 3.2 Snapshot du lot Excel 2026

Valeurs de référence à tester, **pas des constantes à injecter dans le rendu** :

| Indicateur | Valeur source constatée | Qualification |
| --- | ---: | --- |
| Membres réels | 23 | Fiches du référentiel |
| Prêts historiques | 43 | Lignes Excel |
| Emprunteurs distincts | 15 | Références membres présentes sur les 43 prêts |
| Remboursements | 39 | Lignes Excel de principal |
| Capital initial inscrit | 50 568,93 EUR | Observation source |
| Principal remboursé inscrit | 33 469,91 EUR | Observation source |
| Prêts marqués OUVERT | 13 | Statut source |
| Prêts marqués SOLDÉ | 30 | Statut source |
| Somme des restes affichés Excel | 17 099,15 EUR | Non certifiée |
| Différence capital moins remboursements | 17 099,02 EUR | Calcul de contrôle, pas un arrêté |
| HIST-001, P002-26 | +0,13 EUR | À rapprocher, PENDING |
| Date d'arrêté comptable certifiée | Non définie | Ne pas inventer |

Le rapport docs/43 documente le lot source Excel et son fingerprint. La vue ne doit jamais montrer une valeur statique si le backend renvoie une autre valeur.

### 3.3 Modèle normalisé pour le composant visuel

Concevoir un DashboardViewModel indépendant de l'environnement, construit par adaptateur :

~~~ts
type DashboardValue = {
  value: string | null;
  raw?: number | null;
  state: 'available' | 'missing' | 'unverified' | 'error';
  source: 'excel_2026' | 'local_fixture';
  note?: string;
};

type DashboardViewModel = {
  scope: { year: number; mode: 'all' | 'month' | 'ytd'; month?: number };
  provenance: { label: string; certified: false; sourceDateKind: string };
  cards: Array<{ key: string; label: string; icon: string; datum: DashboardValue }>;
  distribution: Array<{ key: string; label: string; count: number }>;
  tontineSchedule: { state: 'missing' | 'available'; entries: unknown[] };
  meetingHosts: { state: 'missing' | 'available'; entries: unknown[] };
  recentOperations: Array<{
    id: string;
    monthSource: string;
    loanRef: string;
    memberRef: string;
    principalAmountCents: number;
    sourceStatus: string;
  }>;
  anomalies: Array<{ code: string; loanRef: string; deltaCents: number; status: string }>;
  actions: Array<{ key: string; enabled: boolean; reason?: string }>;
};
~~~

Le modèle est indicatif, à traduire en JS + JSDoc si l'architecture du dépôt le requiert. Utiliser des clés stables, des états explicites et des montants en centimes; ne pas mélanger le texte formaté avec les calculs.

---

## 4. Les huit KPI du nouveau dashboard

L'ancienne grille visuelle est conservée. Le contenu métier initial proposé est :

| Position | Libellé | Provenance / calcul | Avertissement |
| --- | --- | --- | --- |
| 1 | Membres enregistrés | count ndjocka_members | Fiches enregistrées, pas « membres actifs » |
| 2 | Prêts historiques inscrits | count ndjocka_historical_loans | Aucune conclusion sur octroi ou décaissement |
| 3 | Capital initial inscrit | somme principal_initial | Capital source, non décaissement certifié |
| 4 | Remboursements saisis | count ndjocka_historical_repayments | Lignes du classeur, pas reçus bancaires |
| 5 | Principal remboursé inscrit | somme principal_amount des remboursements source | Ni intérêts ni encaissements certifiés |
| 6 | Prêts OUVERT (Excel) | count source_status = OUVERT | Statut de la source, pas statut légal à date |
| 7 | Prêts SOLDÉ (Excel) | count source_status = SOLDÉ | Statut de la source, pas certification de clôture |
| 8 | Reste affiché (Excel) | somme source_balance_control_cents | Non certifié, faire ressortir HIST-001 |

Deux règles non négociables :

1. Afficher la provenance **« Source Excel 2026 - non certifiée »** au niveau de la vue et des montants financiers.
2. Ne pas masquer l'écart de **0,13 EUR** sous un arrondi, une déduction d'intérêt ou un solde recalculé. Afficher une note de rapprochement contextualisée, notamment pour P002-26.

Le nombre de 15 emprunteurs distincts peut devenir un indicateur secondaire au niveau de la section Prêts, sans remplacer la grille historique des huit KPI à cette itération.

---

## 5. Panneaux historiques : mapping autorisé

### 5.1 Panneau A : « Répartition des fonds »

**Conserver la carte et la présentation horizontale**, mais ne pas afficher les pourcentages fictifs Tontine / Prêts / Épargne / Sanctions issus de REPARTITION_DATA.

P0 : changer le contenu en **« Répartition des prêts selon le statut Excel »** :

- OUVERT : 13 sur 43, part en volume calculée sur la cohorte source.
- SOLDÉ : 30 sur 43, part en volume calculée sur la cohorte source.
- Affichage des barres, légende et dénominateur, sans attribuer des parts de trésorerie.
- Rendre explicite que le statut de la source ne constitue pas un état contractuel certifié.

P1 optionnel : ajouter une courbe ou une répartition mensuelle **du nombre de lignes source**, après validation du sens des dates de saisie. Ne pas déduire une trésorerie totale d'un simple stock de prêts.

### 5.2 Panneau B : « Bénéficiaires de la tontine »

Conserver le panneau, la typographie et les douze emplacements mensuels de la maquette. Aucune attribution nominative ne doit être générée depuis la liste des 23 membres.

- Tant que les données et le modèle métier ne sont pas validés : afficher « À renseigner - source non reliée ».
- Les cases peuvent rester visibles pour préserver la parité visuelle.
- Ne pas afficher un bénéficiaire fictif ou un indicateur « 0 bénéficiaire » qui pourrait être pris pour un fait.
- Prévoir une future interface Tontine distincte du domaine Prêts.

### 5.3 Panneau C : « Hôtes des réunions »

Même principe :

- Préserver la grille des mois, les cartes beige clair et leurs espacements.
- Afficher « À renseigner » plutôt qu'un nom inventé.
- Ne pas prétendre avoir chargé un calendrier opérationnel depuis les tables de prêts.
- Lier ultérieurement à une source Réunions validée; hors P0/P1.

### 5.4 Panneau D : « Dernières opérations »

Remplacer le tableau de transactions fictives par les **dernières écritures de remboursements inscrites dans Excel** :

- Source : ndjocka_historical_repayments, order source_paid_on DESC, puis référence ou source_row DESC pour trancher les égalités.
- Limiter le tableau à sept lignes visibles, avec « Voir tous les remboursements » si le parcours existe; sinon « Voir les prêts ».
- Colonnes visuelles : mois/date source, référence de remboursement, référence du prêt, membre par référence, principal inscrit, statut « Saisie Excel - non certifiée ».
- Afficher le nom d'un membre uniquement si la jointure vers ndjocka_members est autorisée par la RLS et si l'UI en a besoin; sinon member_ref suffit.
- Ne pas inclure les cotisations, intérêts, sanctions ou mouvements de caisse sans source métier validée.
- Pas de cumul YTD implicite à partir d'une liste de sept opérations.

### 5.5 Panneau E : « Actions rapides »

Réutiliser le style historique des boutons dorés et crème, mais n'activer que des actions réelles sans écriture :

- « Consulter les prêts » -> navigation vers Prêts.
- « Consulter les membres » -> navigation vers Membres.
- « Voir l'anomalie HIST-001 » -> navigation/filtrage de la fiche P002-26 ou panneau d'information, si implémenté.
- « Préparer un dossier » -> simulation non persistante explicitement signalée; ne peut créer un prêt réel.
- « Enregistrer une cotisation », « Saisir une épargne » ou « Enregistrer un remboursement » -> masqués ou désactivés avec une justification; uniquement présents comme simulations dans le mode local.

Aucun bouton ne doit annoncer une action qui n'a pas d'implémentation ou de droit métier.

---

## 6. Filtres Année / Vue / Période et vérité temporelle

### 6.1 État initial

En mode hébergé :

- Année : **2026**, puisque c'est l'unique exercice importé et connu.
- Vue : **Toutes les données de l'exercice** par défaut.
- Période : **Toutes les périodes** par défaut.

Ne pas afficher FY25 ou FY27 à FY35 comme s'il existait des lignes métiers hébergées. En local, les filtres de démonstration historiques peuvent rester dans l'adaptateur demo.

### 6.2 Filtrage permis avec les dates de source

Les tables possèdent source_loan_on et source_paid_on, mais cela ne valide pas qu'elles représentent des événements juridiques ou bancaires exacts.

- Filtre « Mois » sur prêts : sélection sur le mois de source_loan_on, libellé « mois du prêt inscrit ».
- Filtre « Mois » sur remboursements : sélection sur le mois de source_paid_on, libellé « mois du remboursement inscrit ».
- Vue « Cumul à fin de mois » : seulement pour les flux directement datés par ces deux champs et clairement étiquetés comme tels.
- Nombre de membres : compteur du référentiel global, sans faire croire à un historique des adhésions à chaque mois.
- Statuts OUVERT et SOLDÉ : image du fichier, pas des transitions reconstituées au mois sélectionné.
- Reste affiché Excel : valeur actuelle de source, **ne pas la présenter comme un encours historique de fin de mois**.

Si un KPI ne peut pas être correctement filtré selon le périmètre choisi, afficher « Non calculable sur cette période » ou garder un compteur global avec label explicite. **Ne jamais afficher un total annuel sous une étiquette mensuelle.**

### 6.3 États du sélecteur

- Pas de source pour une année : « Aucune donnée source disponible », pas 0 par défaut.
- Date de source invalide/manquante : afficher le problème et exclure du calcul daté, jamais assigner un mois arbitraire.
- Tous les filtres doivent avoir des libellés accessibles, et l'état choisi doit être visible après actualisation.
- Les options temporelles doivent provenir des périodes connues, pas d'une liste FY artificielle.

---

## 7. Architecture applicative cible

### 7.1 Découpage proposé

~~~text
src/features/dashboard/
  AdminDashboardView.jsx          # Shell partagé, navigation et autorisations
  DashboardLayout.jsx             # Nouvelle présentation extraite de l'ancien dashboard
  DashboardOverview.jsx           # Adaptateur local, ou wrapper de compatibilité
  HistoricalExcelDashboard.jsx    # Adaptateur Supabase, plus de JSX divergent
  components/
    DashboardFilters.jsx
    DashboardKpiGrid.jsx
    DashboardDistributionPanel.jsx
    DashboardSchedulePanel.jsx
    DashboardRecentOperations.jsx
    DashboardQuickActions.jsx
    DashboardSourceNotice.jsx
  data/
    dashboardSourceAdapter.js     # Mapping Supabase -> DashboardViewModel
    dashboardLocalAdapter.js      # Mapping fixture locale -> DashboardViewModel
    dashboardRepository.js        # Requêtes Supabase strictement READ-ONLY
  lib/
    dashboardMetrics.js           # Calculs en centimes, statuts, filtrage
    dashboardScope.js             # Validation des années et périodes
  tests/
    dashboardMetrics.test.js
    dashboardSourceAdapter.test.js
    dashboardScope.test.js
e2e/
  dashboard-ux-parity.spec.ts     # Nouveau test visuel / fonctionnel
~~~

Ce découpage est une proposition de cible. Préférer un nombre réduit de composants si une extraction progressive suffit. Le nom DashboardLayout pourra être remplacé par DashboardView ou DashboardPresentation, **mais il ne doit exister qu'une seule implémentation du design de production**.

### 7.2 Graphe de dépendances

~~~text
AdminDashboardView
  |
  +-- DashboardContainer
        |
        +-- mode local
        |     +-- dashboardLocalAdapter(demoData)
        |
        +-- mode hébergé
              +-- dashboardRepository(supabase public client)
                    +-- ndjocka_members
                    +-- ndjocka_historical_loans
                    +-- ndjocka_historical_repayments
                    +-- ndjocka_historical_import_issues
        |
        +-- dashboardMetrics + dashboardScope
        |
        +-- DashboardLayout (UN SEUL DESIGN)
              +-- Filters
              +-- 8 KPI
              +-- Distribution + Tontine + Hôtes
              +-- Recent operations + Quick actions
              +-- Source notice + HIST-001
~~~

**Règle d'import :** DashboardLayout et ses composants enfants n'importent jamais demoData et n'exécutent aucune requête Supabase. Leur entrée est le DashboardViewModel et des callbacks de navigation contrôlés.

### 7.3 Contrat de repository recommandé

~~~js
// Exemple de contrat, pas un script appliqué.
export async function fetchDashboardSource(client, scope) {
  // 1. Vérifier la connexion et les paramètres de scope.
  // 2. Lire les métriques du référentiel sous RLS.
  // 3. Lire les prêts source, remboursements source et anomalies.
  // 4. Vérifier la cohérence des compteurs et des montants.
  // 5. Retourner des objets métier typés/logiques, jamais du JSX.
}
~~~

Ne pas reproduire aveuglément le chargement actuel de 43 prêts via une seule page limitée à 50 : ce choix fonctionne pour le lot courant mais échouerait silencieusement pour un lot futur de plus de 50 prêts. Ajouter une pagination exhaustive bornée avec contrôle count, ou une agrégation serveur **uniquement si une migration séparée est revue et autorisée**.

Prévoir des requêtes filtrées, un order déterministe et la propagation de l'erreur réseau/RLS sans fallback vers demoData.

---

## 8. Plan d'exécution concret dans la PR #11

### P0.1 - Capturer la référence UX

- [ ] Capturer le dashboard ancien en desktop, tablette et mobile, dans un environnement sans données personnelles.
- [ ] Inventorier couleurs, espacements, 8 KPI, grilles, badges, select, états de hover et tableaux.
- [ ] Définir un jeu de captures de référence et des tolérances visuelles.
- [ ] Identifier les imports de demoData dans les composants de présentation.

**Sortie :** registre de parité visuelle / baseline Playwright; aucune donnée réelle dans les snapshots publics.

### P0.2 - Extraire le design partagé

- [ ] Créer DashboardLayout à partir du JSX et des classes de DashboardOverview, sans redessiner.
- [ ] Déplacer les huit KPI dans un composant d'affichage paramétré.
- [ ] Réutiliser les cinq panneaux et les styles de colonnes.
- [ ] Conserver le comportement responsive et la navigation de AdminDashboardView.
- [ ] Ne conserver demoData que dans l'adaptateur local.
- [ ] Ajuster DashboardOverview pour rendre DashboardLayout plutôt que son propre JSX.

**Sortie :** parité visuelle locale avec les fixtures, zéro régression fonctionnelle.

### P1.1 - Adapter Supabase à un modèle commun

- [ ] Extraire les lectures de HistoricalExcelDashboard dans dashboardRepository.js.
- [ ] Ajouter le mapping de données source, des champs absents, des états RLS et de provenance.
- [ ] Séparer les valeurs numériques en centimes de leur formatage en EUR.
- [ ] Prévoir le chargement exhaustif au-delà du pageSize=50.
- [ ] Calculer les huit KPI sans constante de production.
- [ ] Récupérer les anomalies de ndjocka_historical_import_issues, sans codage en dur de leur présence.
- [ ] Vérifier les invariants de source/volume et remonter explicitement les écarts.

**Sortie :** DashboardViewModel réel testable indépendamment de React.

### P1.2 - Reconnecter les panneaux riches

- [ ] Panneau de répartition : statuts OUVERT / SOLDÉ réellement issus des prêts source.
- [ ] Tontine et hôtes : conserver les grilles, mais afficher absence de source validée.
- [ ] Dernières opérations : afficher sept remboursements source triés.
- [ ] Actions rapides : consultation uniquement, liens valides, aucune fausse écriture.
- [ ] Bandeau « Source Excel 2026 - non certifiée » visible.
- [ ] HIST-001 : badge accessible et lien éventuel à P002-26.

**Sortie :** ancien design intégralement reconnaissable avec les données Excel.

### P1.3 - Rebrancher AdminDashboardView

- [ ] Une seule arborescence visuelle DashboardLayout quel que soit le mode.
- [ ] Sélectionner la source locale seulement selon isLocalRecette.
- [ ] Si mode hébergé et erreur Supabase : montrer une erreur, jamais les fixtures.
- [ ] Conserver Membres, Prêts, header et sidebar sans changement de parcours.
- [ ] Retirer les textes qui suggèrent encore « Mode démonstration » en environnement hébergé.

**Sortie :** cohérence UI entre la maquette locale et l'application Excel en ligne.

### P1.4 - Recette qualité et sécurité

- [ ] Tester les calculs en centimes, les huit KPI et leurs cas manquants.
- [ ] Tester la différence entre période globale, mois et cumul lorsque ces derniers sont validables.
- [ ] Tester 43 / 39 / 23 / 13 / 30 / 50 568,93 / 33 469,91 / 17 099,15.
- [ ] Tester HIST-001 +0,13 sans auto-correction et sans statut certifié.
- [ ] Tester un volume supérieur à 50 prêts avec pagination, sans perte de ligne.
- [ ] Tester les comptes Auth : admin actif, membre non admin, suspendu et anonyme.
- [ ] Tester absence de fixture, de service_role et de fonctionnalité d'écriture hébergée.
- [ ] Captures Playwright pour desktop, tablette et mobile + diff avec la baseline.
- [ ] Vérifier la navigation clavier, le contraste, les libellés et les états de chargement.

**Sortie :** preuves CI + revue visuelle documentée.

### P1.5 - Déploiement Preview et Go/No-Go

- [ ] Lancer npm ci, npm run typecheck, npm test, npm run build et tests E2E.
- [ ] Conserver le lien Vercel Preview séparé de prototype-ndjocka.vercel.app.
- [ ] En cas de quota de build Vercel, employer le processus local déjà validé : vercel pull --environment=preview, vercel build, vercel deploy --prebuilt.
- [ ] Vérifier exactement le commit déployé, l'URL Supabase publique et l'activation d'Auth.
- [ ] Contrôler que le commanditaire autorisé voit les données réelles, pas les fixtures.
- [ ] Conserver la production et la PR en mode protégé tant que les tests réels ne sont pas signés.

**Sortie :** URL de Preview validée avec captures et matrice Go/No-Go, pas de publication de production automatique.

---

## 9. Matrice de tests d'acceptation

| ID | Test | Attendu | Priorité |
| --- | --- | --- | --- |
| UX-01 | Ancien et nouveau dashboard à largeur desktop | Huit KPI, filtres et cinq panneaux de même structure | P0 |
| UX-02 | Mobile et tablette | Pas de débordement horizontal non prévu, sidebar accessible | P0 |
| UX-03 | Bordures, typographies, icônes, ombres | Tokens et hiérarchie de DashboardOverview conservés | P0 |
| UX-04 | Naviguer de Dashboard à Prêts puis retour | État stable, actions correctes | P0 |
| DAT-01 | Source hébergée | Aucun accès à REPARTITION_DATA ni demoData | P0 |
| DAT-02 | Référentiel membres | 23 fiches source, pas 23 « actifs » présumés | P0 |
| DAT-03 | Nombre et montants historiques | 43 prêts, 39 remboursements, agrégats exacts | P0 |
| DAT-04 | Répartition source | 13 OUVERT et 30 SOLDÉ, calcul sur 43 lignes | P0 |
| DAT-05 | HIST-001 | +0,13 EUR, PENDING, sans normalisation silencieuse | P0 |
| DAT-06 | Pagination future | Le dashboard traite 51+ lignes sans tronquer les sommes | P1 |
| DAT-07 | Filtres sans fondement temporel | Valeur non calculable, jamais faux chiffre mensuel | P0 |
| DAT-08 | Tontine et réunions sans source | « À renseigner », aucune attribution inventée | P0 |
| DAT-09 | Dernières opérations | Lignes de remboursements source, triées et libellées | P1 |
| SEC-01 | Administrateur actif | Données financières sous RLS visibles | P0 |
| SEC-02 | Membre ordinaire / suspendu | Aucun accès aux données financières protégées | P0 |
| SEC-03 | API en panne ou sans droit | Erreur / accès refusé, pas de fallback demo | P0 |
| SEC-04 | UI publique | Pas de clé service_role ni d'auth contournée | P0 |
| SEC-05 | Actions rapides hébergées | Aucune mutation de données réelles | P0 |
| DEP-01 | Déploiement Preview | SHA attendu, URL distincte, Auth requise | P0 |
| DEP-02 | Production non autorisée | prototype-ndjocka.vercel.app inchangé | P0 |

**Non-régression :** maintenir les tests existants des modules Membres et Prêts, l'extraction historique privée, les suites PostgreSQL/RLS, les tests unitaires et Playwright.

---

## 10. Stratégie de test UI sans fuite de données personnelles

Les screenshots de régression visuelle ne doivent pas contenir les vrais noms ou coordonnées des membres.

- Créer un harness de dashboard isolé avec fixtures synthétiques locales et les mêmes styles.
- Geler une capture de référence pour l'ancien DashboardOverview à tailles convenues.
- Comparer DashboardLayout alimenté par l'adaptateur local et par une **fixture d'adaptateur source entièrement fictive** (mêmes volumes, pas de vraies personnes).
- Réserver les vérifications de données réelles au navigateur authentifié dans une Preview protégée, sans committer ces captures nominatives dans Git.
- Tester les messages d'erreur, zéro ligne et refus d'accès comme des scénarios distincts.

Ne pas enregistrer de tokens, d'adresses email, de contenu .env.local ni de réponse d'API contenant des informations personnelles dans les artifacts CI.

---

## 11. Risques, garde-fous et arbitrages

| ID | Risque | Mesure |
| --- | --- | --- |
| R-01 | Retour involontaire aux chiffres fictifs | Présentation commune sans import demoData, adaptateurs séparés et tests anti-fallback |
| R-02 | Parité visuelle approximative | Extraire les classes du dashboard historique, snapshots et revue avec le commanditaire |
| R-03 | Faux MTD/YTD financier | Contrat temporel explicite, KPI non calculable si source insuffisante |
| R-04 | Confusion entre soldes source et soldes certifiés | Provenance et avertissement visibles, conserver HIST-001 |
| R-05 | Statut OUVERT/SOLDÉ assimilé à un statut légal | Libellé « statut Excel » et note source |
| R-06 | Tontine et réunions inventées pour remplir le dashboard | Cases de même apparence, « À renseigner » |
| R-07 | Erreur de total quand le nombre de prêts dépasse 50 | Pagination exhaustive + vérification du nombre réel |
| R-08 | Détail personnel exposé à un non admin | RLS Supabase et tests Auth/JWT/REST |
| R-09 | Actions rapides qui écrivent dans des tables réelles | Aucune mutation, boutons masqués ou désactivés |
| R-10 | Différences entre Preview et production | Contrôle du SHA, jamais déploiement --prod sans validation |
| R-11 | Taille du bundle Vite déjà élevée | Réutilisation des imports, lazy-loading opportuniste après P0 |
| R-12 | Régression de l'ancien dashboard local | Tests de l'adaptateur local et maintien des interactions demo |

---

## 12. Matrice Go / No-Go

### GO technique P0

- Dashboard hébergé visuellement aligné sur l'ancien, huit cartes et cinq panneaux restaurés.
- Aucun code de rendu ne lit directement demoData ou Supabase.
- Les chiffres réels viennent des tables source, sans valeur fictive.
- 43 prêts / 39 remboursements, HIST-001 et RLS validés.
- Responsive desktop/mobile, navigation, clavier et labels vérifiés.

### GO recette P1

- Une Preview Vercel porte le SHA attendu.
- Un administrateur authentifié peut vérifier les données sans compte Vercel, selon le mode de partage choisi, mais **toujours avec Auth NDJOCKA**.
- Un membre ou compte suspendu ne peut pas lire les données financières.
- La comparaison avec les captures de l'ancien dashboard a été acceptée.
- L'absence de source Tontine / Réunions est visible et non maquillée.
- Une preuve de recette est ajoutée à la PR #11.

### NO-GO permanent jusqu'à décision métier séparée

- Enregistrement effectif de prêt, décaissement ou remboursement bancaire.
- Affichage du capital restant dû comme solde comptable certifié.
- Calcul et comptabilisation d'intérêts à partir d'hypothèses.
- Publication de données personnelles à des visiteurs anonymes.
- Promotion Vercel production ou fusion non revue.
- Correction automatique de HIST-001.

---

## 13. Livrables attendus et ordre de commits

| Lot | Livrable | Suggestion de commit |
| --- | --- | --- |
| P0-A | Composant de présentation DashboardLayout et sous-composants | refactor(dashboard): restore legacy visual layout |
| P0-B | Adaptateur local avec fixtures uniquement en DEV loopback | refactor(dashboard): isolate local demo provider |
| P1-A | Repository, mapping et agrégations Excel sans mutation | feat(dashboard): bind Excel historical portfolio KPIs |
| P1-B | Panneaux source, remboursements et indisponibilités explicites | feat(dashboard): restore source-backed panels |
| P1-C | Filtres sûrs et gestion de la provenance | feat(dashboard): qualify source periods and data states |
| P1-D | Unitaires, RLS, Playwright et snapshots | test(dashboard): prove UI parity and source invariants |
| P1-E | Revue PR #11 et rapport Preview | docs(dashboard): record visual and functional acceptance |

**Dépendances :** P0-A avant P1-B ; P1-A avant P1-C ; toutes les validations avant publication du dashboard sur une URL destinée au commanditaire.

---

## 14. Definition of Done

Le chantier est terminé lorsque :

1. Les captures du **nouveau dashboard hébergé** sont visuellement cohérentes avec celles de l'ancien dashboard, sans perte majeure d'information ni de lisibilité.
2. La **même présentation** est utilisée en local et en Preview, seules les sources de données diffèrent.
3. Les **huit KPI** correspondent aux données Excel/Supabase et portent la bonne qualification.
4. Le dashboard a retrouvé les panneaux de répartition, bénéficiaires, hôtes, opérations et actions rapides, sans remplir les lacunes par des valeurs fictives.
5. Les agrégats de référence 2026 sont retrouvés sans hardcoding ni troncature de pagination.
6. L'anomalie **HIST-001** est visible et non corrigée arbitrairement.
7. Les règles Auth/RLS, l'absence de mutations et les limites de confidentialité sont vérifiées.
8. Les tests de non-régression et la revue visuelle sont verts.
9. Une Preview du commit attendu est accessible pour la recette du commanditaire.
10. La PR #11 comporte les preuves, les points restant PENDING et un Go/No-Go explicite.

**Décision finale :** l'ancien dashboard est la référence officielle de design NDJOCKA. Le dashboard Excel doit adopter ce design, avec une architecture de présentation commune et des données réelles strictement qualifiées.
