# 28 - NDJOCKA | Domaine Prêts, backend Supabase et reprise historique 2026

**Statut : DRAFT - spécification à valider, aucun déploiement financier autorisé.**  
**Date de cadrage : 2026-12-04**  
**Référentiel :** dépôt `tawounfouet/prototype-ndjocka`.  
**Responsables des arbitrages :** commanditaire de l'association, responsables de la trésorerie et de la gestion des prêts (personnes non encore désignées).  
**Portée :** consultation et création de prêts, remboursement du capital, intérêts calculés / encaissés, garanties, import historique, UI et contrôles d'accès.

> Ce document distingue les faits constatés dans le classeur et le code, les choix d'architecture proposés et les décisions métier PENDING. La présence d'une règle dans Excel ne signifie pas que son application contractuelle future a été formellement validée.

## 0. Synthèse de la décision à préparer

Le module Prêts ne doit pas être raccordé en remplaçant seulement les membres fictifs par des noms réels. Sa version actuelle mémorise les prêts en état React local, simule un intérêt constant sur le capital initial et n'enregistre aucun remboursement de prêt. Le classeur 2026 suit au contraire des **remboursements de capital reliés à un ID de prêt**, puis calcule les intérêts mensuels sur le capital restant **après** les remboursements du mois.

**Cible proposée :** une chaîne métier traçable `Membre réel -> Demande de prêt -> Décision -> Prêt -> Remboursement de capital -> Situation du capital -> Intérêt du mois -> Encaissement d'intérêt`, avec états, permissions, historique, rapprochement et tests.

**Go / No-Go initial : NO-GO pour l'écriture de prêts réels** tant que les règles critiques et l'import historique ne sont pas validés. Une consultation authentifiée et un import de staging isolé peuvent être développés avant ce Go.

## 1. Sources exactes et état des lieux

### 1.1 Sources examinées

| Source | Périmètre utilisé | Nature |
| --- | --- | --- |
| Classeur privé `Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx`, Drive ID `1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W` | Onglets « Règlements intérieurs », « Paramètres - Intérêts mensuels », « Liste des membres », « PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE » | Source métier à qualifier |
| `docs/25_NDJOCKA_FEEDBACK_01_CLIENT_FUNCTIONAL_REVIEW_AND_BACKLOG.md` | Exigences FB-016 à FB-022, décisions DEC-004, DEC-011, DEC-012 et DEC-017 | Backlog fonctionnel, décisions PENDING |
| `docs/27_NDJOCKA_MEMBERS_2026_SOURCE_IMPORT_AND_ACCESS.md` (branche `feat/supabase-auth-shadcn`) | Import et contrôle d'accès de l'annuaire | Documentation d'intégration |
| `src/features/loans/LoansModule.jsx` | Assistant 3 étapes, projection, liste de prêts, saisie locale | Code React actuel |
| `src/features/loans/lib/loanCalculations.ts` | Intérêts simples sur capital initial constant | Code de simulation actuel |
| `src/app/model/usePrototypeData.js` | Opérations et membres fictifs en mémoire | État React actuel |
| Supabase `ndjocka-supabase` (projet `rfsjnuvtbqqgxlkbpeee`) | Tables `ndjocka_access` et `ndjocka_members` | Backend existant |

Le classeur reste privé. **Ne pas publier dans GitHub** ses données nominatives, téléphones, courriels, adresses, garants ni documents sensibles. Les scripts de test publics utiliseront des identités et montants synthétiques.

### 1.2 État confirmé au 4 décembre 2026

| Élément | Confirmé | Ce qui manque |
| --- | --- | --- |
| Annuaire Supabase | 23 membres, clés `M001-26` à `M023-26`, lecture admin protégée par RLS | Statut d'éligibilité métier explicite ; lien individualisé avec `auth.users` |
| Supabase Auth | Comptes et rôles `admin` / `member` gérés séparément | Autorisations par opération et habilitations financières détaillées |
| Module Prêts | UI de création en 3 étapes et projection sur 1 à 12 mois | Lecture réelle, persistance, validations serveur et remboursements |
| Backend prêts | Aucune table métier de prêts ou remboursements dans `public` | Schéma, migrations, RLS, services transactionnels, journal |
| Données sources | 43 prêts et 39 remboursements renseignés dans le classeur | Import contrôlé et rapprochement métier |
| Production Vercel | Maquette distincte de la branche Auth/annuaire | Aucune activation financière autorisée à ce stade |

Le composant `LoansModule.jsx` possède trois prêts fictifs avec des identifiants `P-001` et des membres `M-001`, sans rapport avec les références réelles `P001-26` et `M001-26`. `handleRegisterLoan` ajoute à `loansList` et appelle `onCreateLoan` ; `usePrototypeData` ne persiste pas ces données et recalcule des indicateurs de démo.

### 1.3 Photographie de l'historique prêt 2026

Dans l'onglet de saisie directe, **200 lignes de prêts** et **300 lignes de remboursements** sont prévues comme capacité de modèle. Il ne faut pas confondre ces emplacements avec des opérations constatées.

| Contrôle sur lignes renseignées | Valeur |
| --- | ---: |
| Prêts historiques renseignés | **43** |
| Emprunteurs distincts | **15** |
| Prêts au statut source `OUVERT` | **13** |
| Prêts au statut source `SOLDÉ` | **30** |
| Remboursements de capital renseignés | **39** |
| Remboursements avec référence de prêt introuvable parmi ces 43 prêts | **0** |
| Capital accordé total | **50 568,93 €** |
| Capital remboursé total, valeurs cumulées des prêts | **33 469,91 €** |
| Somme des mouvements de remboursement | **33 469,91 €** |
| Restes à rembourser selon les cellules source | **17 099,15 €** |
| Capital accordé moins capital remboursé | **17 099,02 €** |
| Écart entre somme des soldes source et différence arithmétique | **+0,13 €** |

Les mois des prêts renseignés vont de janvier à octobre 2026 ; ceux des remboursements renseignés de mars à novembre 2026. La feuille de paramètres mentionne une situation au **01/11/2026**, un dernier mois arrêté au **01/10/2026** et une dernière mise à jour déclarée au **08/11/2026**. Ces repères n'autorisent **pas** à présenter l'historique comme un solde certifié au 04/12/2026.

**Exception HIST-001 (bloquante pour un rapprochement sans réserve) :** prêt `P002-26`, capital accordé `52,50 €`, capital remboursé `52,63 €`, reste affiché `0 €`, soit **0,13 € de remboursement excédentaire**. Conserver les valeurs brutes dans le staging, identifier la cause avec la trésorerie, consigner la décision et ne pas altérer automatiquement le montant. Aucun autre écart supérieur à 0,01 € n'a été identifié dans la comparaison `capital - remboursé - solde` sur les 43 lignes.

Les onglets « Prets du cahier » et « Remboursements cahier » sont décrits dans le classeur comme **archives non reliées automatiquement** aux identifiants `Loan_ID`. Ne pas les fusionner par heuristique ni compter leurs lignes comme opérations supplémentaires.

## 2. Ontologie métier et frontières

| Concept | Définition / rôle | Frontière |
| --- | --- | --- |
| **Membre** | Personne de l'annuaire, identifiée par `member_ref` | N'est pas nécessairement un compte Supabase Auth |
| **Compte utilisateur** | Identité `auth.users` | N'octroie pas automatiquement une fonction associative ou un droit de prêt |
| **Demande de prêt** | Dossier préparé et soumis à décision | N'est ni un prêt accordé ni un décaissement |
| **Décision de prêt** | Accord, refus, conditions, décideur, date et preuves | Workflow à valider |
| **Prêt accordé / décaissé** | Obligation de capital après décision et constat d'octroi/décaissement | Date d'effet à préciser |
| **Remboursement de capital** | Mouvement affecté à un prêt identifié | À distinguer des intérêts et des pénalités |
| **Capital restant dû** | Capital initial diminué des remboursements de principal admissibles | Ne jamais l'assimiler au total capital + intérêts |
| **Intérêt calculé** | Montant dû/théorique selon la règle mensuelle retenue | N'est pas un encaissement de trésorerie |
| **Encaissement d'intérêt** | Somme effectivement reçue, datée et attribuée | À conserver séparément des calculs |
| **Garant / garantie** | Membre et engagement couvrant un prêt donné | Plafonds, libération, cumul et preuves à valider |
| **Événement d'audit** | Décision ou mouvement daté avec auteur et justification | Ne doit pas être effacé lors d'une rectification |
| **Lot d'import** | Identité immuable de la source, du mapping et du traitement | Préserve les preuves et les exceptions |

### Invariants proposés

1. Un prêt métier référence **exactement un** `member_ref` présent dans `ndjocka_members`.
2. Un remboursement de capital cible **exactement un** prêt validement identifié ; un membre n'est jamais sélectionné par comparaison de nom.
3. Chaque prêt, remboursement et décision possède un identifiant unique généré côté serveur ; les références Excel sont conservées en colonnes `source_ref` uniques par source et exercice.
4. Chaque nouveau remboursement doit être positif, idempotent et ne pas dépasser le capital encore dû. Les anomalies historiques sont consignées en exceptions, pas silencieusement régularisées.
5. Les intérêts calculés et les intérêts encaissés forment deux agrégats distincts ; seule une écriture encaissée augmente les entrées de caisse.
6. Aucun brouillon, demande soumise ou accord non décaissé ne gonfle automatiquement le total des prêts effectivement accordés/décaissés.
7. Les montants comptables sont traités en décimal PostgreSQL (`numeric(14,2)` suggéré), sans calcul financier final à virgule flottante JavaScript.
8. Chaque mutation a un auteur authentifié, une date serveur, un motif et une preuve d'exécution ou de refus ; pas d'édition silencieuse des montants historiques.
9. Un même événement métier ne peut être enregistré deux fois lors d'un double clic, retry HTTP ou réponse réseau tardive.
10. L'interface membre ne révèle pas les prêts d'un tiers sans une relation identitaire explicite, vérifiée et une politique approuvée.

## 3. Règles financières constatées et décisions ouvertes

### 3.1 Règles notées dans le classeur

L'onglet « Paramètres - Intérêts mensuels » indique :

- Taux mensuel de référence **0,05 = 5 %**.
- **Intérêt du mois = capital restant après les remboursements du mois × taux mensuel**.
- En cas de remboursement intégral : **intérêt du mois du remboursement = 0**.
- En cas de remboursement partiel : intérêt sur la partie restante dès le même mois, **sans prorata**.
- Projection illustrée sur un **maximum de 12 mois par prêt** ; les remboursements sont saisis dans l'onglet dédié.
- Intérêts calculés **différents** des intérêts reçus ; la caisse totalise uniquement les sommes encaissées.

L'onglet « Règlements intérieurs » indique une caisse d'épargne/emprunt à 5 %, une période de mise à l'épreuve de deux ans pour les nouveaux membres, une obligation de garant pour celui qui a déjà bénéficié de la tontine, et un encadrement du montant garanti par la cagnotte disponible du bénéficiaire ou garant. La notion « un nom = 1 000 € » est également indiquée, mais ne suffit pas à définir un algorithme complet de capacité de crédit.

**Ces constats ne deviennent des règles exécutoires qu'après validation métier**, notamment pour les dates d'effet, la devise et l'application aux nouveaux prêts.

### 3.2 Exemple de calcul à tester

Prêt hypothétique : `1 000,00 €`, taux mensuel `5 %`, remboursement de capital de `400,00 €` au cours du mois.

- Capital restant après remboursement : `1 000,00 - 400,00 = 600,00 €`.
- Intérêt du mois selon Excel : `600,00 × 0,05 = 30,00 €`.
- Ancien calcul de la maquette : `1 000,00 × 0,05 = 50,00 €`, incorrect pour ce scénario.
- Si le capital est totalement remboursé au cours du mois : intérêt de ce mois égal à `0 €`.

Pour plusieurs remboursements dans un même mois, le montant de principal restant est déterminé sur l'ensemble des remboursements admissibles du mois avant de calculer son intérêt. **Le point de départ des intérêts pour le mois d'octroi, l'ordre de comptabilisation, les dates de valeur et les arrondis restent PENDING.**

### 3.3 Séparation obligatoire des mesures

| Mesure | Source cible | Interdiction |
| --- | --- | --- |
| Capital accordé / décaissé | Prêts et décisions validées | Additionner les demandes non décaissées |
| Capital remboursé | Remboursements de principal enregistrés | Inclure automatiquement un intérêt perçu |
| Capital restant | Capital initial moins principal remboursé | Ajouter des intérêts sans règle de capitalisation |
| Intérêts calculés | Moteur des intérêts, version de règle | Les présenter comme une recette encaissée |
| Intérêts encaissés | Mouvements d'encaissement dédiés | Déduire l'encaissement de la seule projection |
| Garantie utilisée | Engagements par garant et prêt | Dépasser un plafond approuvé ou compter deux fois une caution |

## 4. Architecture cible (proposition non encore migrée)

### 4.1 Principes

- Frontend : React/Vite existant, dossier `src/features/loans/`, composants shadcn/ui réutilisables.
- Authentification : Supabase Auth ; autorisation sur les rôles et fonctions de gestion, contrôlée en base.
- Données : PostgreSQL Supabase `ndjocka-supabase` ; **aucune table de prêts n'existe encore** à la date de cette spécification.
- Couche de service : fonctions métier transactionnelles et/ou API serveur de confiance ; pas de séquence client de plusieurs INSERT non atomiques.
- Séparation stricte entre lecture et écriture, entre référentiel métier réel et `demoData.js`.
- Retours d'erreur structurés, transactions, protection contre concurrence, idempotence, journal des actions.

### 4.2 Proposition de schéma

| Table cible | Colonnes structurantes (proposées) | Contraintes et usage |
| --- | --- | --- |
| `ndjocka_loan_requests` | `id uuid`, `member_ref`, `requested_principal`, `requested_at`, `purpose`, `status`, `created_by` | Dossiers non décaissés ; pièces de décision futures |
| `ndjocka_loans` | `id uuid`, `loan_ref`, `member_ref`, `request_id`, `principal_initial`, `monthly_rate_fraction`, `granted_on`, `disbursed_on`, `due_on`, `status`, `source_kind`, `source_ref` | FK sur `ndjocka_members.member_ref` ; `source_ref` historique unique dans un lot/exercice |
| `ndjocka_loan_principal_repayments` | `id uuid`, `loan_id`, `principal_amount`, `paid_on`, `received_at`, `idempotency_key`, `created_by`, `source_ref` | Contraintes montant > 0, prêt existant, unicité et vérification concurrente du reste |
| `ndjocka_loan_interest_accruals` | `loan_id`, `month_key date`, `principal_after_repayments`, `rate_snapshot`, `interest_amount`, `rule_version` | Un calcul par prêt et mois/version, recalcul contrôlé et traçable |
| `ndjocka_loan_interest_receipts` | `id`, `loan_id`, `received_on`, `amount`, `payment_ref` | Mouvements de trésorerie distincts des intérêts théoriques |
| `ndjocka_loan_guarantees` | `id`, `loan_id`, `guarantor_member_ref`, `guaranteed_amount`, `status`, `approved_at` | FK vers membres pour le garant ; limite cumulée à tester dans une transaction |
| `ndjocka_loan_events` | `id`, `loan_id`, `event_type`, `actor_user_id`, `occurred_at`, `reason`, `payload_safe` | Journal append-only et historique de décision |
| `ndjocka_loan_import_batches` | `id`, `source_sha256`, `source_sheet`, `imported_at`, `as_of_date`, `status`, `mapping_version` | Provenance, dry-run, décisions de validation, idempotence |
| `ndjocka_loan_import_issues` | `id`, `batch_id`, `source_ref`, `issue_code`, `raw_values`, `status`, `decision_ref` | Écarts non résolus ; accès limité aux opérateurs autorisés |
| Tables de **staging privées** | colonnes source brutes, réf. ligne et empreinte | Préserver le fichier source sans rendre le staging accessible par l'API publique |

Le schéma est **conceptuel**. Les types exacts, les clés, les politiques et les migrations seront définis dans un lot d'implémentation distinct. Éviter les vues `security definer` et vérifier `security_invoker` pour les vues exposées. Aucune clé secrète Supabase dans le frontend.

**Recommandation monétaire :** stocker les montants en `numeric(14,2)` et le taux sous la convention explicite `monthly_rate_fraction`, où `0.05000` représente `5 %`. Adapter la précision et la méthode d'arrondi après validation de DEC-017. Ne jamais confondre `0.05` et `5` entre UI, API et base.

### 4.3 Relations et séparation des droits

`ndjocka_members.member_ref` est l'unique relation stable avec le bénéficiaire du prêt. Un `auth.users.id` désigne uniquement l'acteur à l'origine de l'action, **pas** le bénéficiaire présumé.

Pour les lectures :
- Admin `active` : consultation des prêts et événements selon périmètre défini ; ne pas exposer les adresses/garants inutiles.
- Membre `active` : aucune lecture de prêts d'autrui ; lecture personnelle **désactivée** tant que le lien vérifié `auth.users -> ndjocka_members` n'existe pas.
- Compte `pending`, `suspended` ou sans rôle : aucune lecture ni écriture de prêt.
- Anonyme : aucun accès.

Pour les écritures : distinguer ultérieurement `loan_creator`, `loan_approver`, `loan_cashier`, `loan_auditor`. Le rôle actuel `admin` ne doit pas être assimilé définitivement à tous ces pouvoirs. Le serveur doit recontrôler l'identité, les autorisations et le statut *à chaque opération*.

Si une fonction PostgreSQL privilégiée est indispensable, la concevoir hors schéma exposé, limiter explicitement `EXECUTE`, vérifier le rôle en base et auditer le `search_path` et les chemins de contournement. **Ne pas créer une fonction `SECURITY DEFINER` publique accordée à `PUBLIC`.**

## 5. Cycle de vie fonctionnel et commandes proposées

### 5.1 Demande (proposition)

`draft -> submitted -> under_review -> approved | rejected | cancelled`

`approved` n'implique pas automatiquement `disbursed`. La décision et les preuves de validation sont des objets distincts ; approbation/décaissement et responsabilité de caisse restent à confirmer.

### 5.2 Prêt effectif (proposition)

`approved_not_disbursed -> active -> settled`, avec états métier possibles `overdue`, `disputed`, `cancelled_before_disbursement` selon décisions à venir.

Pour le stock historique, `OUVERT` et `SOLDÉ` sont conservés comme **statuts d'origine**, puis proposés à la conversion en `active` / `settled` après rapprochement. Ne pas créer artificiellement une demande ou une approbation passée pour chaque ligne Excel.

### 5.3 Commandes attendues

| Commande | Préconditions principales | Postconditions / audit |
| --- | --- | --- |
| `createLoanDraft` | Membre réel existant, utilisateur autorisé, montant et date cohérents | Demande en `draft` avec auteur |
| `submitLoanRequest` | Dossier valide, exigences de garantie qualifiées | Demande `submitted`, preuves conservées |
| `approveLoanRequest` / `rejectLoanRequest` | Décideur habilité, plafond approuvé et contrôle du garant | Décision datée et non modifiable sans nouvelle décision |
| `recordLoanDisbursement` | Accord valide, habilitation de caisse, preuve de sortie de fonds | Prêt effectif et écriture de décaissement idempotente |
| `recordPrincipalRepayment` | Prêt existant actif, capital restant, date valide, verrou transactionnel | Remboursement, solde, statut et journal cohérents |
| `recordInterestReceipt` | Prêt existant, preuve d'encaissement, règles d'affectation | Entrée de caisse séparée des intérêts calculés |
| `recomputeMonthlyInterest` | Période, remboursements et règle versionnée vérifiés | Écriture d'intérêt traçable et recalcul réversible/audité |
| `correctHistoricalEntry` | Décision documentée, opérateur autorisé | Ajustement explicite et audit, jamais écrasement de la source |

## 6. Parcours UI connectés à concevoir

| Écran | Comportement attendu | Limites et garde-fous |
| --- | --- | --- |
| Liste des prêts | Chargement serveur, filtres année, statut, membre, date ; pagination, chargement/erreur/vide | Ne plus initialiser la liste avec les trois prêts fictifs en mode réel |
| Sélection membre (étape 1) | Recherche parmi les 23 fiches Supabase ; affichage du `member_ref` réel et du nom disponible | Aucun membre sélectionné par défaut ; absence de nom traitée sans identité inventée |
| Détails (étape 2) | Capital, taux, date ISO, durée/horizon, échéance, objet, éventuel garant ; validation | 1 à 12 mois actuellement = horizon UI, **pas** limite contractuelle validée |
| Récapitulatif (étape 3) | Montrer règles et formule de calcul, garant, encours, statut, avertissements | Bouton « enregistrer » crée d'abord un brouillon ; pas de prêt actif automatiquement |
| Fiche de prêt | Capital accordé, principal remboursé, solde, état, intérêt calculé et reçu, événements, historique | Toute valeur réelle reliée aux écritures persistées |
| Remboursement | Choisir le **prêt** ouvert, non seulement le membre ; principal, date, confirmation, preuve | Refus double clic, dépassement de solde, statut clos, erreur de concurrence |
| Espace membre | Ses propres prêts seulement après appariement vérifié | Ne jamais afficher fictivement le dossier `K. Martin` à un utilisateur connecté |

Sur la branche `feat/supabase-auth-shadcn`, « Membres » distingue déjà l'annuaire réel de la maquette fictive. Le module Prêts devra appliquer la **même séparation** tant que des simulations coexistent.

### 6.1 États UX minimum

`loading`, `empty`, `ready`, `validation_error`, `permission_denied`, `network_error`, `conflict`, `saving`, `saved`, `read_only`, `pending_approval`. Chaque action mutative désactive son bouton pendant l'envoi, affiche un identifiant de confirmation et ne revendique pas un succès avant l'accusé de réception serveur.

## 7. Plan de reprise historique : « staging -> rapprochement -> publication »

### 7.1 Source canonique de ce premier import

Seul l'onglet **« PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE »** du classeur autorisé sert à la première migration.

Colonnes de prêts : `ID PRÊT`, `ID MEMBRE`, `DATE DU PRÊT`, `CAPITAL ACCORDÉ €`, `ÉCHÉANCE`, `OBJET / COMMENTAIRE`, `CONTRÔLE`, puis champs de contrôle calculés `CAPITAL REMBOURSÉ €`, `RESTE À REMBOURSER €` et `ÉTAT DU PRÊT`.

Colonnes de remboursements : `ID REMBOURSEMENT`, `ID PRÊT`, `ID MEMBRE (AUTO)`, `DATE DU REMBOURSEMENT`, `CAPITAL REMBOURSÉ €` et colonnes calculées de contrôle.

**Clés métiers d'origine :** prêt `P001-26`, remboursement `R001-26`, membre `M001-26` (exemples de *format*, pas rattachement arbitraire entre ces trois références).

### 7.2 Étapes du pipeline (proposition)

1. **Capturer** la version exacte du classeur, son SHA-256, l'onglet, les colonnes, l'horodatage d'extraction et l'identité du contrôleur.
2. **Extraire** en staging privé les lignes effectivement renseignées, en excluant les 157 emplacements de prêt et les 261 emplacements de remboursement vides.
3. **Valider les références** : membres présents dans `ndjocka_members`, unicité des IDs source, prêt référencé par chaque remboursement, dates et montants non négatifs.
4. **Rapprocher** pour chaque prêt : capital initial, somme des remboursements, reste recalculé, reste affiché, statut source ; produire le registre des écarts.
5. **Bloquer ou isoler les exceptions** : au minimum HIST-001 / `P002-26`, puis recueillir une décision tracée.
6. **Simuler (dry-run)** le résultat : effectifs, capital, solde, états, taux applicables, dates, collisions, incohérences.
7. **Valider le Go d'import** par trésorerie et responsable technique, en indiquant le lot, les totaux acceptés et les réserves.
8. **Importer transactionnellement** les éléments approuvés dans les tables réelles, avec identifiants source et clé d'idempotence.
9. **Comparer à nouveau** le stock publié à la source validée, par prêt et en agrégat ; archiver les preuves de rapprochement, sans PII dans les logs publics.
10. **Activer la consultation**, puis seulement après une recette séparée **activer les écritures** de nouveaux prêts et remboursements.

### 7.3 Matrice de contrôle de l'import

| ID | Contrôle obligatoire | Attendu source / comportement |
| --- | --- | --- |
| IMP-001 | Membres chargés | 23 identifiants `Mxxx-26` en base |
| IMP-002 | Prêts non vides et références uniques | 43 |
| IMP-003 | Remboursements non vides et références uniques | 39 |
| IMP-004 | Emprunteurs différents | 15 |
| IMP-005 | Statuts source | 13 `OUVERT`, 30 `SOLDÉ` |
| IMP-006 | Orphelins remboursement/prêt | 0 |
| IMP-007 | Total des capitaux accordés | 50 568,93 € |
| IMP-008 | Total des remboursements de capital | 33 469,91 € |
| IMP-009 | Somme des soldes affichés | 17 099,15 € |
| IMP-010 | Solde théorique par différence des totaux | 17 099,02 € |
| IMP-011 | Écart connu | 0,13 € à investiguer sur `P002-26` |
| IMP-012 | Deuxième exécution du même lot | 0 doublon et 0 nouveau mouvement |
| IMP-013 | Absence de modification des membres existants | 23 fiches inchangées |
| IMP-014 | Isolation historique / démonstration | Aucune écriture fictive imputée à un membre réel |
| IMP-015 | Traçabilité de l'import | Fichier, hash, mapping, lot, opérateur, validation et exceptions |
| IMP-016 | Sécurité | Staging inaccessible au client, RLS active sur toutes les nouvelles tables exposées |

La capacité Excel (200/300 lignes) n'est **pas** une limite applicative à reproduire dans PostgreSQL.

### 7.4 Traitement de HIST-001

**Données brutes à préserver :** `P002-26`, capital `52,50 €`, remboursé `52,63 €`, solde affiché `0 €`.

**À demander à la trésorerie :** s'agit-il d'un trop-perçu de `0,13 €`, d'un intérêt mélangé au principal, d'un arrondi, d'une erreur de saisie ou d'une autre opération ? **Aucune de ces explications n'est présumée.**

**Traitement jusqu'à décision :** consigner `HIST-001 / PENDING` avec montants bruts, exclure toute correction automatique ; décider ensuite d'un ajustement explicite (pièce, auteur, date) ou d'un import avec réserve et écriture distincte. Ne pas passer artificiellement le remboursement à `52,50 €` sans décision.

## 8. Sécurité, intégrité, confidentialité et exploitation

### 8.1 Autorisations

- Tables financières exposées via l'API : RLS activée et forcée, droits minimum explicites, **aucun accès anon**.
- Consultation admin uniquement tant que les rôles métiers fins et le lien membre-utilisateur ne sont pas établis.
- Aucune attribution de droits depuis une donnée `raw_user_meta_data` modifiable par l'utilisateur.
- Préférer des commandes transactionnelles avec `SECURITY INVOKER` et droits RLS adaptés ; évaluer séparément toute API serveur ou fonction privilégiée.
- Ne pas autoriser des changements de `member_ref` / `loan_id` par le client après décision.
- RLS et tests sur les paiements, garanties, événements et tables annexes, pas seulement sur les prêts.

### 8.2 Garanties de transaction

- Une clé d'idempotence **unique par commande**, contrôlée en base.
- Verrouiller le prêt pendant l'affectation d'un remboursement ; interdire deux remboursements concurrents qui dépasseraient ensemble le capital restant.
- Les décisions, mouvements, soldes et événements d'audit sont cohérents au commit ou annulés tous ensemble.
- Des annulations/corrections se font via événements compensatoires tracés, pas via `DELETE` de mouvements historiques.
- Aucun recalcul de taux ou modification d'une règle d'exercice ne réécrit silencieusement un ancien résultat comptabilisé.
- La protection CSRF/abuse, la validation de taille et les limites de requêtes seront cadrées pour les endpoints mutatifs.

### 8.3 Environnements

- La connexion Vercel Preview est actuellement branchée vers le projet Supabase `ndjocka-supabase`, qui détient déjà **des données réelles de membres**.
- **Ne pas supposer que Preview = base de recette isolée.** Avant tout test d'écriture financière, créer un environnement ou une branche Supabase de recette distinct(e), avec un jeu de données anonymisé/synthétique et des droits limités.
- Plan de sauvegarde, restauration testée, revue du niveau de service et séparation des secrets avant activation des écritures.
- Jamais de clé `service_role` ni `sb_secret_*` sous un préfixe `VITE_`.
- Le retour arrière d'un déploiement UI ne supprime pas automatiquement les données ; prévoir un plan de correction/restauration versionné pour chaque migration.

## 9. Parcours d'implémentation : lots successifs

| Lot | Livrable technique | Preuve / Gate |
| --- | --- | --- |
| **L0 - Cadrage** | Décisions métier ouvertes, jeu de vecteurs de calcul, modèle de données validé | Accord trésorerie sur les règles critiques, HIST-001 qualifiée |
| **L1 - Lecture réelle** | Service React Supabase, requête membres, liste de prêts **vide** tant que l'import n'est pas publié, état chargement/erreur | Pas de prêts fictifs dans la vue réelle ; rôle member interdit |
| **L2 - Staging historique** | Schémas privés de staging, validation et rapport de rapprochement | IMP-001 à IMP-016 calculés, aucun mouvement réel ajouté |
| **L3 - Schéma effectif** | Migrations contrôlées, RLS, journaux et fonctions de lecture | Tests SQL RLS et isolation multi-utilisateur |
| **L4 - Import validé** | Prêts et remboursements historiques intégrés sous lot immuable | Totaux et réserves signés ; import idempotent |
| **L5 - Demandes / accord** | Assistant 3 étapes connecté, brouillon et workflow de décision | Aucun décaissement implicite ; erreurs et permissions testées |
| **L6 - Remboursements** | Commandes atomiques, intérêts révisés, cas de clôture | Concurrent payments, trop-payé et double clic bloqués |
| **L7 - Réconciliation et tableau de bord** | Agrégats réels et présentation de l'écart entre réalisé/prévision | DEC-003, DEC-004, DEC-011, DEC-017 confirmées |
| **L8 - Recette avant production** | Tests E2E Chromium/Safari, restauration, audit, Go/No-Go | Signature commanditaire + trésorerie + technique |

Les lots L1 et L2 peuvent démarrer en **lecture seule / staging** sans valider prématurément la politique des nouveaux prêts. Les lots L4 à L8 exigent davantage de décisions.

## 10. Stratégie de tests

| ID | Scénario | Critère d'acceptation |
| --- | --- | --- |
| LOAN-T01 | Admin connecté affiche l'annuaire réel | 23 membres consultables, sélection avec vrai `member_ref` |
| LOAN-T02 | Membre absent ou référence inconnue | Création refusée, aucune valeur devinée |
| LOAN-T03 | Prêt de 1 000 € à 5 %, sans remboursement | 50 € d'intérêt mensuel théorique, **si** règle validée |
| LOAN-T04 | Prêt de 1 000 €, remboursement de 400 € dans le mois | Capital 600 €, intérêt 30 € |
| LOAN-T05 | Remboursement intégral dans le mois | Capital 0 €, intérêt 0 € sur ce mois |
| LOAN-T06 | Plusieurs remboursements dans le même mois | Intérêt calculé sur le capital après l'ensemble des remboursements |
| LOAN-T07 | Montant négatif, date invalide, durée incohérente | Refus de la requête ; aucune écriture partielle |
| LOAN-T08 | Remboursement supérieur au reste du capital | Refus ou exception historique avec décision, jamais acceptation silencieuse |
| LOAN-T09 | Deux paiements concurrents | Solde jamais négatif, un seul commit si cumul excessif |
| LOAN-T10 | Double soumission du même paiement | Une seule écriture par clé d'idempotence |
| LOAN-T11 | Compte membre non autorisé | Lecture et écriture des prêts d'autres personnes refusées par RLS |
| LOAN-T12 | Utilisateur admin suspendu après ouverture | Nouvelle opération refusée côté serveur |
| LOAN-T13 | Retenter le même import historique | Aucun doublon, aucune nouvelle modification non approuvée |
| LOAN-T14 | Rapprocher les 43 prêts | Écart `P002-26` isolé et visible, sans correction arbitraire |
| LOAN-T15 | Accès mobile / Safari | Sélection, saisie, confirmation, retour et états d'erreur utilisables |
| LOAN-T16 | Recharger après création confirmée | Prêt et événements persistés, pas de simple état React |
| LOAN-T17 | Intérêts non encaissés | Ne modifient pas le solde de caisse encaissée |
| LOAN-T18 | Correction ou rejet d'un prêt | Audit complet, raison et preuve, aucun effacement silencieux |
| LOAN-T19 | Nouveau prêt sans décision du garant | Blocage ou mise en attente selon règle validée |
| LOAN-T20 | UI fictive vs réelle | Aucune donnée fictive imputée aux membres de l'annuaire |

## 11. Registre des décisions PENDING

| ID | Question à trancher | Conséquence | Gate |
| --- | --- | --- | --- |
| LOAN-DEC-01 / DEC-017 | Devise, centimes, arrondis, taux représenté en fraction ou % | Modèle monétaire et intérêts | Avant L3 |
| LOAN-DEC-02 / DEC-012 | 12 mois = horizon d'affichage, durée maximale de prêt, ou les deux ? | Création et échéancier | Avant L5 |
| LOAN-DEC-03 | Règle Excel à 5 % imposée à tous les nouveaux prêts ? Taux modifiable ? | Intérêts et devis | Avant L5 |
| LOAN-DEC-04 | Date de début de calcul, intérêt le mois d'octroi, échéance et date de valeur | Périodes et calcul | Avant L5 |
| LOAN-DEC-05 / DEC-011 | Paiements de capital vs intérêts vs pénalités, ordre d'affectation | Écritures et caisse | Avant L6 |
| LOAN-DEC-06 | Qui approuve, rejette, décaisse, rectifie et clôture ? | Permissions et workflow | Avant L5 |
| LOAN-DEC-07 | Règle des deux ans de mise à l'épreuve et preuve de l'éligibilité | Sélection et contrôles | Avant L5 |
| LOAN-DEC-08 | Quand un garant est-il obligatoire et comment calculer sa capacité disponible cumulée ? | Garanties et plafond | Avant L5 |
| LOAN-DEC-09 | Quelle situation historique / date d'arrêté pour le classeur 2026 ? | Import et comparatifs | Avant L4 |
| LOAN-DEC-10 | Quel traitement documenté pour `P002-26` et les 0,13 € ? | Rapprochement | Avant L4 |
| LOAN-DEC-11 | Quelle preuve vaut décaissement / remboursement / perception d'intérêt ? | Audit et écriture | Avant L5/L6 |
| LOAN-DEC-12 | Quels rôles et quel lien vérifié entre compte Auth et fiche membre ? | Espace membre | Avant espace membre réel |
| LOAN-DEC-13 / DEC-004 | Définition du ratio prêts non remboursés et date d'observation des KPI | Reporting | Avant L7 |
| LOAN-DEC-14 | Gestion d'une annulation, d'un trop-payé, d'un impayé, d'une prolongation | Exceptions | Avant L6 |
| LOAN-DEC-15 | Quelle version du règlement intérieur doit gouverner les prêts ? | Contractualisation | Avant L5 |
| LOAN-DEC-16 | Quel niveau de recette isolée, sauvegarde et validation de mise en production ? | Protection des données existantes | Avant toute écriture |

Aucune décision ci-dessus n'est implicitement approuvée par la création de ce document.

## 12. Matrice Go / No-Go

| Gate | Conditions de Go | No-Go si |
| --- | --- | --- |
| **G0 - Conception** | Modèle révisé, dépendances et propriétaires nommés | Une règle ambiguë est traitée comme validée |
| **G1 - Staging** | Source exacte, hash, 43/39 lignes, références, vérifications et exceptions documentées | Import direct sans dry-run ou sans piste d'audit |
| **G2 - Migration** | Migrations revues, RLS testée, sauvegarde et recette isolée prêtes | Accès anon, permissions excessives ou absence de rollback |
| **G3 - Publication historique** | IMP-001 à IMP-016, HIST-001 arbitrée ou réserve formellement approuvée | Solde inexpliqué injecté comme chiffre certifié |
| **G4 - Nouvelles opérations** | Validation des taux, dates, garanties, habilitations, décaissement, remboursements | Mutation directe du client, absence de transactions ou de tests de concurrence |
| **G5 - Production** | Tests techniques, contrôles financiers et validation du commanditaire/trésorerie | Historique non rapproché, données personnelles exposées ou dette de sécurité critique |

## 13. Prochains artefacts recommandés

1. `29_NDJOCKA_LOANS_BUSINESS_RULES_AND_DECISION_REGISTER.md` : décision des taux, dates, plafonds, garanties et acteurs.
2. `30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` : migrations SQL réellement approuvées, indépendantes du jeu d'import.
3. `31_NDJOCKA_LOANS_HISTORICAL_IMPORT_MAPPING_AND_RECONCILIATION.md` : mapping détaillé, exceptions, SHA du lot, dry-run et rapprochement sans PII.
4. `32_NDJOCKA_LOANS_FRONTEND_VERTICAL_SLICE_AND_E2E_TESTS.md` : découpage React, services typés, états UI, tests métier et navigateurs.
5. `33_NDJOCKA_LOANS_GO_NO_GO_AND_RELEASE_REPORT.md` : résultats vérifiés et validation de déploiement.

## 14. Décision de clôture de la présente spécification

Ce document **n'ordonne aucune migration, aucun import historique, aucun décaissement ni aucun déploiement**. Il sert de contrat d'étude et de référence pour les prochaines PR.

**Travail immédiatement autorisé :** prototypes de lecture seule, composants UI, tests de calcul à partir d'exemples synthétiques, modèles de staging, audits RLS et scripts de rapprochement en dry-run.

**Travail conditionnel :** import des prêts, création de vrais prêts, remboursements, caisse et intérêts encaissés, après franchissement des gates et décisions documentées.
