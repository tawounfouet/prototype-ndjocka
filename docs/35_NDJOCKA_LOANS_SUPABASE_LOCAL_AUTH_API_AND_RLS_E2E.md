# 35 - NDJOCKA | Recette Supabase locale : Auth, API, RLS et tests E2E

**Statut : DRAFT - SPÉCIFICATION / NON EXÉCUTÉE**  
**Version : 0.1.0**  
**Date : 2026-12-05**  
**Projet : Les Amis du NDJOCKA**  
**Dépôt : `tawounfouet/prototype-ndjocka`**  
**Branche : `feat/supabase-auth-shadcn`, PR #5 toujours en brouillon lors du cadrage**  
**Décision : GO de conception, NO-GO pour toute écriture financière réelle.**

> **À ne pas confondre :** le succès du script `bash scripts/recette-loans-local.sh` sur le Mac prouve des contraintes PostgreSQL et des politiques RLS simulées, mais **pas** une connexion Supabase Auth réelle ni la protection de la Data API avec JWT. Ce document est le contrat de la prochaine recette. Il n'exécute aucune commande, ne crée aucune migration ni aucun compte et ne modifie ni production ni Preview Vercel.

## 0. Synthèse de l'objectif et état actuel

La prochaine vertical slice doit réunir, **en local et sur des données entièrement fictives**, les composants suivants :

```mermaid
flowchart TD
  UI["Application React / Vite en local"] -->|clé publique locale| GW["Supabase CLI - passerelle locale"]
  T["Tests Playwright et tests API"] --> GW
  GW --> AUTH["GoTrue / Auth - comptes fictifs"]
  GW --> REST["PostgREST / Data API"]
  AUTH --> PG["PostgreSQL local"]
  REST --> PG
  PG --> RLS["ndjocka_access + RLS"]
  RLS --> MEMBERS["3 membres de test Mxxx-99"]
  RLS --> LOANS["2 prêts synthétiques"]
  PROD["Projet Supabase hébergé et 23 membres réels"] -. "AUCUNE connexion de recette" .- GW
```

| Élément | Déjà validé | Ce qui reste à tester |
| --- | --- | --- |
| Référentiel membres | 23 fiches réelles protégées par RLS | 3 membres fictifs sur une pile locale complète |
| Rôles applicatifs | `admin` / `member` et `pending` / `active` / `suspended` définis | Sessions GoTrue et accès PostgREST par JWT réels |
| Prêts | 9 tables et 2 tables de staging vérifiées dans PostgreSQL isolé | Rejouer un modèle adapté à Supabase local |
| Tests PostgreSQL | Guard, GRANT/RLS, faux prêts, intérêts, audit append-only : PASS sur le Mac | pgTAP et tests Auth/API complémentaires |
| Interface | Assistant 3 étapes, qualification, projection et interdiction des écritures | Connexion de l'interface à la pile Supabase locale |
| Historique | 43 prêts / 39 remboursements dans le classeur ; 0,13 EUR à rapprocher | **Hors périmètre de la recette** |
| Décisions | `LOAN-DEC-01` à `LOAN-DEC-16` non validées | Arbitrages métier hors du test technique |

**Définition de DONE :** un administrateur fictif authentifié lit les prêts et membres fictifs via PostgREST, les autres profils sont empêchés d'accéder au répertoire et aux prêts, toute mutation financière navigateur est refusée, et les tests E2E sont reproductibles sans secret hébergé.

## 1. Documents et composants sources

| Référence du dépôt | Rôle |
| --- | --- |
| `docs/27_NDJOCKA_MEMBERS_2026_SOURCE_IMPORT_AND_ACCESS.md` | Schéma et provenance du référentiel membre |
| `docs/28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md` | Objets métier, permissions, événements |
| `docs/29_NDJOCKA_LOANS_BUSINESS_RULES_AND_DECISION_REGISTER.md` | Règles observées et 16 décisions `PENDING` |
| `docs/30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` | Neuf tables financières, staging privé, verrou SQL volontaire |
| `docs/31_NDJOCKA_LOANS_HISTORICAL_IMPORT_MAPPING_AND_RECONCILIATION.md` | 43 prêts, 39 remboursements, anomalie `HIST-001` sur `P002-26` |
| `docs/32_NDJOCKA_LOANS_FRONTEND_VERTICAL_SLICE_AND_E2E_TESTS.md` | Contrats frontend et tests par vertical slice |
| `docs/33_NDJOCKA_LOANS_GO_NO_GO_AND_RELEASE_REPORT.md` | GO technique lecture seule, NO-GO financier |
| `docs/34_NDJOCKA_LOANS_ELIGIBILITY_GUARANTEE_QUALIFICATION_AND_RECETTE_GATE.md` | Qualification déclarative et recette PostgreSQL isolée |
| `supabase/recette/00_bootstrap_local.sql` | Imitation de `auth.users` pour **PostgreSQL nu**, incompatible avec Supabase CLI |
| `supabase/recette/10_loans_schema_local.sql` | Clone sandbox du SQL 30 exigeant une base nommée `ndjocka_loans_recette` |
| `supabase/recette/20_verify_schema_and_rls.sql` | Assertions SQL et identité simulée |
| `src/auth/AuthProvider.jsx` | `getUser`, session, lecture `ndjocka_access` |
| `src/auth/accessPolicy.js` | `resolveAccess` exige `status = active` et `user_id` exact |
| `src/lib/supabase.js` | Construction du client Vite ; voir **BLK-35-01** |
| `src/features/loans/api/loansRepository.js` | Lecture seule de l'annuaire et des prêts |
| `src/features/loans/LoansWorkspace.jsx` | Interface réel/démo, qualification et projection non persistée |

Chaque test nouveau porte un identifiant `T35` et chaque condition de passage `G35`. Les résultats ne doivent pas être marqués `PASS` avant leur exécution effective.

## 2. Risques préalables découverts dans le dépôt

### BLK-35-01 - Le client Vite refuse `http://127.0.0.1`

**Fait observé :** `src/lib/supabase.js` considère le projet configuré seulement si `new URL(value).protocol === 'https:'`. Or Supabase CLI local utilise normalement une API HTTP de loopback.

**Correction candidate (non appliquée par ce document) :**

```js
function validProjectUrl(value) {
  if (typeof value !== 'string' || !value) return false;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:') return true;
    return (
      import.meta.env.DEV &&
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    );
  } catch {
    return false;
  }
}
```

Contrôles : HTTP loopback uniquement en DEV ; HTTP distant refusé même en DEV ; HTTP loopback refusé en build Preview/production ; HTTPS toujours accepté. **Interdit d'introduire une clé `service_role` dans les variables `VITE_*`.**

### BLK-35-02 - Ordre des migrations Auth et membres

Les migrations existantes sont :

- `supabase/migrations/20261204_001_ndjocka_auth_access.sql` : crée `public.ndjocka_access` ;
- `supabase/migrations/20261204210526_ndjocka_members_source_2026.sql` : crée `public.ndjocka_members` et une politique faisant référence à `ndjocka_access`.

**Risque confirmé par les noms :** en ordre lexicographique, le fichier membres peut être traité avant le fichier Auth. Ne pas supposer que le jeu de migrations actuel peut être rejoué sans adaptation.

**Action :** vérifier l'ordre avec la CLI, préparer **de nouvelles migrations dans une recette autonome** : (A) accès, (B) membres, (C) prêts fictifs. Ne pas renommer ni réécrire silencieusement les fichiers de migration éventuellement déjà exécutés dans le projet hébergé. Ne jamais corriger cet écart en appliquant directement le SQL 30 à la production.

### BLK-35-03 - Deux bancs de recette ne sont pas interchangeables

Le banc PostgreSQL passé sur ton Mac crée lui-même `auth.users` et les rôles SQL. **Supabase CLI local les crée et les gère déjà.** Ne pas exécuter `00_bootstrap_local.sql` contre Supabase CLI.

La copie `10_loans_schema_local.sql` exige le nom `ndjocka_loans_recette` et une sentinelle créée par ce banc. Elle n'est pas compatible telle quelle avec la base locale Supabase CLI. Il faut **une migration test-only adaptée**, revue et gardée séparément de `docs/30`.

### BLK-35-04 - Frontend Preview et base réelle partagent un contexte

Le `.env.local` de l'application a déjà été synchronisé depuis Vercel. Il peut contenir des URL et secrets du projet hébergé, y compris des variables serveur. **Ne pas réutiliser ce fichier** pour les tests locaux Auth/API. Utiliser un profil de configuration dédié, identifié et non committé. Les accès doivent rester locaux ; une Preview Vercel n'est pas une recette DB isolée.

## 3. Topologie locale et arborescence cible

**Principe :** garder le projet Supabase d'essai dans un **répertoire frère** de `prototype-ndjocka` et conserver les variables de test hors Git.

```text
les-amis-du-njocka/
  prototype-ndjocka/                      # Application actuelle, branche Auth
    src/lib/supabase.js                  # Correction DEV HTTP loopback à faire
    docs/35_NDJOCKA_LOANS_SUPABASE_LOCAL_AUTH_API_AND_RLS_E2E.md
  ndjocka-supabase-recette/              # NOUVEAU DOSSIER, non lié au cloud
    package.json
    package-lock.json
    supabase/
      config.toml OU config.jsonc       # Selon version CLI
      migrations/
        <generated>_access.sql
        <generated>_members.sql
        <generated>_loans_recette_only.sql
      seed.sql                           # Membres/prêts fictifs
      tests/
        01_schema.test.sql
        02_rls.test.sql
    test/
      api/auth-api.local.spec.ts
    .env.local                          # Variables LOCALES uniquement
    .gitignore
```

Cette arborescence est une **proposition**, pas un inventaire de fichiers déjà créés. Les noms `<generated>` seront produits par la CLI et ne doivent pas être devinés.

## 4. Démarrage sécurisé de la pile Supabase CLI

### 4.1 Prérequis

Docker Desktop ou OrbStack est déjà opérationnel sur le Mac. La pile Supabase complète demande davantage de mémoire/disque que le conteneur PostgreSQL 17 seul.

Avant d'exécuter des commandes, vérifier la version et l'aide CLI. La configuration et certaines options changent avec les versions.

### 4.2 Procédure sur le Mac (non exécutée par ce document)

```bash
# Se placer dans le dossier parent du dépôt applicatif
cd ~/workspace/professionnal/webtech/clients/les-amis-du-njocka

mkdir -p ndjocka-supabase-recette
cd ndjocka-supabase-recette

# Installer une CLI locale propre à la recette
npm init -y
npm install --save-dev --save-exact supabase

npx supabase --version
npx supabase --help
npx supabase init
ls -la supabase

# Contrôler le réseau et les options prises en charge
npx supabase start --help
npx supabase start
npx supabase status
```

**Ne pas utiliser** `supabase login`, `supabase link`, `supabase db push`, `supabase migration up --linked`, `supabase db reset --remote` ni `supabase config push` dans cette procédure. Aucune commande ne doit viser le projet `rfsjnuvtbqqgxlkbpeee`.

Par défaut, la CLI expose souvent API `127.0.0.1:54321`, PostgreSQL `127.0.0.1:54322`, Studio `127.0.0.1:54323` et Mailpit `127.0.0.1:54324`. **Utiliser les adresses réelles affichées par `supabase status`, pas des ports supposés.**

Sur un réseau non fiable, lier les services au loopback. Vérifier les possibilités de la CLI via `supabase start --help`. La pile ne doit pas être publiée vers Internet ou le réseau local non maîtrisé.

### 4.3 Prévol obligatoire

| Contrôle | Attendu |
| --- | --- |
| Dossier | `ndjocka-supabase-recette` |
| Projet lié à distance | **Aucun** |
| API / DB | Origine loopback, pas de domaine hébergé |
| Variables | Clé publique **locale**, aucun secret de Vercel |
| Comptes | Utilisateurs `example.test` seulement |
| Membres | `M001-99` à `M003-99`, 0 membre réel |
| Prêts | 0 avant insertion de fixtures synthétiques |
| Protection document 30 | Le `RAISE EXCEPTION` original est inchangé |
| Code navigateur | Aucune clé privilégiée, aucune écriture de prêt |
| Sauvegarde/rollback | Suppression possible de la pile de test sans effet cloud |

**Si une condition n'est pas satisfaite : arrêt du test.** Ne jamais basculer le runbook vers l'environnement Vercel en contournement.

## 5. Migrations reproductibles : accès -> membres -> prêts

### 5.1 Créer les fichiers avec la CLI

```bash
# Dans le répertoire ndjocka-supabase-recette, non lié au cloud
npx supabase migration new ndjocka_access_recette
npx supabase migration new ndjocka_members_recette
npx supabase migration new ndjocka_loans_schema_recette
```

Les commandes créent des fichiers à compléter, mais **ne garantissent pas la validité du SQL**. Conserver les versions générées et inspecter leur ordre avant toute application.

### 5.2 Migration A - `ndjocka_access`

À adapter depuis `20261204_001_ndjocka_auth_access.sql` :

- `user_id` est une FK vers `auth.users(id)` gérée par Supabase local.
- `role` vaut `admin` ou `member`, `status` vaut `pending`, `active` ou `suspended`.
- `SELECT` est autorisé seulement sur **sa propre ligne** via `auth.uid()`.
- Aucun `INSERT/UPDATE/DELETE` pour `anon` / `authenticated`.
- Aucun déclencheur d'auto-promotion en administrateur.

### 5.3 Migration B - `ndjocka_members`

À adapter depuis `20261204210526_ndjocka_members_source_2026.sql` :

- Recréer le schéma avec contraintes et colonne `member_ref`, mais **pas les 23 lignes privées**.
- Conserver les colonnes obligatoires de provenance `source_spreadsheet_id`, `source_sheet`, `source_row`, `source_sha256` ; les fixtures rempliront des valeurs **explicitement synthétiques**.
- RLS admin actif seulement, lecture de la table d'accès existante.
- Ne pas créer de rapprochement automatique entre `auth.users` et `member_ref`.

### 5.4 Migration C - Tables Prêts de test

- Partir de la **conception** du document 30, pas de sa migration brute.
- Adapter et protéger le script dans le **répertoire de recette exclusivement**.
- Créer neuf tables publiques de prêts et deux tables de staging privé.
- Conserver FK, `numeric(14,2)`, contraintes, journal append-only et filtrage `SELECT` admin actif.
- Refuser les écritures financières depuis les rôles navigateur.
- Ne pas exposer `ndjocka_staging` dans les schémas PostgREST.
- Ne pas déployer cette migration test-only dans `prototype-ndjocka/supabase/migrations` ni dans la base hébergée.

**Ne pas remplacer le `RAISE EXCEPTION` du fichier `docs/30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` dans le dépôt principal.**

### 5.5 Seed synthétique et ordre d'initialisation

| Objet | Fixture souhaitée | Remarque |
| --- | --- | --- |
| Membres | `M001-99` Test Alpha, `M002-99` Test Beta, `M003-99` Test Gamma | Uniquement faux noms |
| Auth | 5 comptes `example.test` | Créés par GoTrue local, pas par INSERT dans `auth.users` |
| Habilitations | Admin actif, membre actif, admin suspendu, pending, sans rôle | Attribuées après création des comptes |
| Prêts | `TEST-LOAN-001` : 1 000 EUR ; `TEST-LOAN-002` : 500 EUR | Aucun prêt `Pxxx-26` |
| Remboursement | 400 EUR sur `TEST-LOAN-001` | Transaction fictive |
| Intérêts calculés | 30 EUR | Séparés de l'encaissement |
| Intérêts encaissés | 10 EUR | Flux fictif distinct |
| Événement d'audit | 1 événement `RECETTE_TEST` | Pas de données personnelles |
| Historique Excel | **0** | Aucun lot d'import |
| Staging | **0** | Aucun classeur privé |

**Attention à l'ordre :** `ndjocka_loan_interest_receipts.recorded_by` et d'autres FKs demandent un `auth.users.id` existant. Prévoir un seed en deux étapes : membres fictifs sans acteur, création Auth, puis prêts et événements associés aux acteurs fictifs.

## 6. Identités et sessions Auth locales

### 6.1 Matrice de comptes fictifs

| ID | E-mail de test | Rôle | Statut | Droit attendu |
| --- | --- | --- | --- | --- |
| `A35-ADM` | `admin.active@example.test` | `admin` | `active` | Voir 3 membres et 2 prêts |
| `A35-MEMBER` | `member.active@example.test` | `member` | `active` | Pas de vue collective |
| `A35-SUSP` | `admin.suspended@example.test` | `admin` | `suspended` | Pas d'annuaire / prêts |
| `A35-PENDING` | `member.pending@example.test` | `member` | `pending` | Pas d'annuaire / prêts |
| `A35-NO-ROLE` | `norole@example.test` | Aucune ligne | n/a | Pas d'annuaire / prêts |
| `A35-ANON` | Aucune session | `anon` | n/a | Pas de données privées |

Création **server-only** via `supabase.auth.admin.createUser` avec la clé d'administration **locale** et une URL loopback, puis attribution des rôles dans `ndjocka_access` par un opérateur de recette. Ne jamais utiliser un admin secret dans le bundle Vite, dans un test exécuté par le navigateur ou dans un artefact CI.

Les clients publics se connectent avec `auth.signInWithPassword` ; leurs tokens sont **émis par GoTrue local**, non fabriqués manuellement. Tester `getUser`, `onAuthStateChange`, déconnexion, rôle actif, rôle révoqué et accès sans ligne d'habilitation.

Le champ `raw_user_meta_data` / `user_metadata` ne doit jamais gouverner une autorisation. Ne pas déduire une identité membre du nom ou de l'e-mail du compte Auth.

### 6.2 Contrat de sécurité de session

- Un administrateur suspendu après connexion ne doit pas lire un prêt lors de sa **requête suivante**, même avec son JWT antérieur.
- Une ligne d'accès supprimée prive le client de ses droits.
- La navigation et les caches React doivent être purgés au changement de rôle / déconnexion.
- Un token cryptographiquement valide ne constitue **pas** une habilitation financière.
- Pour toute commande financière future, revérifier l'identité, l'habilitation actuelle, l'état du prêt et l'idempotence **côté serveur**.

## 7. Data API réelle, GRANT et RLS

### 7.1 Flux de preuve

```mermaid
sequenceDiagram
  participant UI as App React locale
  participant A as Supabase Auth local
  participant API as PostgREST local
  participant DB as PostgreSQL local + RLS
  UI->>A: signInWithPassword (utilisateur fictif)
  A-->>UI: JWT local
  UI->>API: SELECT ndjocka_access avec JWT
  API->>DB: session authenticated / auth.uid
  DB-->>API: sa propre ligne d'accès
  API-->>UI: rôle et statut
  UI->>API: SELECT ndjocka_loans
  API->>DB: vérifier GRANT + RLS
  DB-->>API: lignes autorisées ou aucune donnée
  API-->>UI: réponse PostgREST
```

Le fait de masquer un bouton ne sécurise pas une table : **l'API et PostgreSQL doivent refuser les accès directement**.

### 7.2 Contrats de lecture

- `listAdminMembers(client)` doit renvoyer **3 fiches de test** pour l'admin actif.
- `listLoanSummaries(client)` doit renvoyer **2 prêts synthétiques** après le seed autorisé.
- Pour les autres profils, aucun détail de membre ni prêt d'autrui.
- `200 []` signifie généralement que RLS a filtré les lignes ; un `403` ou `42501` peut indiquer un refus GRANT. Ne pas imposer un seul code HTTP indépendamment du comportement attendu.
- Erreur table absente, accès refusé, session invalide, réseau défaillant et véritable liste vide restent des situations différentes.
- Aucun retour implicite sur les trois prêts fictifs du prototype si PostgREST échoue.

### 7.3 Contrats de mutation interdite

**Toutes les tentatives navigateur suivantes doivent être bloquées :**

```text
POST   /rest/v1/ndjocka_loan_requests
POST   /rest/v1/ndjocka_loans
PATCH  /rest/v1/ndjocka_loans
DELETE /rest/v1/ndjocka_loans
POST   /rest/v1/ndjocka_loan_principal_repayments
POST   /rest/v1/ndjocka_loan_interest_receipts
```

Après chaque tentative, contrôler en lecture privilégiée **locale** que les données et le nombre de lignes n'ont pas changé. Ne pas ajouter de politique `INSERT` permissive pour faire passer un test.

### 7.4 Brouillon persistant : étape suivante, pas ce jalon

Un `createDraft` local sera possible ultérieurement, à condition d'introduire une commande transactionnelle test-only, une vérification serveur des rôles, une clé d'idempotence et un journal de preuve. Le brouillon ne vaut ni prêt approuvé ni décaissement.

`approveRequest`, `recordDisbursement`, `recordPrincipalRepayment` et `recordInterestReceipt` restent **NO-GO** tant que les règles LOAN-DEC requises ne sont pas validées.

## 8. Pyramide de tests et matrice T35

### 8.1 Couche A - SQL PostgreSQL antérieurement réussie

| ID | Test | Statut |
| --- | --- | --- |
| `T35-SQL-01` | Exécution `scripts/recette-loans-local.sh` | **PASS sur le Mac** |
| `T35-SQL-02` | Guard mauvaise base et sentinelle | PASS |
| `T35-SQL-03` | 9 tables, 2 staging privés | PASS |
| `T35-SQL-04` | RLS, GRANT et refus écritures navigateur simulées | PASS |
| `T35-SQL-05` | Admin actif, membre actif, admin suspendu SQL | PASS |
| `T35-SQL-06` | Capital 400 EUR, intérêt calculé 30 EUR, reçu 10 EUR distincts | PASS |
| `T35-SQL-07` | Audit append-only | PASS |

**Ces PASS concernent le précédent conteneur PostgreSQL, et non la pile Auth/API locale à construire.**

### 8.2 Couche B - Vrais tests Supabase Auth + PostgREST

| ID | Scénario de test | Attendu | Statut |
| --- | --- | --- | --- |
| `T35-AUTH-01` | Auth admin fictif par mot de passe | Session et JWT local | À exécuter |
| `T35-AUTH-02` | Auth membre fictif par mot de passe | Session distincte | À exécuter |
| `T35-AUTH-03` | `ndjocka_access` avec token admin | Une ligne de l'admin, aucune autre | À exécuter |
| `T35-AUTH-04` | Compte sans rôle | `resolveAccess = none` | À exécuter |
| `T35-AUTH-05` | Manipulation `user_metadata.role = admin` | Aucune élévation de droits | À exécuter |
| `T35-API-01` | Admin actif lit les membres | 3 fiches synthétiques | À exécuter |
| `T35-API-02` | Admin actif lit les prêts | 2 prêts synthétiques | À exécuter |
| `T35-API-03` | Anon lit membres / prêts | 0 donnée divulguée | À exécuter |
| `T35-API-04` | Membre actif lit membres / prêts | 0 donnée collective | À exécuter |
| `T35-API-05` | Admin suspendu lit membres / prêts | 0 donnée | À exécuter |
| `T35-API-06` | Compte pending lit membres / prêts | 0 donnée | À exécuter |
| `T35-API-07` | Compte sans rôle lit membres / prêts | 0 donnée | À exécuter |
| `T35-API-08` | Tous rôles navigateur tentent INSERT prêt | Refus et 0 ligne créée | À exécuter |
| `T35-API-09` | Tous rôles navigateur tentent UPDATE prêt | Refus et 0 modification | À exécuter |
| `T35-API-10` | Tous rôles navigateur tentent DELETE prêt | Refus et 0 suppression | À exécuter |
| `T35-API-11` | Client public requiert `ndjocka_staging` | Schéma non exposé / accès refusé | À exécuter |
| `T35-API-12` | Suspendre l'admin après connexion | JWT existant ne donne plus accès | À exécuter |
| `T35-API-13` | Supprimer sa ligne d'habilitation | Lecture refusée ensuite | À exécuter |
| `T35-API-14` | Réseau indisponible | Erreur explicite, aucun fallback démo | À exécuter |
| `T35-API-15` | Essai client HTTP distant | Rejet par garde frontend | À exécuter |
| `T35-API-16` | Logout puis nouveau SELECT | Accès anonyme, aucune fuite de cache | À exécuter |

**Attention :** ces tests doivent réellement utiliser les JWT délivrés par GoTrue, et non seulement `SET ROLE authenticated` dans `psql`.

### 8.3 Couche C - Playwright intégré au vrai Supabase local

| ID | Parcours navigateur | Attendu | Statut |
| --- | --- | --- | --- |
| `T35-E2E-01` | Connexion admin -> Prêts | 3 membres synthétiques | À exécuter |
| `T35-E2E-02` | Nouveau dossier | Aucun membre présélectionné | À exécuter |
| `T35-E2E-03` | Choisir `M001-99` | Membre exact en étape 2 | À exécuter |
| `T35-E2E-04` | Qualifier 5 conditions | Déclarations sans acceptation métier | À exécuter |
| `T35-E2E-05` | 1 000 EUR, 400 EUR remboursés, taux 5 % | 600 EUR de capital, 30 EUR d'intérêt indicatif | À exécuter |
| `T35-E2E-06` | Changer de bénéficiaire | Montants et qualification réinitialisés | À exécuter |
| `T35-E2E-07` | Profil membre simple | Interface admin inaccessible | À exécuter |
| `T35-E2E-08` | Admin suspendu | Interface refusée / données non visibles | À exécuter |
| `T35-E2E-09` | Bouton enregistrer prêt réel | Désactivé | À exécuter |
| `T35-E2E-10` | Refresh page / nouvelle session | Aucun faux prêt conservé comme réel | À exécuter |
| `T35-E2E-11` | Mobile Chromium | UI exploitable, aucune perte de contrôle | À exécuter |
| `T35-E2E-12` | WebKit | Navigation et focus cohérents | À exécuter |
| `T35-E2E-13` | Perte de réseau | Message réessayer, pas de fail-open | À exécuter |
| `T35-E2E-14` | Accès sans session | Connexion ou accès refusé | À exécuter |

Ces tests s'ajoutent aux 27 cas E2E synthétiques antérieurs. Ils doivent former **une suite séparée réellement connectée** à GoTrue + PostgREST.

## 9. Spécification du harnais de tests API

### 9.1 Prévol avant tout appel

Le harnais doit s'interrompre si l'URL ne pointe pas exclusivement vers le loopback, si un `project_ref` de production apparaît, si un compte ou `member_ref` réel entre dans les fixtures, ou si une clé privilégiée risque d'être transmise au navigateur.

**Exemple de client de test public, à compléter après bootstrap local :**

```ts
import { createClient } from '@supabase/supabase-js';

// NON EXÉCUTÉ : exemple de contrat de test, pas un test vert.
const url = process.env.SUPABASE_LOCAL_URL!;
const key = process.env.SUPABASE_LOCAL_PUBLIC_KEY!;
const host = new URL(url);

if (host.protocol !== 'http:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(host.hostname)) {
  throw new Error('Tests interdits hors du Supabase local');
}

const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const { data: login, error: loginError } =
  await client.auth.signInWithPassword({
    email: 'admin.active@example.test',
    password: process.env.NDJOCKA_LOCAL_TEST_PASSWORD!
  });

if (loginError || !login.session) {
  throw new Error('Connexion test locale impossible');
}

const { data, error } = await client
  .from('ndjocka_members')
  .select('member_ref')
  .order('member_ref');

if (error) throw error;
if (data?.length !== 3) throw new Error('Annuaire test inattendu');
```

Le compte n'existe pas avant le bootstrap GoTrue ; ce bloc ne constitue donc pas une procédure autonome exécutable dès maintenant.

### 9.2 Test de révocation

Après un `signInWithPassword` admin valide, l'opérateur **local** change `ndjocka_access.status` en `suspended`. Le même client public refait un `select`. Attendu : **0 donnée de prêt supplémentaire**, indépendamment du cache frontend. Vérifier ensuite la purge des vues sensibles. Ce test prouve la vérification d'habilitation à la requête ; un simple masquage de bouton ne suffit pas.

## 10. Tests pgTAP, CI et sécurité des artefacts

### 10.1 Tests de base Supabase locale

```bash
# Seulement dans ndjocka-supabase-recette, après les migrations test-only
npx supabase test db --help
npx supabase test db
```

Les tests pgTAP doivent vérifier : neuf tables, deux staging privés, RLS active et forcée, droits des rôles, FK `member_ref`, absence de privilèges sur `ndjocka_staging`, audit append-only et séparation principal/intérêts calculés/intérêts encaissés.

### 10.2 Pipeline CI proposé

```text
checkout branche de recette
  -> Node / CLI Supabase versionnée
  -> Docker / Supabase local
  -> prévol : URL 127.0.0.1 et aucun lien cloud
  -> migrations A, B, C TEST-ONLY
  -> seed membres fictifs
  -> création GoTrue de comptes fictifs + habilitations
  -> pgTAP et tests Auth/PostgREST réels
  -> tests UI Playwright contre services locaux
  -> preuve d'absence de mutations navigateur
  -> suppression de la pile locale
  -> rapport expurgé / décision Go-No-Go
```

Le job `db-recette` actuel valide **PostgreSQL nu**. Le nouveau job, à créer plus tard, s'appellera `supabase-local-e2e`. Il ne doit posséder aucun secret Vercel, aucune clé du projet hébergé et aucun volume de données personnelles.

**Sécurité des preuves :** pas de `access_token`, `refresh_token`, `service_role`, mot de passe ni `storageState` Playwright non expurgé dans les logs/artefacts. Les caches des tests doivent être effacés en fin d'exécution.

### 10.3 Registre des preuves à compléter

| Preuve | Contenu | Statut |
| --- | --- | --- |
| `E35-01` | CLI / Node / Docker et commandes `--help` | Non produit |
| `E35-02` | Isolation loopback et absence de lien cloud | Non produit |
| `E35-03` | Migrations A -> B -> C reproductibles | Non produit |
| `E35-04` | Cinq comptes Auth fictifs et droits | Non produit |
| `E35-05` | Tests pgTAP | Non exécutés |
| `E35-06` | Requêtes PostgREST sous vrais JWT locaux | Non exécutées |
| `E35-07` | Tests négatifs et révocation | Non exécutés |
| `E35-08` | E2E Chromium / mobile / WebKit sur Auth local | Non exécutés |
| `E35-09` | Vérification de zéro écriture financière navigateur | Non exécutée |
| `E35-10` | Logs CI expurgés et SHA de commit | Non produits |
| `E35-11` | Validation sécurité du reviewer | PENDING |
| `E35-12` | Go/No-Go local signé | PENDING |

Ne pas reporter les PASS de `scripts/recette-loans-local.sh` dans cette colonne : il ne teste pas le service Auth.

## 11. Erreurs anticipées, diagnostic et reprise

| Symptôme | Cause probable | Résolution proposée |
| --- | --- | --- |
| `supabase = null` dans Vite | `validProjectUrl` refuse HTTP local | BLK-35-01 |
| Migration des membres échoue | Table `ndjocka_access` absente | BLK-35-02 |
| Collision sur `auth.users` | Ancien bootstrap PostgreSQL nu recopié | BLK-35-03 |
| Guard `ndjocka_loans_recette` échoue | Ancien SQL de banc, mauvaise cible | Migration C Supabase test-only |
| Test pointe sur un domaine `supabase.co` | Variables Vercel réutilisées | Arrêt immédiat, BLK-35-04 |
| Auth OK mais rôle `none` | `ndjocka_access` absent, mismatch ou statut inactif | Vérifier le bootstrap fictif |
| `200 []` sur une lecture membre | RLS masque les lignes | Contrôler absence d'accès, pas imposer 403 |
| `403` / `42501` | GRANT ou politique SQL refuse | Auditer grants + policies |
| `PGRST205` | Table non visible dans le schéma exposé/cache | Vérifier migrations et API |
| Session suspendue montre des données | Cache frontend non purgé | Rafraîchir habilitation et données |
| Migrations non reproductibles | Ordre/dépendances incohérents | Corriger dans la recette, pas en production |

**Rollback local :** nettoyer uniquement les ressources de `ndjocka-supabase-recette`. Avant tout reset, vérifier `npx supabase db reset --help` et que le contexte est local non lié. Ne jamais utiliser `--remote` / `--linked` ni détruire une pile d'un autre projet.

## 12. Livrables et découpage d'implémentation

| Slice | Livrable | Gate |
| --- | --- | --- |
| `VSL-35A` | Correction HTTPS / HTTP loopback et tests | BLK-35-01 |
| `VSL-35B` | CLI local, migrations ordonnées, fixtures | BLK-35-02/03/04 |
| `VSL-35C` | Comptes GoTrue de test + attributions `ndjocka_access` | Tests Auth réels |
| `VSL-35D` | Tests JWT/PostgREST/RLS et pgTAP | Zéro fuite |
| `VSL-35E` | E2E React sur stack locale complète | Parcours et UX validés |
| `VSL-35F` | Rapport `33` actualisé avec preuves | GO local en lecture seule |
| `VSL-35G` | Conception brouillon persistant **en recette uniquement** | Gate et commande serveur séparés |

**Prochaine action technique concrète :** implémenter `VSL-35A`, puis monter `VSL-35B`. Le développement d'un brouillon persistant ne commence pas tant que les accès réels locaux ne sont pas vérifiés.

## 13. Go/No-Go et décision finale

| Gate | Condition | Statut au 05/12/2026 |
| --- | --- | --- |
| `G35-00` | Banc PostgreSQL isolé sur le Mac | **GO confirmé** |
| `G35-01` | Supabase CLI local, réseau isolé, aucun lien cloud | NON EXÉCUTÉ |
| `G35-02` | Migrations Auth -> membres -> prêts fictifs | NON EXÉCUTÉ |
| `G35-03` | Sessions Auth GoTrue sous vrais tokens locaux | NON EXÉCUTÉ |
| `G35-04` | PostgREST + RLS refusent tous les accès non autorisés | NON EXÉCUTÉ |
| `G35-05` | E2E UI connectés à la pile réelle locale | NON EXÉCUTÉ |
| `G35-06` | Brouillon persisté avec service transactionnel en recette | NO-GO |
| `G35-07` | Reprise 43 prêts et 39 remboursements, `HIST-001` traité | NO-GO |
| `G35-08` | Approbation, garanties, décaissement et remboursement réel | NO-GO, LOAN-DEC PENDING |
| `G35-09` | Publication en production | NO-GO |

Les arbitrages `LOAN-DEC-07` (ancienneté et adhésion) et `LOAN-DEC-08` (garant et plafonds) restent prioritaires pour le bureau, mais ils ne sont **pas** supposés résolus par cette spécification.

## 14. Documentation Supabase consultée

- https://supabase.com/docs/guides/local-development
- https://supabase.com/docs/guides/local-development/cli/getting-started
- https://supabase.com/docs/guides/local-development/local-and-hosted-projects
- https://supabase.com/docs/guides/local-development/cli-workflows
- https://supabase.com/docs/guides/local-development/cli/testing-and-linting
- https://supabase.com/docs/guides/local-development/testing/overview
- https://supabase.com/docs/guides/auth/testing-auth-flows
- https://supabase.com/docs/guides/auth/passwords
- https://supabase.com/docs/guides/api/securing-your-api

**Vérifier la CLI installée avant exécution :** `npx supabase --version` et les sous-commandes `--help`. Les détails de config et les options de cible peuvent évoluer.

---

**Conclusion :** la première recette PostgreSQL est validée, mais **les tests Auth/API/JWT ne sont pas encore réalisés**. Le document 35 fixe l'environnement, les correctifs, les migrations de test, les profils d'accès, les scénarios négatifs, la CI et les gates nécessaires pour obtenir un véritable GO technique **local et en lecture seule**, séparé du GO métier et financier.
