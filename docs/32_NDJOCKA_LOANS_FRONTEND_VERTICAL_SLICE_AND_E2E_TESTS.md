# 32 - NDJOCKA | Frontend Prêts : vertical slices React, Supabase et tests E2E

**Statut : DRAFT - PLAN D'IMPLÉMENTATION / AUCUNE ÉCRITURE FINANCIÈRE AUTORISÉE**  
**Version : 0.1.0**  
**Date de cadrage : 2026-12-04**  
**Projet : Les Amis du NDJOCKA**  
**Dépôt : `tawounfouet/prototype-ndjocka`**  
**Références :** documents `25`, `27`, `28`, `29`, `30` et `31` dans `docs/`.  
**Portée :** interface React du domaine Prêts, adaptateurs de lecture, formulaires, projections, sécurité, tests unitaires/composants/E2E, recette, CI et jalons Go/No-Go.

> **Convention documentaire :** `OBSERVÉ` = présent dans le code ou la source ; `PROPOSÉ` = conception à réaliser ; `PENDING` = règle non arbitrée ; `VALIDATED` = décision formelle tracée. Les exemples de code et de données sont illustratifs, pas une preuve d'implémentation.

## 0. Résultat à atteindre et état de départ

### 0.1 Objectif

Livrer, par étapes indépendamment vérifiables, un module Prêts dans lequel un administrateur authentifié peut rechercher un **membre réel** par son `member_ref`, consulter des prêts réellement publiés et, après validation des règles métier, instruire une demande, décider de son octroi, enregistrer le décaissement, affecter des remboursements à **un prêt précis** et visualiser les intérêts calculés séparément des encaissements.

**Première valeur livrable sans risque financier :** connexion + liste des **23 membres** existant dans Supabase + UI de prêts réels en **lecture seule**, avec état vide explicite tant que les tables financières n'existent pas ou ne contiennent aucun prêt publié. Ne pas inventer une liste de prêts à partir de membres, ni afficher les prêts fictifs sous une bannière « données réelles ».

### 0.2 État OBSERVÉ au 04/12/2026

| Composant | État observé | Conséquence |
| --- | --- | --- |
| `src/features/loans/LoansModule.jsx` | Composant monolithique d'environ **1 078 lignes**, combinant détail, projection et assistant en 3 étapes | À découper sans régression de design |
| `loansList` | Tableau local préchargé avec 3 prêts fictifs `P-001`, `P-002`, `P-003` | Ne reflète pas le backend |
| `selectedMemberId` | Initialisé à `members[0]?.id || 'M-001'` ; `selectedMember` utilise aussi un fallback sur le premier membre | Risque de sélectionner un bénéficiaire sans geste explicite |
| `handleRegisterLoan` | Ajoute `P-00N` en mémoire et appelle `onCreateLoan` | Pas de persistance ni d'accusé serveur |
| `src/app/model/usePrototypeData.js` | `SAMPLE_MEMBERS`, opérations et KPIs de démonstration en `useState` | Les données fictives ne doivent pas contaminer les vraies écritures |
| `src/features/loans/lib/loanCalculations.ts` | `buildLoanSchedule` utilise `amount * rate / 100` constant chaque mois | Ne reflète pas la règle Excel sur le capital restant après remboursements |
| Assistant UI | Étape 1 Membre ; étape 2 Détails ; étape 3 Récapitulatif ; sélecteur d'horizon 1 à 12 mois | Parcours à conserver, sens de la durée à arbitrer |
| `src/features/members/MembersImportedDirectory.jsx` sur `feat/supabase-auth-shadcn` | Lecture réelle de `ndjocka_members` et filtre de recherche, réservée à l'administration via RLS | Première source à factoriser pour Prêts |
| `src/auth/AuthProvider.jsx` sur cette branche | `getUser` + contrôle du rôle `ndjocka_access` | À réutiliser ; le client ne décide jamais seul des permissions |
| Supabase `ndjocka-supabase` | `ndjocka_access` et `ndjocka_members`, **23 fiches membres** ; aucune table métier de prêts | La consultation des prêts doit gérer l'absence de table, sans erreur masquée |
| Historique du classeur | **43 prêts**, **39 remboursements**, **15 emprunteurs**, **13 ouverts**, **30 soldés** (source non certifiée) | Aucune publication en base avant rapprochement et décisions |
| `docs/30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` | Conception SQL contenant un `RAISE EXCEPTION` volontaire | **Ne pas supprimer le verrou dans la base réelle pour tester le frontend** |

**État des branches :** les documents 28-31 sont sur `main` ; l'authentification Supabase et l'annuaire React sont dans la **PR #5 encore en brouillon** sur `feat/supabase-auth-shadcn` à la date de cette vérification. La conception doit tenir compte de cette divergence et choisir une base de travail sans écraser les travaux de la PR #5.

### 0.3 Objectifs et non-objectifs

**Dans le périmètre :** recherche de membres, liste et détail des prêts, projection indicative, état des demandes, remboursement lié au prêt, contrats de données, politique d'erreur, traces de preuve, permissions, tests et observabilité.

**Hors périmètre de la première vertical slice :** import réel des 43 prêts, écriture de transactions, compte personnel d'un membre réel, garantie automatiquement approuvée, calcul comptable certifié d'intérêts, réécriture des KPIs, paiement en ligne, documents sensibles publics, envoi d'e-mail, attribution de droits depuis le frontend.

## 1. Invariants et frontières de sécurité

1. **Membre métier != utilisateur Auth.** `ndjocka_members.member_ref` identifie le bénéficiaire ; `auth.users.id` identifie l'acteur et son habilitation. Aucun lien par nom ou e-mail non vérifié.
2. **Prêt fictif != prêt réel.** Les trois prêts historiques `P-001` / `P-002` / `P-003` restent dans le mode **Maquette fictive** exclusivement.
3. **Prêt réel != demande.** Une demande enregistrée ou approuvée n'est pas automatiquement un prêt décaissé ni une opération de caisse.
4. **Remboursement -> prêt identifié.** Chaque principal remboursé doit viser un `loan_id` réel, pas une simple fiche de membre.
5. **Intérêt calculé != intérêt reçu.** La projection n'augmente jamais un KPI de trésorerie.
6. **Aucune écriture du navigateur** tant qu'un service transactionnel, ses politiques RLS et les décisions métier n'ont pas été approuvés.
7. **RLS et GRANT côté base** sont la sécurité, pas le masquage d'un bouton React.
8. **Identité / habilitation réévaluées** avant chaque commande sensible. Un utilisateur suspendu doit perdre l'accès à une nouvelle opération, même si son interface était ouverte.
9. **Montants en représentation exacte.** API transporte des nombres décimaux sous forme de chaînes ou des montants en centimes contrôlés ; pas de décision financière sur `Number` flottant de JavaScript.
10. **Pas de promesse de succès avant réponse serveur.** Les notifications « Prêt enregistré » et « Remboursement effectué » nécessitent une confirmation transactionnelle, un ID persistant et la preuve d'audit.
11. **Les 16 LOAN-DEC-01 à 16 restent PENDING.** Toute action de prêts réels est conditionnée aux gates des documents 28-31.
12. **L'environnement Preview n'est pas une base de recette isolée.** Il pointe actuellement vers `ndjocka-supabase` avec les véritables membres : pas d'écriture financière d'essai.

## 2. Décomposition technique cible

### 2.1 Vue d'architecture

```mermaid
flowchart TD
  A["Admin authentifié"] --> B["AuthProvider et habilitations"]
  B --> C["LoansFeature"]
  C --> D["LoanMembersStep"]
  C --> E["LoanList et LoanDetails"]
  C --> F["LoanDraftWizard"]
  C --> G["RepaymentForm (gate fermé)"]
  D --> H["membersRepository"]
  E --> I["loansRepository (lecture)"]
  F --> J["loanCommands (gate fermé)"]
  G --> J
  H --> K["Supabase JS / clé publishable"]
  I --> K
  J --> L["API / RPC transactionnelle autorisée - FUTUR"]
  K --> M["Supabase RLS / GRANT"]
  L --> M
  M --> N["ndjocka_members"]
  M --> O["ndjocka_loans / remboursements - NON MIGRÉS"]
```

Le diagramme décrit **la cible et le verrou courant**. Il n'atteste pas l'existence des tables ni de `loanCommands`.

### 2.2 Arborescence de fichiers proposée

```text
src/
  features/
    loans/
      LoansFeature.jsx                     # Contrôle des modes et composition
      components/
        LoansHeader.jsx
        LoanModeSelector.jsx               # Réel lecture seule / Maquette fictive
        LoanList.jsx
        LoanDetails.jsx
        LoanMemberPicker.jsx
        LoanDraftWizard.jsx                # Étapes 1, 2, 3
        LoanProjectionPanel.jsx
        LoanRepaymentForm.jsx              # Gate fermé jusqu'aux validations
        LoanStatusBadge.jsx
        LoanAuditTimeline.jsx
        LoanEmptyState.jsx
        LoanErrorState.jsx
      hooks/
        useLoanMembers.js
        useLoansQuery.js
        useLoanDetails.js
        useLoanDraft.js
      api/
        membersRepository.js
        loansRepository.js
        loanCommands.js                    # Stub qui REFUSE tant que NO-GO
      domain/
        loan.types.ts
        loan.mapper.ts
        loan.validation.ts
        loan.interest.ts                    # Comparatif source, NON comptable
        loan.errors.ts
      fixtures/
        loans.synthetic.ts                 # 0 donnée personnelle réelle
      tests/
        loan.mapper.test.ts
        loan.interest.test.ts
        loan.validation.test.ts
        loanPermissions.test.ts
  test/
    e2e/
      auth.spec.ts
      loans.readonly.spec.ts
      loans.wizard.spec.ts
      loans.permissions.spec.ts
      loans.responsiveness.spec.ts
      loans.transactions.spec.ts           # Test isolé, gate fermé
playwright.config.ts
```

**Migration incrémentale :** préserver `LoansModule.jsx` comme maquette temporaire, puis extraire composant par composant. Éviter de déplacer 1 078 lignes et de changer la logique financière dans une seule PR. Le nommage exact peut être adapté aux conventions de l'équipe.

### 2.3 Contrats de domaine (PROPOSÉS, non implémentés)

| Type logique | Champs minimum | Remarque |
| --- | --- | --- |
| `MemberOption` | `memberRef`, `displayName`, `associationFunction?` | Données nécessaires seulement ; pas d'adresse/garant dans un sélecteur |
| `LoanSummary` | `id`, `sourceRef?`, `memberRef`, `principalInitialDecimal`, `principalRepaidDecimal`, `outstandingDecimal`, `status`, `grantedOn?`, `sourceStatus?` | Les agrégats doivent être issus de données autorisées et rapprochées |
| `LoanDetails` | `loan`, `principalRepayments[]`, `interestAccruals[]`, `interestReceipts[]`, `events[]` | Les enfants ne sont pas joints automatiquement en dehors de la RLS |
| `LoanDraftInput` | `memberRef`, `requestedAmountDecimal`, `purpose?`, `date?`, `projectionHorizonMonths?` | Distinguer horizon de simulation et durée contractuelle |
| `LoanCommandResult` | `id`, `status`, `reference`, `version?`, `committedAt` | Succès uniquement après commit serveur |
| `LoanError` | `kind`, `message`, `retryable`, `fieldErrors?` | Types d'erreur neutres, aucun secret SQL en UI |
| `LoanProjectionRow` | `monthKey`, `principalBefore`, `principalRepaid`, `principalAfter`, `interestCalculated`, `ruleVersion`, `hypothetical` | Ne pas confondre projection et écritures comptables |

**Dictionnaire de clés :** les membres sont `M001-26` à `M023-26`, la source des prêts est de la forme `P001-26` et le UUID SQL reste la clé technique de l'enregistrement. Ne jamais convertir `P001-26` en `P-001` ou en indice de tableau.

## 3. Contrats de données et adaptateurs Supabase

### 3.1 Lecture des membres - VSL-01

Le composant de sélection de membres doit réutiliser la logique de consultation de `ndjocka_members` déjà présente dans `MembersImportedDirectory.jsx`, en extrayant un **service commun** plutôt qu'en créant un deuxième état source autonome.

Projection de colonnes proposée :

```js
// Exemple de contrat, pas un fichier créé par ce document.
const MEMBER_SELECTOR_COLUMNS =
  'member_ref,first_name,last_name,association_function';

async function listEligibleCandidatesForReview(supabase) {
  // Le nom de la fonction ne préjuge PAS de l'éligibilité métier.
  const { data, error } = await supabase
    .from('ndjocka_members')
    .select(MEMBER_SELECTOR_COLUMNS)
    .order('member_ref', { ascending: true })
    .limit(500);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    memberRef: row.member_ref,
    displayName: [row.first_name, row.last_name].filter(Boolean).join(' ')
      || 'Identité à compléter',
    associationFunction: row.association_function ?? null
  }));
}
```

**Condition de sécurité :** la table `ndjocka_members` est protégée par RLS ; les administrateurs actifs peuvent lire, les membres simples n'ont pas accès au répertoire complet. L'interface sélectionne un candidat **à instruire**, pas un emprunteur éligible par défaut.

**États requis :** `loading`, `ready`, `empty`, `network_error`, `permission_denied`, `retrying` et `cancelled`. Ne jamais déclencher une sélection automatique du premier membre en cas de recherche vide, changement de rôle ou disparition de la fiche.

**Risque de confidentialité :** ne charger ni téléphone, ni e-mail, ni adresse dans le sélecteur si le parcours ne les requiert pas. Les traces navigateur, captures de test et rapports CI doivent utiliser des données synthétiques.

### 3.2 Lecture des prêts - VSL-02

La table `public.ndjocka_loans` **n'existe pas encore** dans l'environnement réel. Le comportement correct dépend du contexte :

| Contexte | Comportement |
| --- | --- |
| Mode « Maquette fictive » | Afficher les 3 prêts synthétiques avec bannière explicite, sans écriture |
| Mode « Réel - lecture seule », table absente | État **Module Prêts non activé** ; aucune liste fictive, aucune mutation |
| Mode « Réel - lecture seule », table présente mais 0 prêt | État **Aucun prêt publié** ; ne pas créer un prêt fictif |
| Mode « Réel - lecture seule », droits insuffisants | État **Accès non autorisé** ; pas de retry silencieux |
| Mode « Réel - lecture seule », réseau indisponible | État **Chargement impossible**, bouton Réessayer |
| Mode « Réel - lecture seule », résultat > 0 | Liste paginée, tri daté, recherche par membre et référence, fiches protégées |
| Rôle `member` | Aucun accès à l'annuaire collectif ni aux prêts d'autrui, tant que lien d'identité non approuvé |

**Ne pas traiter toute erreur PostgREST comme un ensemble vide.** Une table absente, une RLS refusant l'accès, une déconnexion et une panne réseau sont des situations distinctes.

Contrat de lecture proposé :

```ts
type LoanListQuery = {
  memberRef?: string;
  sourceRef?: string;
  status?: 'active' | 'settled' | 'overdue' | 'disputed';
  page: number;
  pageSize: number; // borne côté service
};

type LoanListResult = {
  items: LoanSummary[];
  total: number;
  source: 'supabase';
  readOnly: true;
};

// Aucun prêt n'est créé par listLoans.
// Une recherche qui retourne 0 ligne est distincte d'une erreur réseau/RLS.
async function listLoans(query: LoanListQuery): Promise<LoanListResult>;
```

**Pagination :** limites explicites, tri stable et traitement des changements de filtre sans afficher des données d'une requête précédente. Ne pas charger toutes les lignes de prêts puis filtrer uniquement en mémoire si l'annuaire grandit.

**Agrégats :** tant que les règles LOAN-DEC-13 / DEC-004 et la reprise historique ne sont pas validées, montrer `à définir` ou `non certifié`, plutôt que recalculer une « somme remboursée » avec les faux indicateurs du dashboard.

### 3.3 Lecture des détails - VSL-02

- Afficher la référence métier source et l'UUID technique seulement si nécessaire.
- Rendre visible la séparation `principal initial` / `principal remboursé` / `principal restant` / `intérêt calculé` / `intérêt encaissé`.
- Chaque remboursement doit rester lié à `loan_id`, puis être affiché dans l'historique du bon prêt.
- Les intérêts mensuels affichent leur règle/version et leur nature **calculée**, jamais `payée` par implication.
- `P002-26`, si une future reprise est autorisée avec réserve, doit afficher le drapeau d'anomalie `HIST-001` et la décision associée, pas un faux solde certifié.
- Un prêt absent ou refusé côté serveur doit conduire à un écran d'erreur/sans accès, jamais au premier prêt de la liste.
- Aucun détail fictif ne doit servir de fallback d'un appel réel en échec.

### 3.4 Contrats d'écriture - VSL-03/VSL-04 (GATES FERMÉS)

L'API cible différencie `createDraft`, `submitDraft`, `approveRequest`, `recordDisbursement`, `recordPrincipalRepayment` et `recordInterestReceipt`. Le plan du document 28 reste la source de ces commandes.

**Pour l'instant :**

```ts
// Pseudocode contractuel, à ne pas brancher sur la base de membres réels.
async function recordPrincipalRepayment(): Promise<never> {
  throw {
    kind: 'FEATURE_NOT_APPROVED',
    message: 'Écritures de prêt indisponibles en attendant validation métier.'
  };
}
```

Une fois approuvées, ces commandes seront exécutées par **une transaction serveur** avec vérification d'habilitation fraîche, contrôle de solde, contrainte d'idempotence, journal d'audit et protection contre la concurrence. La désactivation de l'UI n'est **pas** un substitut à des permissions SQL fermées.

## 4. Flux UX détaillés

### 4.1 Entrée dans le module et choix de mode

- Entrée via menu latéral `Prêts` ou bouton `Nouveau prêt`.
- Présenter clairement `Annuaire réel - consultation` versus `Maquette fictive`.
- Par défaut après authentification administrateur, préférer la **consultation réelle en lecture seule** ; il est permis d'afficher « Module non activé » en cas d'absence de tables.
- Si l'administrateur choisit « Maquette fictive », bannière persistante et visuellement contrastée ; les boutons qui simulent un enregistrement sont nommés « Simuler », pas « Enregistrer un prêt réel ».
- Le passage d'un mode à l'autre efface les sélections courantes qui pourraient provoquer une opération sur le mauvais membre.
- Ne pas persister une liste financière synthétique dans les tables réelles.

### 4.2 Étape 1 - Sélection du membre

**Conserver FB-016 et FB-019 :** l'action « Nouveau prêt » ouvre directement l'étape 1 ; le parcours comporte trois étapes navigables.

- Zone de recherche accessible par **nom ou référence** `Mxxx-26`.
- Résultat avec nom disponible, identifiant stable et éventuel statut **à qualifier**.
- Aucune présélection, ni via `members[0]` ni via un fallback `|| members[0]`.
- Vérification du `member_ref` côté serveur avant la création future d'un brouillon.
- Si la fiche est incomplète, afficher « Informations à vérifier », pas « non éligible » sans règle validée.
- Si la recherche retourne zéro résultat, montrer un état vide et ne pas autoriser `Suivant`.
- Toute différence entre membre sélectionné et membre du prêt en cours interrompt la saisie et exige une confirmation de changement.

### 4.3 Étape 2 - Détails et simulation

Champs existants à conserver : montant, taux mensuel, date, horizon de projection. Champs candidats **PENDING** : motif, échéance contractuelle, garant et pièces de décision.

| Champ | Comportement souhaité | Décision associée |
| --- | --- | --- |
| Montant | Valider strictement décimales, strictement > 0, limites non inventées | LOAN-DEC-01 |
| Taux | Afficher explicitement « hypothèse / règle Excel indicative » tant que 5 % non validé | LOAN-DEC-03 |
| Date | Contrôle d'une vraie date calendrier ISO, pas texte libre `26 nov. 2026` sans parsing fiable | LOAN-DEC-04 |
| Projection | Sélecteur `1..12` **mois d'affichage**, sans en déduire une durée contractuelle | LOAN-DEC-02 / DEC-012 |
| Garant | Saisie désactivée / `à définir` jusqu'à décision des plafonds et preuves | LOAN-DEC-08 |
| Échéance contractuelle | Distincte de l'horizon de projection, `non définie` si absente | LOAN-DEC-02 |
| Motif et pièces | Pas de preuve réelle obligatoire avant validation d'une liste formelle | LOAN-DEC-11 |

**Moteur de simulation :**

- L'ancienne fonction `buildLoanSchedule` calcule un intérêt constant sur le capital initial et reste une **démo isolée**.
- Le moteur candidat doit pouvoir prendre un capital initial, une liste de remboursements datés, un taux versionné, un mois observé et produire le **capital restant après remboursements du mois**, puis un intérêt de référence.
- Exemple synthétique du document 29 : capital 1 000 €, remboursement de principal 400 € dans le mois, intérêt **30 €** à 5 % ; remboursement intégral : **0 €** pour le mois du remboursement.
- Le mois d'octroi, les arrondis et les dates de valeur restent **LOAN-DEC-01 / 03 / 04 PENDING**. Le résultat doit porter `hypothetical=true` et `ruleVersion='excel-reference-draft'` ou équivalent non contractuel.
- Ne jamais alimenter `ndjocka_loan_interest_receipts` ni le KPI « intérêts encaissés » depuis une projection.

### 4.4 Étape 3 - Récapitulatif et décision

Le récapitulatif affiche `member_ref`, nom disponible, montant, taux hypothétique, dates saisies, horizon de projection, avertissements d'éligibilité et **état de la décision**.

**Tant que le backend métier n'est pas validé :**

- Bouton `Enregistrer le prêt` désactivé en mode réel ou remplacé par `Prévisualiser / Télécharger le récapitulatif` (sans envoi externe).
- Bannière visible « Demande non soumise, données non enregistrées ».
- Aucun statut `Prêt actif`, aucune opération de caisse et aucun KPI réel déclenché.
- En mode maquette seulement, l'ancien `handleRegisterLoan` peut créer une **simulation locale**, explicitement non persistée.

**Après décision LOAN-DEC-06/07/08/11/15 et ouverture du gate :** `Enregistrer brouillon`, puis `Soumettre`, puis `Approuver / Refuser` via acteurs distincts selon les délégations confirmées. Un accord n'est pas un décaissement.

### 4.5 Enregistrer un remboursement (conditionnel)

- Sélectionner le **prêt réel** avec sa référence, son emprunteur et son principal restant ; pas uniquement un nom.
- Exiger montant, date, type de composante (principal / intérêt encaissé / pénalité selon décision) et preuve si requise.
- Désactiver les actions sur prêts clos ou en litige selon décisions.
- La commande future protège contre paiement > solde, double clic, retry réseau, concurrence et session révoquée.
- L'écran ne revendique le succès qu'après `LoanCommandResult` retourné par le serveur ; recharger le détail ensuite.
- Si la requête est ambiguë (timeout après écriture), rechercher par clé d'idempotence avant de présenter un échec ou relancer.
- Sans gate, afficher un état `Remboursement non activé` et ne faire aucune écriture.

### 4.6 États utilisateur et accessibilité

| État | Affichage | Interaction |
| --- | --- | --- |
| `loading` | Squelette ou texte annonçant le chargement | Boutons financiers indisponibles |
| `empty` | Message explicite + contexte de recherche | Rafraîchir / ajuster le filtre |
| `not_configured` | « Module non activé » si absence de schéma/feature gate | Aucune écriture |
| `permission_denied` | Accès refusé, sans détails confidentiels | Retour / reconnexion |
| `network_error` | Échec de connexion, action Réessayer | Ne jamais basculer en données démo sans indication |
| `validation_error` | Erreurs par champ via `aria-describedby` | Corriger avant étape suivante |
| `conflict` | « Le prêt a changé, rechargez sa situation » | Ne jamais rejouer un remboursement aveuglément |
| `saving` | Bouton désactivé, progression accessible `aria-live` | Une seule commande en cours |
| `saved` | Numéro serveur et référence de confirmation | Recharger les données serveur |
| `read_only` | Badge visible « Consultation uniquement » | Mutations désactivées et verrouillées côté API |
| `pending_approval` | Étape d'approbation et responsable à confirmer | Aucun décaissement implicite |
| `unauthorized` | Revenir à la connexion ou à la page d'accès refusé | Aucun affichage de données sensibles |

Navigation clavier complète, focus visible, contrastes or/noir suffisants, libellés accessibles, groupes radio natifs ou sémantiquement équivalents, erreurs annoncées aux lecteurs d'écran. Préserver la présentation mobile du POC, sans débordement horizontal.

## 5. Stratégie de livraison par vertical slices

| Slice | But | Principaux travaux | Critère de sortie | Statut |
| --- | --- | --- | --- | --- |
| **VSL-00** | Tests de non-régression de la maquette | Captures, smoke Safari/WebKit, auth gate, traces JS | Aucun écran blanc ni régression du parcours à 3 étapes | PROPOSÉ |
| **VSL-01** | **Sélection des 23 membres réels** | Adapter `membersRepository`, `useLoanMembers` et picker | 23 refs consultables par admin, 0 présélection, 0 écriture | PROPOSÉ - premier développement |
| **VSL-02** | Prêts réels **en lecture seule** | Service prêts, liste, détail, états `not_configured`/`empty`/`error`, pagination | Ne montre aucun prêt fictif sous mode réel ; RLS vérifiée | PROPOSÉ |
| **VSL-03** | Simulateur recalibré | Fonction pure sur capital restant, fixtures synthétiques, étiquette provisoire | Cas CALC-001 à CALC-010 reproduits sans encaissement | PROPOSÉ - pas comptable |
| **VSL-04** | Demandes et brouillons | Validation métier, workflow et commandes transactionnelles | Un brouillon persiste, aucune approbation/décaissement implicite | **BLOCKED** |
| **VSL-05** | Décaissements et remboursements | Transactions, idempotence, contrôles et audit | Rechargement, doublon, concurrence, droits : tous testés | **BLOCKED** |
| **VSL-06** | Historique réel et vues agrégées | Reprise signée de 43/39, rapprochement, badges d'anomalie, KPI | IMP-001..026 et HIST-001 traités formellement | **BLOCKED** |
| **VSL-07** | Accès membre à ses propres prêts | Table de liaison identité-membre vérifiée, RLS par personne | Aucun accès BOLA/IDOR aux prêts d'autrui | **BLOCKED** |
| **VSL-08** | Release de production | Safari réel, audit, sauvegarde, signatures | Go/No-Go explicite, test de restauration | **BLOCKED** |

**Définition de « vertical slice » dans ce plan :** une fonctionnalité livrée de bout en bout avec UI, service/adaptateur, droits vérifiés, états d'erreur et tests. La présence d'un composant React sans backend ou permission ne suffit pas.

### 5.1 Découpage en PRs de taille révisable

- `PR-LOANS-01` : factorisation de la recherche membres + picker réel, sans mutation SQL.
- `PR-LOANS-02` : écran de consultation/état non activé, adaptateur lecture et tests d'accès.
- `PR-LOANS-03` : simulateur financier pur et tests sur remboursements, sans stockage réel.
- `PR-LOANS-04` : migrations revue RLS **en recette isolée**, jeu synthétique, tests DB.
- `PR-LOANS-05` : commande « brouillon » et workflow, **après** validation métier.
- `PR-LOANS-06` : remboursements et caisse transactionnels, **après** autorisation.
- `PR-LOANS-07` : reprise historique validée, réconciliation et recette.
- `PR-LOANS-08` : reporting, accès membre et Gate de production.

La PR #5 actuelle étant ouverte en brouillon, une branche d'implémentation doit être basée sur son travail d'auth/annuaire **ou** attendre sa fusion et se rebaser proprement, afin d'éviter de perdre les changements déjà réalisés. Ne pas fusionner automatiquement la PR #5 sans recette d'authentification.

## 6. Pyramide de tests et invariants

### 6.1 Tests unitaires (Vitest)

| ID | Sujet | Attendu |
| --- | --- | --- |
| `UT-LOAN-001` | Mapping `Mxxx-26` -> `MemberOption` | ID stable, nom manquant conservé sans invention |
| `UT-LOAN-002` | Recherche insensible à la casse/accents si retenu | Aucune association par similarité comme vérité métier |
| `UT-LOAN-003` | Aucun membre sélectionné initialement | `selectedMemberRef === null` |
| `UT-LOAN-004` | Montant valide, zéro, négatif, vide, ambigu | Rejeter sans transformer `'12foo'` en `12` |
| `UT-LOAN-005` | Dates civiles invalides ou locales ambiguës | Refuser et conserver `YYYY-MM-DD` |
| `UT-LOAN-006` | Taux `0.05` fraction vs `5` pourcentage | Aucune conversion implicite non documentée |
| `UT-LOAN-007` | Projeté 1 000 € / 5 % / 0 paiement | 50 € indicatifs mensuels si règle source applicable |
| `UT-LOAN-008` | Paiement de 400 € dans le mois | Capital 600 €, intérêt 30 € |
| `UT-LOAN-009` | Paiement de 400 € puis 100 € le même mois | Capital 500 €, intérêt 25 € |
| `UT-LOAN-010` | Remboursement intégral le mois M | Intérêt indicatif de M = 0 € |
| `UT-LOAN-011` | Trop-perçu de `0,13 €` de HIST-001 | Anomalie tracée, pas d'arrondi masquant l'excédent |
| `UT-LOAN-012` | 12 options du sélecteur | 1 à 12 inclus ; horizon UI != terme contractuel |
| `UT-LOAN-013` | Erreur table absente / 403 / réseau | États UX distincts, pas de prêt fictif substitué |
| `UT-LOAN-014` | Chargement concurrent suite à une recherche | La réponse obsolète ne remplace pas la récente |
| `UT-LOAN-015` | Mode démo -> mode réel | Membres et prêts fictifs retirés du modèle courant |
| `UT-LOAN-016` | Erreur après timeout d'une commande future | Contrôle d'idempotence avant tout retry |

**Note :** `loanCalculations.ts` existant doit être conservé comme calcul de démonstration ou remplacé par un modèle versionné ; ne pas renommer une projection constante en « intérêts officiels ».

### 6.2 Tests de composants React (proposés)

- Utiliser `@testing-library/react` et `@testing-library/user-event`, **à installer seulement lors de l'implémentation**, avec version épinglée et lockfile committé.
- Tester le picker `combobox/listbox`, absence de présélection, validation, focus, états vide/erreur, navigation arrière, passage de mode, désactivation financière.
- Ne pas accéder à la DB réelle dans les tests composants ; injecter un adaptateur de repository simulé.
- Tester les messages au lecteur d'écran (`role=alert`, `aria-live`), les textes et les états des boutons, pas des classes CSS comme assertion principale.

### 6.3 Tests d'intégration API + RLS en environnement isolé

| ID | Identité / action | Attendu |
| --- | --- | --- |
| `RLS-LOAN-01` | `anon` lit la table des membres | 0 accès |
| `RLS-LOAN-02` | `admin active` lit `ndjocka_members` | Membres synthétiques autorisés |
| `RLS-LOAN-03` | `member active` lit l'annuaire complet | 0 ligne/permission refusée |
| `RLS-LOAN-04` | `admin active` lit prêts et remboursements | Uniquement les objets permis par la politique |
| `RLS-LOAN-05` | `member active` lit un prêt d'autrui | 0 ligne/403 suivant la politique |
| `RLS-LOAN-06` | `pending/suspended` tente une lecture | Aucun accès |
| `RLS-LOAN-07` | Tous les rôles clients tentent INSERT/UPDATE/DELETE | Interdit tant que gate fermé |
| `RLS-LOAN-08` | `auth.users` sans ligne d'habilitation | Refus |
| `RLS-LOAN-09` | Admin suspendu entre affichage et commande | Commande refusée côté serveur |
| `RLS-LOAN-10` | Accès direct par UUID deviné | Pas de BOLA/IDOR |
| `RLS-LOAN-11` | Service import tente lecture staging avec clé publique | Refus |
| `RLS-LOAN-12` | Deux remboursements concurrents sur même solde (futur) | Une transaction incompatible échoue, solde jamais négatif |
| `RLS-LOAN-13` | Même clé `idempotency_key` rejouée (futur) | Une seule mutation |
| `RLS-LOAN-14` | Révocation / expiration de session pendant la navigation | Fiche sensible non exposée sur nouvelle requête |

**Les tests RLS ne peuvent pas être remplacés par `route.fulfill()`, un mock JS ou la seule absence d'un bouton.** Les exécuter contre une instance de recette dédiée et des comptes/transactions synthétiques, en conditions proches d'un appel réellement authentifié.

## 7. Matrice E2E Playwright (scénarios fonctionnels)

### 7.1 Authentification et accès

| ID | Préconditions | Action navigateur | Assertion attendue | Phase |
| --- | --- | --- | --- | --- |
| `E2E-L01` | Visiteur sans session | Accéder à Prêts via URL / navigation | Page de connexion, aucun prêt visible | VSL-00 |
| `E2E-L02` | `admin active` | Se connecter, menu Prêts | Section affichée, identité/permission correcte | VSL-01 |
| `E2E-L03` | `member active` | Tenter accès admin Prêts | Refus, aucune fiche de tiers | VSL-01 |
| `E2E-L04` | `pending/suspended` | Connexion puis tentative de prêt | « Accès non attribué » ; aucun contournement | VSL-01 |
| `E2E-L05` | `admin active` | Déconnexion depuis Prêts | Reconnexion obligatoire, aucune donnée réapparue | VSL-01 |
| `E2E-L06` | `admin active` | Session devenue invalide | UI protégée, aucune réutilisation d'ancienne réponse | VSL-01 |

### 7.2 Membres réels, sélecteur et consultation

| ID | Action / état | Assertion attendue | Phase |
| --- | --- | --- | --- |
| `E2E-L07` | Ouvrir « Nouveau prêt » | Étape 1 immédiatement, sans sélection initiale | VSL-01 |
| `E2E-L08` | Rechercher `M001-26` sur fixture synthétique | Référence exacte et identité de fixture affichées | VSL-01 |
| `E2E-L09` | Rechercher un ID inexistant | État vide + `Suivant` indisponible | VSL-01 |
| `E2E-L10` | Fiche source sans nom complet | « Identité à compléter », pas de nom inventé | VSL-01 |
| `E2E-L11` | Retirer le rôle après chargement | Requête ultérieure refusée, pas de contenu supplémentaire | VSL-01 |
| `E2E-L12` | Passer de réel à démo, puis réel | Aucune référence `M-001` ou `P-001` dans la vue réelle | VSL-02 |
| `E2E-L13` | Tableau `ndjocka_loans` absent | « Module Prêts non activé », pas trois prêts fictifs | VSL-02 |
| `E2E-L14` | Table présente, zéro prêt publié | « Aucun prêt publié », ni panne ni faux montant | VSL-02 |
| `E2E-L15` | Liste de prêts synthétiques | Pagination, filtre par membre, statut et retour détail cohérents | VSL-02 |
| `E2E-L16` | Choisir un prêt, revenir liste | Le même `loan_id` est rechargé ; pas de fallback premier prêt | VSL-02 |
| `E2E-L17` | Couper le réseau / réponse erreur | Erreur visible + réessai, aucune substitution par données fictives | VSL-02 |
| `E2E-L18` | Deux requêtes de filtre concurrentes | Les résultats de la dernière requête sont conservés | VSL-02 |

### 7.3 Formulaire en trois étapes et calculs

| ID | Parcours | Assertion attendue | Phase |
| --- | --- | --- | --- |
| `E2E-L19` | Membre sélectionné -> Détails -> Récapitulatif | Exactement trois étapes, navigation retour sans perte de la saisie | VSL-01/VSL-03 |
| `E2E-L20` | Montant vide, zéro, négatif ou non numérique | Erreur par champ ; pas d'enregistrement | VSL-03 |
| `E2E-L21` | Choisir un horizon entre 1 et 12 | Toutes les 12 valeurs accessibles, libellés lisibles | VSL-03 |
| `E2E-L22` | 1 000 € / 5 % / remboursement 400 € | Simulation : 600 € de capital, 30 € d'intérêt du mois | VSL-03 |
| `E2E-L23` | Remboursement intégral dans le mois | Simulation : capital 0 €, intérêt 0 € | VSL-03 |
| `E2E-L24` | Mode réel et règles PENDING | Bouton mutation désactivé ; avertissement non certifié visible | VSL-03 |
| `E2E-L25` | Mode démo : simuler un prêt | Notification explicite « simulation non persistée » | VSL-00/VSL-03 |
| `E2E-L26` | Rafraîchir après simulation | Aucune prétention de persistance d'un prêt réel | VSL-00 |

### 7.4 Opérations futures, uniquement avec gate ouvert

| ID | Scénario | Assertion attendue | Phase |
| --- | --- | --- | --- |
| `E2E-L27` | Créer un brouillon autorisé | Identifiant serveur persistant après rechargement, pas de décaissement | VSL-04 |
| `E2E-L28` | Essayer approbation sans habilitation | 403/permission refusée, aucune décision fictive | VSL-04 |
| `E2E-L29` | Enregistrer un remboursement pour `loan_id` | Un seul mouvement de principal et solde recalculé | VSL-05 |
| `E2E-L30` | Double cliquer sur Enregistrer | Une mutation et un seul accusé de réception | VSL-05 |
| `E2E-L31` | Rejouer la même clé d'idempotence | Un seul mouvement en base | VSL-05 |
| `E2E-L32` | Deux remboursements concurrents dépassant le solde | Une transaction refusée, aucune dette négative | VSL-05 |
| `E2E-L33` | Payer un prêt totalement soldé | Refus, pas de nouvelle écriture | VSL-05 |
| `E2E-L34` | Afficher intérêt calculé non encaissé | Entrée de caisse inchangée | VSL-05 |
| `E2E-L35` | Historique `P002-26` importé sous réserve validée | Badge d'écart 0,13 €, pas de correction tacite | VSL-06 |
| `E2E-L36` | Publier un lot historique autorisé puis le rejouer | 43/39 attendus uniquement si lot validé, pas de duplication | VSL-06 |

**Les cas L27-L36 sont des scénarios futurs, non exécutables contre `ndjocka-supabase` aujourd'hui.** Ils doivent être marqués `SKIPPED / BLOCKED_BY_GATE`, et non « réussis » tant que les services et tables ne sont pas activés dans une recette autorisée.

### 7.5 Responsive, navigateurs et accessibilité

| ID | Environnement | Assertions |
| --- | --- | --- |
| `E2E-L37` | Chromium desktop 1440 × 900 | Sidebar, liste, détails et bouton Nouveau prêt visibles, aucune erreur JS |
| `E2E-L38` | Chromium mobile 390 × 844 | Menu tiroir, scroll, wizard, aucun débordement horizontal |
| `E2E-L39` | WebKit mobile simulé | Navigation, sélection, clavier virtuel, champs et étapes utilisables |
| `E2E-L40` | Firefox desktop | Formulaires, états, navigation et recherche cohérents |
| `E2E-L41` | Navigation au clavier | Tous les contrôles atteignables avec focus visible, pas de piège |
| `E2E-L42` | Lecteur d'écran / sémantique | Labels, `aria-live`, titres, alertes et ordre des tabulations vérifiés |
| `E2E-L43` | Réduction du mouvement / zoom 200 % | Aucune information ou action perdue |
| `E2E-L44` | Safari **réel** sur iPhone | Validation humaine ou parc d'appareils réels ; test WebKit simulé non suffisant |

Les anciens incidents d'écran blanc sur mobile justifient un smoke test d'initialisation avec surveillance de `pageerror` et captures. En cas d'échec, joindre une trace redigée sans PII ni token.

## 8. Configuration Playwright et isolement des tests

### 8.1 Dépendances à ajouter lors de l'implémentation

L'application utilise **Vitest** mais ne dispose pas encore d'une suite Playwright versionnée dans son `package.json`. Ajouter `@playwright/test` lors de la PR d'implémentation et enregistrer `package-lock.json`. Installer les navigateurs nécessaires via la commande Playwright correspondant à la version retenue.

Commandes de travail **proposées, non exécutées** :

```bash
npm install --save-dev --save-exact @playwright/test
npx playwright install chromium firefox webkit
npx playwright test
npx playwright show-report
```

Référence technique de configuration : documentation officielle [Playwright Projects](https://playwright.dev/docs/test-projects), [Authentication](https://playwright.dev/docs/auth) et [Configuration](https://playwright.dev/docs/test-configuration).

### 8.2 Exemple de `playwright.config.ts` à adapter

```ts
// EXEMPLE DOCUMENTAIRE - pas encore ajouté au dépôt.
import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';

export default defineConfig({
  testDir: './src/test/e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 13'] } }
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run dev -- --host 127.0.0.1',
        url: 'http://127.0.0.1:5173',
        reuseExistingServer: !process.env.CI
      }
});
```

Cette configuration n'emploie aucune clé Supabase privilégiée et ne pointe pas implicitement vers un site de production.

### 8.3 Auth des tests et secrets

- Créer les comptes de **recette isolée** via un mécanisme d'administration de test fiable ; ne pas utiliser les comptes de membres réels ou la base Preview actuelle.
- Les snapshots et `storageState` d'authentification peuvent contenir des **tokens sensibles**. Les stocker sous un répertoire ignoré par Git, ne pas les uploader comme artefacts publics et les expirer/détruire après exécution.
- Les rôles à couvrir : `anon`, `admin_active`, `member_active`, `pending`, `suspended`, et si nécessaire un approbateur distinct.
- Une page qui masque un bouton n'a pas prouvé un refus serveur. Utiliser des requêtes RLS réelles dans des tests d'intégration isolés.
- Les tests E2E avec `page.route` et fixtures ne prouvent que le comportement UI, **pas** la politique de sécurité ni la bonne exécution de PostgreSQL.
- Les journaux, captures, traces et vidéos doivent être **anonymisés**, à rétention limitée, et ne jamais contenir les valeurs de mots de passe, clés ou données personnelles.

### 8.4 Exemple E2E smoke UI sans backend financier

```ts
// Exemple conceptuel - à activer après intégration du nouveau LoansFeature.
// Le fixture authAdminTest représente une session administrateur SYNTHÉTIQUE
// créée dans une recette isolée, pas dans la base NDJOCKA actuelle.
import { test, expect } from '@playwright/test';

test('nouveau prêt ouvre l étape membre sans sélection automatique', async ({ page }) => {
  // Setup de session admin dans un fixture dédié à créer.
  await page.goto('/');
  await page.getByRole('button', { name: 'Nouveau prêt' }).click();
  await expect(page.getByRole('heading', { name: /Étape 1.*Sélection du membre/ }))
    .toBeVisible();

  await expect(page.getByRole('button', { name: 'Suivant' })).toBeDisabled();
  await expect(page.getByText('Données réelles, lecture seule')).toBeVisible();
});
```

Ce test est un **objectif d'acceptation**, pas un test vert ; adapter le rôle des boutons, leurs libellés et les fixtures aux composants effectivement livrés. L'absence de session admin dans un fixture rendra ce test inapplicable tel quel.

### 8.5 Tests de rafraîchissement et absence de données fictives en mode réel

```ts
// Pseudo-test : démontre le contrat de non-substitution, pas une mise en oeuvre.
test('un échec serveur ne révèle pas une liste de prêts de démonstration', async ({ page }) => {
  // Dans un test UI pur, simuler ici une indisponibilité du service de prêts.
  // Dans un test sécurité, interroger une instance Supabase de recette réelle.
  await page.goto('/');
  await page.getByRole('link', { name: 'Prêts' }).click();
  await expect(page.getByText('Chargement impossible')).toBeVisible();
  await expect(page.getByText('K. Martin')).toHaveCount(0);
});
```

## 9. CI/CD, artefacts et quality gates

### 9.1 Pipeline proposé

| Étape CI | Commande / contrôle | Échec bloquant si |
| --- | --- | --- |
| Lint | `npm run lint` | Erreur ESLint ou dette nouvelle non acceptée |
| Typage | `npm run typecheck` | Incompatibilité de contrat TS |
| Unitaires | `npm test` | Calcul ou mapping incorrect |
| Build | `npm run build` | Bundle impossible / clé privilégiée détectée |
| Playwright smoke | `npx playwright test --project=chromium` | Écran blanc, route protégée accessible, erreurs JS |
| Cross-browser | Firefox + WebKit + mobile | Formulaire inutilisable, débordement, focus bloqué |
| Sécurité RLS | Tests SQL/JWT de recette dédiée | Lecture d'autrui ou mutation non autorisée |
| Réconciliation | IMP-001..IMP-026 en dry-run | Écart silencieux, double import, source divergente |
| Revue financière | LOAN-DEC et PV Go/No-Go | Règles critiques ou habilitations non validées |

**Stratégie de branches :** CI sur PR, vérification ciblée de Preview, **pas** de pipeline E2E mutatif sur `ndjocka-supabase`. La Preview Vercel peut être utilisée pour tester la lecture à condition que l'exposition des données personnelles et les permissions soient correctement contrôlées.

### 9.2 Preuves à conserver

- SHA Git de la branche et commit de test.
- Version du navigateur et fenêtre mobile/desktop testée.
- Résultats Vitest et Playwright par projet.
- Contrôles de permission RLS par rôle.
- Preuve de `read_only` et du refus des écritures.
- Traces techniques expurgées et durée de rétention prévue.
- Références LOAN-DEC concernées et statuts `PENDING` / `VALIDATED`.
- Résultat Go/No-Go et décision datée (pas un simple état CI « green »).

## 10. Checklist d'acceptation de la première vertical slice

| ID | Condition de sortie de VSL-01/VSL-02 | État initial |
| --- | --- | --- |
| `AC-01` | Admin connecté via Supabase Auth confirmé | À vérifier en recette |
| `AC-02` | Recherche des 23 membres par identifiant exact | NON IMPLÉMENTÉ dans le module Prêts |
| `AC-03` | Aucun membre présélectionné | NON IMPLÉMENTÉ |
| `AC-04` | Consultation réelle clairement distinguée de la maquette | NON IMPLÉMENTÉ dans le module Prêts |
| `AC-05` | Les prêts fictifs restent absents de la vue réelle | NON IMPLÉMENTÉ |
| `AC-06` | Absence de table financière => message « module non activé » | NON IMPLÉMENTÉ |
| `AC-07` | Aucune mutation possible depuis l'UI réelle et refus SQL | À implémenter / confirmer |
| `AC-08` | Rôles membres, suspendus et sans rôle ne voient pas l'annuaire collectif | RLS existante pour membres ; intégration Prêts à tester |
| `AC-09` | Tous les états chargement, erreur, vide, non autorisé sont gérés | NON IMPLÉMENTÉ dans Prêts |
| `AC-10` | 1 à 12 mois proposés comme **horizon** | Présent en maquette, régression à tester |
| `AC-11` | Tests Chromium et mobile green, zéro écran blanc | À exécuter après implémentation |
| `AC-12` | Aucune donnée personnelle dans CI, logs ou capture publique | À auditer |
| `AC-13` | Navigation clavier, labels et focus des 3 étapes | À tester |
| `AC-14` | Aucune écriture de prêt, remboursement ou intérêt sur la base réelle | Condition impérative, à vérifier |
| `AC-15` | Compatibilité avec la PR Auth #5 | Revue / rebase nécessaire |
| `AC-16` | Aucun KPI réel fabriqué à partir des 3 prêts simulés | À vérifier |

**Définition de Done VSL-01/VSL-02 :** code fusionné après revue + tests UI + RLS vérifiés + preuve d'absence d'écriture, avec une expérience explicitement en lecture seule. La mise en service des prêts réels reste à gate fermé.

## 11. Décisions bloquantes, risques et Go/No-Go

### 11.1 Rattachement des decisions aux slices

| Décisions | Impact | Slice bloquée |
| --- | --- | --- |
| LOAN-DEC-01 / 03 / 04 / DEC-017 | Montants, taux, arrondis, dates de valeur | VSL-04 à VSL-06 |
| LOAN-DEC-02 / DEC-012 | Durée contractuelle vs projection 12 mois, seuil 6 mois | VSL-04 et reporting |
| LOAN-DEC-05 / DEC-011 | Imputation principal, intérêt, pénalité et caisse | VSL-05 |
| LOAN-DEC-06 / 07 / 08 / 11 / 15 | Rôles, éligibilité, garanties, pièces et décisions | VSL-04 / VSL-05 |
| LOAN-DEC-09 / 10 | Arrêté et écart HIST-001 | VSL-06 |
| LOAN-DEC-12 | Appariement des comptes Auth aux membres | VSL-07 |
| LOAN-DEC-13 / DEC-004 | KPI prêts et ratio non remboursé | VSL-06 / reporting |
| LOAN-DEC-14 | Écritures correctives, incidents et clôture | VSL-05 |
| LOAN-DEC-16 | Recette isolée, backup, rollback, Go | Tout test mutatif et la production |

### 11.2 Matrice de décision pour la release

| Gate | Go si | No-Go si |
| --- | --- | --- |
| **G-UI-01 - POC lecture seule** | VSL-01/02 + AC-01..16 vérifiés, aucun prêt réel créé | Fallback fictif, fail-open, fuite PII |
| **G-UI-02 - Banc de calcul** | CALC-001..010 reproductibles et hypothèses explicitement indiquées | Taux constant confondu avec comptabilisation réelle |
| **G-DB-01 - Recette SQL** | Scripts SQL revus, appliqués sur base de recette isolée, RLS testée | `RAISE EXCEPTION` supprimé sur la base réelle |
| **G-HIST-01 - Import** | IMP-001..026, HIST-001 résolue ou réserve formellement approuvée | Écarts non attribués, source pas gelée |
| **G-WRITE-01 - Nouvelles opérations** | LOAN-DEC requises validées, commandes atomiques et permissions testées | INSERT navigateur, approbation implicite ou test de concurrence absent |
| **G-PROD-01 - Publication** | Recette technique, métier, sécurité et sauvegarde signées | Tests verts seuls, sans validation financière |

### 11.3 Registre des risques

| Code | Risque | Mesure |
| --- | --- | --- |
| `RISK-UI-01` | Présélection du premier membre | `selectedMemberRef = null` à chaque nouveau dossier |
| `RISK-UI-02` | Données fictives cachées dans une vue réelle | Mode explicite et adaptateurs distincts |
| `RISK-SEC-01` | Frontend affiche le bon rôle mais RLS laisse lire un prêt | Tests SQL réels sur données synthétiques |
| `RISK-SEC-02` | Tokens ou membres réels dans traces Playwright | CI isolée, rétention limitée, artefacts protégés |
| `RISK-DB-01` | Suppression du verrou SQL 30 sur base réelle | Revue de migration, recette indépendante et approbation |
| `RISK-FIN-01` | Double encaissement / double clic | Idempotence + transaction serveur et test concurrence |
| `RISK-FIN-02` | Intérêts projetés traités comme encaissés | Agrégats distincts avec preuves |
| `RISK-HIST-01` | Trop-perçu de 0,13 € effacé | Drapeau HIST-001 et décision trésorerie |
| `RISK-OPS-01` | Déploiement d'une UI qui paraît fonctionnelle mais ne persiste pas | Badge `Démonstration / Lecture seule` et scénarios de rechargement |
| `RISK-OPS-02` | Fausse équivalence WebKit simulé = Safari réel iPhone | Recette sur appareil Apple en plus de Playwright |

## 12. Prochaines actions, backlog proposé et preuves

| Ordre | Action de développement / validation | Sortie attendue | Dépendance |
| --- | --- | --- | --- |
| **1** | Sécuriser la PR #5, confirmer session admin et lecture annuaire | Base Auth testée, pas de fuite | Connexion Supabase |
| **2** | Extraire `membersRepository` depuis l'annuaire existant | Un point de lecture `member_ref` centralisé | PR #5 |
| **3** | Extraire `LoanMemberPicker` et supprimer `members[0]` en mode réel | Étape 1 sur vrais membres | Action 2 |
| **4** | Ajouter le choix mode réel/maquette, les états d'erreur et la porte lecture seule | Aucun prêt fictif présenté comme réel | Actions 2/3 |
| **5** | Tester refus des lectures `member`/`anon` et absence de mutation | Preuves RLS et E2E | Recette isolée |
| **6** | Extraire les calculs et écrire les vecteurs synthétiques à 5 % sur capital restant | Comparatif Excel reproductible, non certifié | LOAN-DEC-01/03/04 restent informatifs |
| **7** | Réviser le SQL 30 uniquement dans une recette indépendante et tester la migration | Contrôle de schéma, aucun effet base réelle | LOAN-DEC-16 / revue |
| **8** | Étudier HIST-001, l'arrêté 2026 et le dry-run du document 31 | Rapport signé et décision de reprise | LOAN-DEC-09/10 |
| **9** | Implémenter le workflow de demande, puis les écritures atomiques | Dossiers persistés, audit, droits, retours serveur | LOAN-DEC validées |
| **10** | Rédiger le document `33_NDJOCKA_LOANS_GO_NO_GO_AND_RELEASE_REPORT.md` | Preuves et signatures de release | Tous les gates ciblés |

## 13. Limites explicites et statut de clôture

Ce document est un **plan de livraison et de recette**, pas une preuve de réalisation du module Prêts connecté. Il ne crée ni tables, ni code React, ni tests Playwright exécutables, ni compte Supabase, ni déploiement Vercel.

Les composants et contrats sont des propositions à réaliser sur branche de travail. Les E2E « futurs » ne doivent pas être marqués réussis dans un rapport de CI tant que les opérations sont interdites.

**Prochaine livraison autorisable sans décision financière supplémentaire : VSL-01 - sélection réelle des membres en lecture seule, sans présélection, avec RLS déjà vérifiée et zéro mutation.** Toute écriture de prêt réel requiert des décisions `VALIDATED` et une recette isolée.

---

**Références croisées :**

- `28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md` : domaine, table cible, historique et 20 cas de test de cadrage.
- `29_NDJOCKA_LOANS_BUSINESS_RULES_AND_DECISION_REGISTER.md` : 24 règles observées, 16 décisions métier `PENDING` et vecteurs de calcul.
- `30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` : SQL de conception protégé par `RAISE EXCEPTION`, non appliqué.
- `31_NDJOCKA_LOANS_HISTORICAL_IMPORT_MAPPING_AND_RECONCILIATION.md` : mapping du classeur, contrôle de 43 prêts et 39 remboursements, cas HIST-001 et protocole IMP-001..026.
