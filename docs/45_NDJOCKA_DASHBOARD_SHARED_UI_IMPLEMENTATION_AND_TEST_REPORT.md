# 45 - NDJOCKA | Rapport d'implémentation dashboard unifié

**Date :** 5 décembre 2026
**Branche :** feat/ndjocka-hosted-recette-members-loans
**PR :** #11, conservée en brouillon jusqu'à la recette de la dernière Preview
**Plan de référence :** docs/44_NDJOCKA_DASHBOARD_UI_UX_PARITY_AND_SUPABASE_IMPLEMENTATION_PLAN.md

## P0 - Parité UI/UX

Implémenté :
- DashboardLayout.jsx : la présentation de l'ancien DashboardOverview est
  désormais une couche pure, indépendante de Supabase et de demoData.
- DashboardOverview.jsx : adaptateur des opérations et fixtures locales,
  qui utilise DashboardLayout sans répliquer ses cartes/panneaux.
- HistoricalExcelDashboard.jsx : reprend exactement la même présentation
  et injecte le modèle construit depuis les lignes Excel hébergées.
- 8 cartes KPI en grille 4 x 2 desktop, 2 colonnes intermédiaires, une sur mobile.
- Filtres Année / Vue / Période, panneau répartition, deux calendriers mensuels
  « À renseigner », dernières opérations et actions rapides.
- Bandeau provenance « Source Excel 2026 - non certifiée », anomalie HIST-001,
  actualisation, chargement, erreur, accès refusé et états vides.
- Couleurs, tailles et bordures reprises directement du composant historique,
  sans créer de nouveau kit graphique.
- En hébergé, notifications fictives, compte de démonstration et aperçu
  membre maquette n'apparaissent plus.

Limite : les assertions E2E vérifient la structure DOM et les classes
historiques. Une validation visuelle humaine sur la Preview réelle
reste nécessaire avant le GO métier.

## P1 - Données historiques et KPI

Les nouveaux fichiers sont :
- src/features/dashboard/data/dashboardRepository.js
- src/features/dashboard/lib/dashboardMetrics.js
- src/features/dashboard/data/dashboardSourceAdapter.js

Accès client :
- public.ndjocka_members, ndjocka_historical_loans,
  ndjocka_historical_repayments et ndjocka_historical_import_issues ;
- SELECT uniquement, session Supabase et RLS admin actif ;
- aucun secret service_role, aucun fallback demoData.

Pagination : lecture exhaustive en lots de 50, comparaison count entre
les pages, vérification des références uniques, borne à 5 000 lignes
pour une opération de dashboard. Au-delà, erreur explicite plutôt
qu'une somme tronquée.

Modèle KPI à huit cartes :
1. Membres enregistrés.
2. Prêts historiques inscrits.
3. Capital initial source.
4. Remboursements saisis.
5. Principal remboursé inscrit.
6. Prêts OUVERT du fichier.
7. Prêts SOLDÉ du fichier.
8. Reste affiché par Excel.

Source de contrôle vérifiée par SQL lecture seule dans Supabase :
23 fiches, 43 prêts, 39 remboursements, capital 50 568,93 EUR,
principal remboursé 33 469,91 EUR, solde affiché 17 099,15 EUR,
13 statuts OUVERT et 30 SOLDÉ, une anomalie HIST-001 +0,13 EUR.
Ce sont des observations source et non un arrêté certifié.
Les KPI de production sont calculés depuis l'API, non codés en dur.

Les filtres mensuels et cumulés portent sur les dates de saisie
source_loan_on et source_paid_on. Les statuts et le reste affiché ne
sont PAS reconstitués à une date passée. Dans ces vues, les KPI
correspondants indiquent « Non calculable sur cette période ».

Les calendriers Tontine et Réunions gardent la mise en page de la
maquette, avec une absence explicite de source validée.
Le tableau des dernières opérations affiche les sept dernières
lignes de remboursements Excel, sans données personnelles recopiées
dans les fixtures de tests.

## Tests ajoutés

- dashboardMetrics.test.js : montants centimes, statuts, périodes,
  dates, exceptions source, années vides, données malformées.
- dashboardRepository.test.js : pagination 121 lignes, comptes de
  membre sous RLS, refus d'accès, données dupliquées et plafonds.
- dashboard-harness.html et dashboard-harness.jsx :
  vues locales et hébergées alimentées de chiffres et identités
  entièrement fictifs, sans accès au vrai projet Supabase.
- dashboard-ux-parity.spec.ts : parité des classes, huit cartes,
  cinq panneaux, filtres, HIST-001, mobile, refus d'accès,
  actualisation et navigation.

Suites non modifiées à conserver : tests Membres, Prêts P1.1,
Auth, RLS SQL en base Docker jetable, extraction XLSX privée.

## Gates / preuves à compléter

- [x] Extraction du design et partage du composant de présentation.
- [x] Référentiel source et source locale isolés.
- [x] KPI, filtres et panneaux développés avec gestion des sources absentes.
- [x] Contrôle SQL lecture seule des agrégats Supabase.
- [ ] CI finale de la branche et de la PR confirmées avec toutes les variantes Playwright.
- [ ] Captures du nouveau dashboard réel et comparaison humaine avec l'ancien.
- [ ] Nouveau déploiement Preview Vercel sur le dernier SHA.
- [ ] Connexion admin, compte membre non-admin et suspendu testés en navigateur.
- [ ] Feu vert explicite de recette du commanditaire.
- [ ] Fusion dans main et promotion production après validation distincte.

Aucune modification de schéma ni des 23 membres / 43 prêts /
39 remboursements ne fait partie de ce lot.
Les décisions financières LOAN-DEC-01..16 restent PENDING.
La production Vercel reste non modifiée.
