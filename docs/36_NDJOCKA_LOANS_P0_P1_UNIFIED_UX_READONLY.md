# NDJOCKA - P0/P1 UX unifiée des prêts (lecture seule)

Statut : P0/P1 implémentés sur la branche de revue. Contrôles automatisés CI PASS sur le commit validé, avec 35 tests unitaires, 33 tests Playwright (Chromium, mobile Chromium et WebKit) et vérification PostgreSQL isolée. Les vérifications locales Auth/RLS en navigateur doivent encore être rejouées sur le poste de recette après récupération de la branche. Aucun Go métier ni production.

## Objectif et périmètre

Réunifier la consultation Supabase et la simulation en une seule expérience cohérente, en réutilisant l'identité or/crème/brun de la maquette. La lecture des prêts et des membres reste exclusivement soumise aux RLS existantes. Aucune écriture financière n'a été ajoutée.

### P0 - Identité et provenance

- Un seul composant de navigation métier : LoansWorkspace.jsx, deux parcours complémentaires « Consultation Supabase » et « Préparer un dossier ».
- LoansModule.jsx demeure dans le dépôt en tant que référence graphique mais n'est plus proposé comme une interface concurrente du module connecté.
- LoanDataOrigin indique RECETTE LOCALE - DONNÉES FICTIVES lorsque Vite est en mode DEV et pointe exactement sur http://127.0.0.1:54321/. Hors de ce cas, l'étiquette reste neutre : « Données Supabase - lecture seule ».
- Les simulations sont explicitement non contractuelles et non persistées. Aucun prêt, intérêt ou remboursement n'est enregistré.
- L'annuaire connecté et l'écran de connexion reflètent la provenance. Les autres vues à KPI de démonstration sont signalées comme simulées.
- HTTP n'est autorisé que pour l'URL de boucle locale exacte, en mode Vite DEV. HTTPS demeure accepté. Aucune clé secrète n'est fournie au frontend.

### P1 - KPI, graphiques et fiches

- LoanCapitalOverview restitue les prêts affichés, la somme des capitaux initiaux EUR **de la page courante**, les bénéficiaires distincts sur cette page, et un graphique des huit premiers prêts EUR valides.
- aggregateVisibleLoans exclut les capitaux absents ou invalides et les autres devises, sans faire d'addition multidevise. Le graphique signale les entrées non affichées.
- Aucun capital restant dû ni intérêt encaissé n'est déduit des seules colonnes de la table des prêts.
- La fiche détaillée utilise des cartes : bénéficiaire, capital initial, statut source, dates, origine ; les valeurs absentes sont « À confirmer ».
- La simulation conserve buildReferenceProjection et ajoute un histogramme Recharts du cumul d'intérêts **hypothétiques** à côté du tableau mensuel.
- Boutons, onglets, sections et états d'erreur restent accessibles et l'interface reste responsive.

## Contrats de sécurité inchangés

1. Aucune commande INSERT / UPDATE / DELETE de prêt depuis le navigateur.
2. Toutes les lectures Supabase passent par le client public et les politiques RLS.
3. Les identités Auth locales ne sont pas associées automatiquement à un membre.
4. Les prêts fictifs persistés ne représentent aucune opération métier réelle.
5. Les décisions LOAN-DEC-01 à LOAN-DEC-16 restent PENDING. La reprise historique et la production restent NO-GO.

## Fichiers modifiés ou créés

- src/lib/supabase.js : HTTP loopback DEV, isLocalRecette.
- src/features/loans/components/LoanVisuals.jsx : bandeaux, KPI et graphiques.
- src/features/loans/lib/loanInsights.js : agrégation de la seule page RLS.
- src/features/loans/LoansWorkspace.jsx : lecture, détail et simulation unifiés.
- src/features/members/MembersImportedDirectory.jsx, src/features/dashboard/AdminDashboardView.jsx, src/auth/AuthScreen.jsx : provenance explicite.
- src/features/loans/lib/loanInsights.test.js : tests des agrégats.
- e2e/loans.spec.ts : Playwright du composant unifié avec mocks synthétiques.
- e2e/loans-local-auth.spec.ts : contrôle navigateur + Auth/RLS local facultatif.

## Matrice de validation

| Test | Attendu | État |
| --- | --- | --- |
| HTTP localhost DEV seulement | Loopback autorisée, autre HTTP rejeté | PASS tests unitaires de garde URL |
| Origine locale | « Recette locale - données fictives » | Code intégré, test browser réel à confirmer |
| Un seul parcours | Consultation / Préparation, plus de maquette concurrente | PASS Playwright mock |
| Deux prêts fictifs | 2 prêts, 1 500 EUR de capital initial EUR sur la page | Attendu dans la recette locale |
| Deux graphiques | Comparatif capitaux, cumul intérêts hypothétiques | PASS Playwright mock |
| Données incomplètes | Aucune somme inventée, devises exclues | PASS Vitest |
| Contrôle API | RLS et lecture seule inchangées | Contrôles G35-03/G35-04 antérieurs PASS |
| CI | Typecheck, lint, Vitest, build, Playwright, SQL | PASS pour le passage CI vérifié |
| Auth navigateur | Admin, membre, suspendu, pas de fuite | Test local opt-in à exécuter |

## Procédure de recette sans écraser les changements locaux

Utiliser un worktree distinct pour éviter de perturber le dépôt prototype-ndjocka qui comporte des modifications non commitées :

~~~bash
git -C prototype-ndjocka fetch origin
git -C prototype-ndjocka worktree add -b review/ndjocka-p0p1 \
  ../prototype-ndjocka-p0p1 origin/feat/ndjocka-loans-p0-p1-unified-ux
cd prototype-ndjocka-p0p1
npm install
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e -- --project=chromium
~~~

Pour la recette Auth, préparer .env.development.local avec la clé **publique** de Supabase local, démarrer Vite sur 127.0.0.1:5173, puis fournir le mot de passe fictif en variable d'environnement éphémère. Le test Playwright réel peut être lancé avec NDJOCKA_LOCAL_AUTH_E2E=1 en utilisant NDJOCKA_LOCAL_TEST_PASSWORD. Aucun secret ne doit être commité ou journalisé.

## Hors périmètre P0/P1

Mise en production, import historique, prêts effectifs, garanties, remboursements réels, mails, approbation de règles d'intérêts, certification de soldes, refonte complète des autres modules, fusion automatique vers main.

## Preuves CI du 5 décembre 2026

- Passage contrôlé : [Frontend CI #47515690506](https://github.com/tawounfouet/prototype-ndjocka/actions/runs/47515690506), conclusion success.
- Qualité : TypeScript, ESLint, 35/35 tests Vitest, build Vite, 33 Playwright PASS, 9 tests Auth locaux optionnels SKIPPED faute de pile/secrets locaux dans la CI.
- SQL : `db-recette` PASS avec la base temporaire `ndjocka_loans_recette` et ses contrôles RLS.
- L'erreur de rendu React 19 initialement diagnostiquée sur le panneau Détail provenait du champ nommé `ref` dans les données du graphique ; le champ a été renommé `loanLabel`, puis le test multi-navigateur est passé.
- La branche sera soumise à une ultime vérification CI après retrait des messages de diagnostic ; seule la branche du prototype est modifiée.
