# 37 - NDJOCKA | P1.1 - Fiche individuelle Prêts, UI de lecture seule

**Date :** 2026-12-05
**Branche :** feat/ndjocka-loans-p1-1-detail-ux
**Base :** feat/ndjocka-loans-p0-p1-unified-ux
**Portée :** visualisation React, tests, recette sur fixtures. **Aucune modification de base ni Go financier.**

## Objectif

La liste et les agrégats P0/P1 conservent leurs données Supabase sous RLS. Le bouton Détail mène désormais à une fiche dédiée dont le design reprend les cartes or/crème/brun de la maquette, sans importer ses valeurs fictives.

La maquette LoansModule.jsx n'est pas branchée sur cette fiche et n'est pas utilisée pour calculer des intérêts ou un échéancier.

## Architecture livrée

- src/features/loans/lib/loanDetailModel.js : adaptateur pur des champs source, valeur et état (source_unverified, missing, unsupported) ; taux fractionnaire non certifié ; capital initial dans sa devise ; aucun solde calculé.
- src/features/loans/lib/loanDetailModel.test.js : non-invention, absence de taux par défaut, devises, statuts, dates, identité et réserve historique.
- src/features/loans/components/LoanDetailView.jsx : en-tête, bénéficiaire issu de l'annuaire autorisé, trois cartes, dates, statut, échéancier explicitement indisponible, origine, alerte de qualité, retour liste et simulation indépendante.
- src/features/loans/LoansWorkspace.jsx : sélection dans la page API existante, panneau dédié, retour à la liste ; aucun changement de repository.
- e2e/loans-harness.jsx : variations synthétiques pour taux présent/absent, statut, membre inconnu, dates et montant invalide.
- e2e/loans.spec.ts : navigation, provenance, isolation simulation, absence de calcul, mobile et contrôles multi-navigateurs.
- playwright.config.ts : serveur dédié sur le port 5187 avec --strictPort, pas de réutilisation d'un Vite d'un autre worktree.
- .github/workflows/ci.yml : CI de la branche et de la PR P1.1 visant P0/P1.

## Contrat de provenance

La liste ndjocka_loans reste récupérée par listLoanSummaries sous Supabase Auth et RLS. Le détail n'introduit aucune requête supplémentaire. L'identité affichée provient uniquement des membres retournés par listAdminMembers sous le même rôle ; sinon le nom est « À confirmer ».

Les seuls champs de prêt affichés sont ceux du LOAN_COLUMNS existant :
id, loan_ref, member_ref, principal_initial, currency_code,
monthly_rate_fraction, granted_on, disbursed_on, due_on,
status, source_status, source_ref, source_kind, created_at.

- Le capital initial n'est jamais présenté comme capital restant.
- Un taux fractionnaire 0.05000000 peut apparaître comme « 5 % - source non certifiée », mais aucune projection n'en découle.
- Les dates manquantes ne sont pas déduites de created_at.
- Les statuts sont descriptifs, jamais une décision d'approbation par l'application.
- Le solde restant certifié et l'échéancier sont indisponibles par construction.
- La réserve HIST-001 reste visible uniquement sur une référence source P002-26.
- Le bouton « Préparer une simulation indépendante » ouvre le wizard existant avec sélection de membre et montants vierges.
- Le bandeau LoanDataOrigin du parent reste actif, notamment pour la recette locale fictive.

## Interdictions inchangées

Aucune nouvelle dépendance runtime, migration, règle de remboursement, restitution de pièces, RPC ni appel insert, update, delete, upsert. Le test de représentation n'autorise pas une écriture financière. Les décisions LOAN-DEC-01 à LOAN-DEC-16 restent PENDING ; HIST-001 demeure à rapprocher ; production, historique et mouvements restent **NO-GO**.

## Contrôles de livraison

À vérifier par GitHub Actions et sur Mac :

~~~bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e -- --project=chromium --project=mobile-chromium --project=webkit
~~~

Les scénarios Supabase Auth/RLS en vrai navigateur restent opt-in (NDJOCKA_LOCAL_AUTH_E2E=1, mot de passe fictif fourni exclusivement via variable d'environnement éphémère). Les E2E du harness synthétique ne valident pas à eux seuls la RLS réelle.

La vulnérabilité historique des dépendances de test Vitest sur la branche P0/P1 ne fait pas partie de cette refonte UX. La correction existante dans le worktree local chore/ndjocka-test-deps-security devra être intégrée séparément et vérifiée avant toute fusion / promotion.

**Gates :** GO limité à la lecture seule et simulation après CI + revue ; NO-GO pour prêts réels, solde certifié, décaissement, écritures, import historique, approbation automatique et production.
