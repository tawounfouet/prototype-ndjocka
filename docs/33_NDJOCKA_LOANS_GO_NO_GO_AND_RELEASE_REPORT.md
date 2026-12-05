# 33 - NDJOCKA | Go/No-Go et rapport de livraison du module Prêts

**Statut : GO TECHNIQUE LIMITÉ - LECTURE SEULE / NO-GO FINANCIER ET PRODUCTION**  
**Date : 2026-12-04**  
**Dépôt : `tawounfouet/prototype-ndjocka`**  
**Branche d'intégration : `feat/supabase-auth-shadcn`**  
**Référence : PR #6 fusionnée sur la branche Auth, commit de squash `3543c1d611fe95c10a34c9f89623ff501726009b`**  
**PR Auth #5 : toujours DRAFT, non fusionnée dans `main`.**

> Ce rapport sépare les tests effectivement réussis de la recette métier non réalisée. Il ne constitue pas un accord de décaissement, d'import de prêts, de publication de données historiques ni de mise en production.

## 0. Synthèse Go/No-Go

| Gate | Résultat actuel | Décision |
| --- | --- | --- |
| UI-01 : connexion au référentiel des membres | Repository Supabase et écran d'annuaire réel ; tests d'accès DB admin/member | **GO technique limité, lecture seule** |
| UI-02 : assistant de prêt en 3 étapes | Membre recherché sans présélection ; simulation non persistée | **GO technique limité, simulation** |
| UI-03 : projection indicative | Tests en centimes sur capital restant après remboursements hypothétiques | **GO simulation, pas comptable** |
| QA-01 : typage, lint, unitaires, build | GitHub CI verte sur le commit source `29ce955bb704d7ff8d91461d2e3258abbb1c8c09` | **GO technique** |
| QA-02 : E2E navigateur sur fixtures synthétiques | **18 / 18** scénarios réussis sur Chromium, Chromium mobile et WebKit | **GO technique UI sur fixtures** |
| DB-01 : tables de prêts réels | Aucune table métier de prêts dans `public` | **NO-GO** |
| HIST-01 : reprise Excel | 43 prêts / 39 remboursements, écart HIST-001 de 0,13 EUR non résolu | **NO-GO** |
| WRITE-01 : demandes, approbation, décaissement et remboursement réels | Règles LOAN-DEC-01..16 `PENDING`, aucune commande mutative publiée | **NO-GO** |
| PROD-01 : mise en production réelle | Auth PR #5 en DRAFT, pas de recette financière signée ni de Preview vérifiée sur le nouveau commit | **NO-GO** |

## 1. Livrables réellement implémentés

- `src/features/loans/LoansWorkspace.jsx` : nouveau mode réel en lecture seule et mode maquette fictive explicitement séparé.
- `src/features/loans/api/loansRepository.js` : lecture des candidats membres et des prêts, pagination contrôlée, classification des erreurs `PGRST205` / autorisation / réseau.
- `src/features/loans/domain/referenceProjection.ts` : calcul comparatif de l'intérêt sur capital restant après paiement, en centimes exacts et points de base ; convention d'arrondi provisoire.
- `src/features/loans/domain/referenceProjection.test.ts` : cas numériques et exceptions.
- `src/features/loans/api/loansRepository.test.ts` : mapping des membres et contrat de lecture, dont absence de fallback fictif.
- `src/features/members/MembersImportedDirectory.jsx` : lecture via repository commun.
- `src/features/dashboard/AdminDashboardView.jsx` : module Prêts branché sur la nouvelle vue.
- `e2e/loans-harness.html` et `e2e/loans-harness.jsx` : entrée de test Vite en développement uniquement, avec 23 membres **entièrement synthétiques**.
- `e2e/loans.spec.ts` et `playwright.config.ts` : tests navigateurs.
- `.github/workflows/ci.yml` : validation TypeScript, lint, unitaires, build, Chromium, mobile Chromium et WebKit sous Ubuntu 24.04.
- `.gitignore` : exclusion des artefacts d'authentification de test et fichiers locaux Vercel.

**Aucune insertion, mise à jour ou suppression de prêt n'est implémentée dans le client Supabase.** Le bouton de sauvegarde du parcours réel est volontairement indisponible.

## 2. Contrôles de sécurité effectivement constatés

Contrôles SQL en lecture seule contre le projet `ndjocka-supabase` / `rfsjnuvtbqqgxlkbpeee`, sans export de personnes :

| Contrôle | Constat |
| --- | --- |
| `public.ndjocka_members` | 23 lignes |
| `ndjocka_access` admin actif | 1 compte |
| Lecture sous identité admin active simulée au niveau PostgreSQL | 23 fiches visibles |
| Lecture sous identité membre active simulée au niveau PostgreSQL | 0 fiche visible |
| Tables `ndjocka_loans` et `ndjocka_loan_principal_repayments` dans `public` | 0 table |
| Secret Supabase dans le frontend | Aucun ajout ; service limité à clé publique et RLS |
| Import ou écritures financières par la présente livraison | **0** |

Le composant de test Playwright **injecte un client fictif en développement**. Ce test n'est **pas** une preuve de RLS ni une simulation d'authentification réelle. La RLS a fait l'objet de vérifications SQL indépendantes, mais une recette d'accès administrateur depuis le navigateur connecté reste à signer.

## 3. Preuves de tests

### 3.1 Exécutions validées

- GitHub Actions : [run #47440605920](https://github.com/tawounfouet/prototype-ndjocka/actions/runs/47440605920) : 28 tests Vitest + 6 Playwright Chromium ; typage, lint et build verts.
- GitHub Actions : [run #47440853280](https://github.com/tawounfouet/prototype-ndjocka/actions/runs/47440853280) : 28 tests Vitest + **18 Playwright** sur Chromium desktop, Chromium mobile et WebKit ; toutes les étapes vertes.
- Commit source E2E multi-navigateurs : `29ce955bb704d7ff8d91461d2e3258abbb1c8c09`.
- Commit d'intégration PR #6 : `3543c1d611fe95c10a34c9f89623ff501726009b`, contenu de la PR conservé par squash.
- Post-fusion : une nouvelle exécution CI sur la branche Auth est déclenchée et doit être consultée avant toute release.

### 3.2 Portée réelle des tests

Les scénarios E2E contrôlent : l'absence de substitution de prêts fictifs, le message « Module non activé », 23 identités **fictives** dans le sélecteur, l'absence de présélection, le parcours 3 étapes, le calcul du principal et des intérêts après remboursement, les valeurs invalides, la désactivation de l'enregistrement réel, la séparation démo/réel et le petit écran.

**Non validés :** écran Safari sur iPhone physique, connexion admin sur une Preview protégée, accès réel aux tables futures, transactions concurrentes, idempotence d'écritures, migration historique et tests métier de garanties.

## 4. Décisions métier ouvertes et blocages

Les 16 décisions `LOAN-DEC-01` à `LOAN-DEC-16` restent `PENDING` dans le document 29. En particulier :

- Taux et méthode d'arrondi (01, 03, 04), durée contractuelle vs projection (02).
- Affectation principal / intérêt / pénalité (05).
- Qui autorise et décaisse un prêt (06), éligibilité et période d'essai (07), plafonds et garants (08).
- Date d'arrêté de l'historique (09), excédent de 0,13 EUR sur `P002-26` (10).
- Justificatifs et journal des événements (11).
- Rattachement `auth.users` / `member_ref` pour l'espace membre (12).
- Définition des KPIs réels (13), corrections et clôture (14).
- Version du règlement applicable (15), recette isolée et restauration (16).

## 5. Conditions d'activation future des écritures

1. Désigner les décideurs et recueillir les décisions `VALIDATED` avec preuve et date d'effet.
2. Préparer une **recette Supabase isolée** ; Preview Vercel ne garantit pas une base isolée.
3. Réviser le SQL du document 30 dans une migration neuve en recette ; garder son verrou sur la base réelle.
4. Mettre en place RLS, droits de commande, transactions, verrouillage des prêts et idempotence.
5. Mettre en staging puis rapprocher les 43 prêts et 39 remboursements selon le document 31.
6. Résoudre ou faire approuver explicitement la réserve `HIST-001` et figer la source avec sa date d'arrêté.
7. Réaliser les tests métiers, SQL/JWT réels, navigateur et restauration.
8. Obtenir le Go technique et financier avant une promotion de déploiement.

## 6. Reprendre le développement sur Mac

Se placer dans le dépôt déjà lié au **bon projet Vercel `prototype-ndjocka`**, pas dans le dossier du kit d'auth :

```bash
cd ~/workspace/professionnal/webtech/clients/les-amis-du-njocka/prototype-ndjocka
git fetch origin
git switch feat/supabase-auth-shadcn
git pull --ff-only origin feat/supabase-auth-shadcn
npm install

# Récupérer les variables de Preview pour le dev local, sans afficher de secrets.
vercel env pull .env.local --environment=preview \
  --scope team_kADIdSXoe5gjB1v4caUhPoex

npm run dev
```

Ouvrir `http://localhost:5173`, se connecter via Supabase Auth avec le compte admin **déjà existant**, puis aller dans **Prêts**. La vue réelle doit présenter le message « Module Prêts non activé » ; « Nouveau dossier » doit proposer les **23 vrais membres** et une simulation **sans sauvegarde**. Les trois prêts historiques fictifs restent uniquement dans le mode « Maquette fictive ».

En cas de variables absentes, vérifier la présence des clés `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` **sans afficher leurs valeurs dans les échanges**.

### 6.1 Vérifier localement les tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e -- --project=chromium --project=mobile-chromium --project=webkit
```

Ces tests Playwright sont synthétiques : ils ne modifient pas les tables Supabase.

### 6.2 Déploiement Preview depuis le Mac uniquement

Après test et vérification du projet/compte Vercel :

```bash
vercel pull --yes --environment=preview \
  --scope team_kADIdSXoe5gjB1v4caUhPoex
vercel deploy --scope team_kADIdSXoe5gjB1v4caUhPoex
```

La Preview n'a **pas** été déployée par ce rapport. L'offre Vercel peut encore imposer une limite quotidienne de déploiements, précédemment rencontrée. Ne pas publier sur le domaine de production avant la recette du login, de l'annuaire et de la politique des prêts.

## 7. Conclusion et statut

**GO :** code de lecture réelle / simulation, tests unitaires et E2E sur fixtures, PR #6 fusionnée dans la branche Auth.  
**NO-GO :** écriture de prêt, import historique, approbation financière, consultation membre personnelle, déploiement en production.

**Cette livraison est une première vertical slice opérationnelle en lecture seule et testable localement, pas un module financier de production fonctionnant à 100 %.**

## 8. Addendum 05/12/2026 - Qualification métier et recette isolée

**PR #8 fusionnée dans la branche Auth, commit de squash `a9776325f6a60a41387c6fb90ba872f2ee3202d0`.** La PR #5 demeure ouverte en brouillon et `main` n'a pas été modifiée par cette intégration.

Nouveaux éléments :
- `LoanEligibilityReview.jsx` : cinq renseignements déclaratifs relatifs à l'ancienneté, la tontine déjà perçue, la garantie, la capacité et la version du règlement. **Aucune décision d'éligibilité ni pièce enregistrée**.
- `LoansWorkspace.jsx` : synthèse financière compacte, qualification visible dans le récapitulatif et remise à zéro des renseignements en cas de changement de bénéficiaire.
- `SidebarUtilities.jsx` : correction de la mention générale « Mode démonstration » alors que l'annuaire est réel.
- `docs/34_NDJOCKA_LOANS_ELIGIBILITY_GUARANTEE_QUALIFICATION_AND_RECETTE_GATE.md` : matrice des règles et preuves et arbitrage LOAN-DEC-06/07/08/11/15.
- `supabase/recette/` et `scripts/recette-loans-local.sh` : banc PostgreSQL 17 éphémère, membres/prêts fictifs, copie test uniquement du schéma protégé, contrôles RLS.

**Preuves de recette pour la branche source de la PR #8 :**
- [CI du commit c4774133](https://github.com/tawounfouet/prototype-ndjocka/actions/runs/47492045130) : 28 tests Vitest, 27 scénarios E2E Chromium/Chromium mobile/WebKit, build et lint verts, recette PostgreSQL verte.
- [CI finale de la PR #8](https://github.com/tawounfouet/prototype-ndjocka/actions/runs/47492117972) : typage, lint, unitaires, build, E2E multi-navigateurs et recette PostgreSQL tous verts avant fusion.
- PostgreSQL local n'est **pas** un remplacement d'une recette Supabase Auth/PostgREST avec JWT et stockage de preuves.

**Gates toujours NO-GO :** activation des tables financières réelles, approbation automatique, décaissement, remboursement persistant, rattachement personnel Auth/membre, reprise des 43 prêts/39 remboursements et production. L'écart HIST-001 de 0,13 EUR reste à instruire, et les 16 décisions LOAN-DEC restent `PENDING`.

La base réelle Supabase contient toujours 23 membres et **aucune des tables financières visées par cette itération** au moment du contrôle de clôture.

**Statut de l'itération :** GO pour la préparation déclarative et la recette PostgreSQL fictive, NO-GO pour les prêts réels.
