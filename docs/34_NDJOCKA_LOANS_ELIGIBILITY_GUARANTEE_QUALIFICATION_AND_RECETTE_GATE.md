# 34 - NDJOCKA | Qualification métier, garanties et porte de recette isolée

**Statut : DRAFT / BUSINESS APPROVAL PENDING / NO-GO pour prêts réels**  
**Version : 0.1.0**  
**Date : 2026-12-05**  
**Dépôt : `tawounfouet/prototype-ndjocka`**  
**Branche de travail : `feat/loans-qualification-and-local-recette`**  
**Prédécesseurs :** `docs/28`, `docs/29`, `docs/30`, `docs/31`, `docs/32`, `docs/33`.

> Le but est de préparer un dossier de prêt **à qualifier**, non de faire entrer en vigueur des règles financières. Aucune validation de l'association n'a été fournie dans cette itération. Aucun prêt réel n'est créé, aucune preuve privée n'est enregistrée, et aucune migration n'est appliquée à `ndjocka-supabase`.

## 0. Décision de cadrage technique

Le parcours React/Supabase a déjà été vérifié en Preview avec des membres réels et une simulation sans écriture (1 000 EUR, 400 EUR remboursés, capital résiduel 600 EUR, intérêt mensuel indicatif 30 EUR). Les tests unitaires et E2E de cette première slice sont référencés dans `33`.

La présente itération ajoute :

1. **Une qualification déclarative** des conditions de prêt dans l'étape 2, récapitulée à l'étape 3.
2. **Une synthèse financière compacte** au-dessus du tableau de projection.
3. **Un banc PostgreSQL de recette éphémère** avec neuf tables financières, deux tables de staging privé, des membres synthétiques, des rôles et des vérifications RLS.
4. **Une matrice décision / preuve / contrôle / effet** à présenter au bureau et à la trésorerie.

Le banc de recette est volontairement séparé des migrations de production : `supabase/recette/`, et non `supabase/migrations/`. Il vérifie la conception en PostgreSQL, mais **ne remplace pas** une recette complète Supabase Auth / PostgREST / JWT.

## 1. Statut des sources et des règles

| Réf. | Source | Constats disponibles | Ce qui reste ouvert |
| --- | --- | --- | --- |
| `SRC-02`, règlement intérieur | Règles 12 à 15 | 2 ans de mise à l'épreuve ; garant après perception de tontine ; règles liées à la cagnotte et garanties cumulées | Portée contractuelle, exceptions, dates, formule |
| `SRC-03`, paramètres Excel | Multiplicateur de plafond 1 ou 12, 5 % mensuels et limites de pilotage | Plusieurs hypothèses de calcul existent | Sélection d'un multiplicateur et règles d'effet |
| `29` | `LOAN-DEC-01..16` et `BR-001..024` | Questions et preuves à solliciter | **16 décisions PENDING**, aucun Go métier |
| `31` | 43 prêts, 39 remboursements | Historique source à reprendre après rapprochement | Écart `HIST-001` de 0,13 EUR, arrêté financier |
| `30` | Modèle SQL financier avec garde-fou `RAISE EXCEPTION` | Schéma DRAFT et RLS proposée | Aucun schéma de prêts activé sur la base réelle |
| `33` | Frontend 3 étapes | Lecture de 23 membres réels et simulation sans sauvegarde | Commandes de prêt réel volontairement bloquées |

**Attention :** `joined_year` ne donne qu'une année, pas une date exacte. La présence d'un champ `guarantor_level_1` dans une fiche membre ne prouve ni l'engagement du garant, ni son plafond disponible, ni l'accord du bureau.

## 2. Matrice métier condition -> preuve -> contrôle -> décision

| ID | Condition observée / question | Preuve à réunir | Contrôle à effectuer | Décision responsable attendue | Prochaine action |
| --- | --- | --- | --- | --- | --- |
| `Q-01` | Ancienneté de deux ans (BR-009) | Date effective d'adhésion, historique et règle applicable | Date exacte, période de calcul, interruptions, exemptions | `LOAN-DEC-07` : blocage automatique, simple contrôle, ou dérogation ? | Faire expliciter règle 12 |
| `Q-02` | Adhésion effective du demandeur | Statut d'adhésion daté / PV / justificatif | La fiche d'annuaire correspond-elle à un adhérent autorisé à déposer ? | `LOAN-DEC-07/15` | Définir preuve de statut |
| `Q-03` | Tontine déjà perçue (BR-010) | Registre des bénéficiaires et date | Attribution de tontine vérifiable ou indéterminée | `LOAN-DEC-08` : déclenchement de garantie | Revoir la règle 13 et ses cas |
| `Q-04` | Existence d'un garant | Engagement signé et identité vérifiée | Garant autorisé ? consentement ? conflit de rôle ? | `LOAN-DEC-08/11` | Définir une preuve d'engagement |
| `Q-05` | Cagnotte de référence du bénéficiaire/garant (BR-011/013) | État financier arrêté et signé | Unité de cagnotte, montant individuel, date, dettes, plafonds | `LOAN-DEC-08` | Documenter une formule |
| `Q-06` | Total des garanties d'un même garant (BR-012) | Engagements en cours, bons soldés, dates de libération | Somme des engagements, simultanéité, déductions | `LOAN-DEC-08/14` | Fournir deux cas simultanés |
| `Q-07` | Multiplicateur 1x ou 12x (BR-014) | Version de statuts / décision documentée | Quelle valeur s'applique à quel exercice / type de prêt ? | `LOAN-DEC-08` | Arbitrer sans déduction Excel |
| `Q-08` | Solvabilité de la caisse | État de caisse et seuils arrêtés | Contrôles de trésorerie distincts des seuils d'alerte | `LOAN-DEC-08/13/16` | Ne pas transformer une alerte en rejet |
| `Q-09` | Responsable autorisé à statuer | PV, délégation ou matrice d'habilitations | Créateur, relecteur, approbateur et décaisseur distincts ? | `LOAN-DEC-06/11` | Désigner les acteurs |
| `Q-10` | Version du règlement applicable | Règlement daté et signé | Règle à la date de demande / octroi / reprise | `LOAN-DEC-15` | Enregistrer date d'effet |
| `Q-11` | Taux et mode de remboursement | Contrat ou décision d'association | Règle 5 %, mois d'octroi, arrondi, capital résiduel | `LOAN-DEC-01..05` | Donner exemples datés |
| `Q-12` | Approbation, décaissement, remboursements | Pièces et journal transactionnel | Chacune des étapes possède-t-elle sa preuve ? | `LOAN-DEC-05/06/11/14` | Formaliser le circuit |
| `Q-13` | Historique 2026 | État arrêté et écarts documentés | 43/39, différence 0,13 EUR, statut source | `LOAN-DEC-09/10` | Trésorerie : HIST-001 |

Le fait qu'une réponse ait été saisie dans le prototype ne vaut pas contrôle, preuve ni approbation. **Seul le bureau/trésorerie habilité peut changer `PENDING` en `VALIDATED`.**

## 3. Questions de décision prioritaires

### 3.1 LOAN-DEC-07 : deux ans d'ancienneté

Questions à trancher formellement :

- Deux ans depuis quelle date : demande d'adhésion, admission effective, première cotisation, ou autre événement ?
- Les deux ans imposent-ils **une interdiction d'emprunt** ou une **instruction renforcée** ?
- Quelles dérogations sont recevables, et par qui ?
- Quid des membres anciens dont la date exacte d'adhésion est inconnue ?
- Un renouvellement d'adhésion ou une suspension interrompt-il le calcul ?

**Aucune formule d'éligibilité automatisée ne doit utiliser uniquement `joined_year`.**

### 3.2 LOAN-DEC-08 : garant et couverture

Questions à trancher :

- Une personne qui a déjà reçu la tontine doit-elle toujours produire un garant, même si sa propre cagnotte couvre le prêt ?
- Le « bon » correspond-il au capital initial, à la somme capital + intérêts futurs, ou à un autre engagement ?
- Que signifie « la cagnotte du bénéficiaire **ou** du garant » ? Choix exclusif, alternative ou cumul ?
- `1x` / `12x` : quel multiplicateur, quel mode de calcul et quelle période ?
- Quels engagements doivent entrer dans le total des garanties déjà données ?
- Quand une garantie est-elle libérée : remboursement intégral, règlement des intérêts, décision du bureau ?
- Un même prêt peut-il disposer de plusieurs garants ? Peut-on transférer ou remplacer une garantie ?
- Comment traiter une garantie dont les preuves manquent, en conservant la demande **à qualifier** ?

**Proposition de contrôle sans activation métier :**

```text
capacité_disponible_proposée
  = plafond_de_garantie_validé
    - engagements_de_garantie_actifs_validés
```

Le `plafond_de_garantie_validé` est actuellement **inconnu** ; la formule n'est qu'un contrat de conception à discuter.

### 3.3 LOAN-DEC-06/11/15 : gouvernance et preuves

Décider qui crée un dossier, vérifie les justificatifs, peut refuser ou approuver, déclenche le décaissement, corrige une erreur et audite l'historique. Déterminer pour chaque étape la pièce exigée, son stockage privé, sa date, sa version, sa durée de conservation et le responsable autorisé.

Sans cette décision, un dossier n'accède à aucun état `approved`, `disbursed` ou `active`.

## 4. Cas métier synthétiques pour la réunion

| Cas | Déclaration de départ | Inconnue / contrôle | Décision attendue |
| --- | --- | --- | --- |
| `CASE-01` | Membre adhérent depuis 18 mois, prêt souhaité | Les 2 ans bloquent-ils réellement ? | LOAN-DEC-07 |
| `CASE-02` | Membre adhérent depuis 36 mois, date exacte non prouvée | Justificatif manquant | LOAN-DEC-07 |
| `CASE-03` | Membre ayant déjà reçu la tontine | Garant requis et preuve ? | LOAN-DEC-08 |
| `CASE-04` | Membre n'ayant jamais reçu la tontine | Garant néanmoins nécessaire ? | LOAN-DEC-08 |
| `CASE-05` | Garant ayant déjà garanti deux autres prêts | Capacité résiduelle et libération ? | LOAN-DEC-08/14 |
| `CASE-06` | Cagnotte de référence de 1 000 EUR, paramètre 1x ou 12x | Aucun plafond déductible sans règle | LOAN-DEC-08 |
| `CASE-07` | Demande approuvée mais non décaissée | Ne pas considérer le montant comme en caisse sortie | LOAN-DEC-06/11 |
| `CASE-08` | Remboursement total en milieu de mois | Intérêt du mois = 0 dans règle Excel, mais date d'effet à décider | LOAN-DEC-01/03/04 |
| `CASE-09` | Prêt source `P002-26` remboursé 0,13 EUR au-delà du capital | Réserve, preuve et correction | LOAN-DEC-10 |

**Interdiction :** aucun cas synthétique n'identifie une vraie personne ou un garant réel, et aucune option n'est présentée comme décision approuvée.

## 5. Contrat de la nouvelle interface

### 5.1 Étape 2

Le panneau `Qualification métier - à confirmer` contient cinq champs déclaratifs :

1. Ancienneté et adhésion effective.
2. Tontine déjà perçue ou non, à confirmer.
3. Pièce de garantie annoncée ou absente.
4. Cagnotte et garanties déjà engagées, sans calcul de plafond.
5. Version du règlement et autorité approbatrice.

Les champs prennent des valeurs `unknown`, `declared`, `missing`, et, pour tontine, `yes` / `no`. Le compteur « X/5 renseignés » est un **compteur d'information déclarative**, pas une notation d'éligibilité.

### 5.2 Étape 3

Le récapitulatif présente :

- Capital envisagé, montant de remboursement hypothétique, capital restant en fin d'horizon, intérêts théoriques cumulés.
- Un tableau des intérêts de chaque mois, distingués d'intérêts encaissés.
- Les cinq points de qualification avec leurs valeurs déclaratives.
- Un avertissement de règle non approuvée et le bouton `Enregistrer un prêt réel - indisponible`.

Aucun nouvel état métier `eligible` ou `approved` n'est ajouté au backend. Toutes les valeurs sont **éphémères dans l'état React**, ne survivent pas à une nouvelle demande et ne sont pas envoyées à Supabase.

## 6. Recette isolée : PostgreSQL sans abonnement ni données réelles

### 6.1 Ce qui est effectivement préparé

| Fichier | But |
| --- | --- |
| `supabase/recette/00_bootstrap_local.sql` | Faux `auth.users`, faux rôles, trois membres `Mxxx-99`, RLS de l'annuaire, sentinelle d'isolement |
| `supabase/recette/10_loans_schema_local.sql` | Copie **sandbox uniquement** du schéma proposé par `30`, gardée par nom de DB et sentinelle |
| `supabase/recette/20_verify_schema_and_rls.sql` | Vérification de neuf tables financières, deux staging privés, GRANT/RLS, faux prêts, intérêts et journal append-only |
| `scripts/recette-loans-local.sh` | Démarre, teste et supprime un conteneur PostgreSQL éphémère |
| `.github/workflows/ci.yml` | Job autonome `db-recette`, sans secrets de production |

**Ce n'est pas une branche Supabase hébergée.** Le banc de recette PostgreSQL ne fournit pas Auth, PostgREST ni Storage de Supabase. Il valide les invariants SQL et la séparation des rôles en local, et autorise ensuite une vraie recette Supabase locale sur le Mac avec le CLI si nécessaire.

### 6.2 Vérification d'isolation avant chaque exécution

Le script SQL sandbox exige **simultanément** :

- Base portant le nom `ndjocka_loans_recette`.
- Table sentinelle `public.ndjocka_recette_only_sentinel` créée par le bootstrap fictif.

Sans ces conditions, le script `RAISE EXCEPTION` avant tout `CREATE TABLE` financier. Le document `30` original, lui, **conserve son propre verrou de non-activation**.

Le conteneur Docker n'expose aucun port TCP sur le Mac, n'utilise aucun secret utilisateur et disparaît à la fin de la vérification.

### 6.3 Commande de recette sur Mac (Docker/OrbStack)

Dans le dépôt à jour et depuis sa racine :

```bash
bash scripts/recette-loans-local.sh
```

Le script est **local uniquement** : il n'exécute ni `supabase db push`, ni `supabase migration up --linked`, ni une requête sur `rfsjnuvtbqqgxlkbpeee`.

Si Docker n'est pas installé, ne pas basculer le test sur la base distante : installer un moteur compatible ou utiliser la CI GitHub. <https://supabase.com/docs/guides/local-development>

### 6.4 Ce que cette recette doit prouver

- Les 9 tables et 2 tables de staging ont le schéma attendu.
- La RLS est activée et forcée sur les tables financières.
- `authenticated` ne possède aucun privilège SQL `INSERT/UPDATE/DELETE` sur les prêts.
- `anon` ne peut pas lire les tables financières ; staging privé invisible.
- Un administrateur actif synthétique peut lire les prêts de test.
- Un membre actif synthétique et un administrateur suspendu ne peuvent pas lire l'annuaire collectif ni les prêts.
- Remboursement de capital 400 EUR, intérêt théorique 30 EUR et intérêt encaissé 10 EUR restent dans des tables distinctes.
- L'historique des événements est append-only.
- Le schéma sandbox refuse de s'exécuter sur une base d'un autre nom.

**La CI ne vaut pas audit complet Supabase RLS/JWT en production.** Elle ne certifie pas les décisions d'octroi ni les 43 prêts Excel.

## 7. Gates à franchir avant un réel module financier

| Gate | Statut au 05/12/2026 | Preuve nécessaire |
| --- | --- | --- |
| Simulation UI | Recette visuelle de base réalisée ; qualification nouvelle à tester | Captures E2E / revue fonctionnelle |
| Qualification métier | PENDING | Réponses signées LOAN-DEC-06/07/08/11/15 |
| Calcul intérêt officiel | PENDING | LOAN-DEC-01/02/03/04/05, cas de centimes et dates validés |
| Historique | NO-GO | LOAN-DEC-09/10 ; HIST-001 (0,13 EUR) rapproché |
| Recette PostgreSQL isolée | Préparée dans GitHub | CI `db-recette` verte |
| Recette Supabase Auth/API isolée | Non encore réalisée | Tests JWT, Storage, API et RLS avec faux membres |
| Prêts et remboursements réels | NO-GO | Transaction serveur, audit, concurrence, idempotence, validation financière |
| Déploiement production | NO-GO | PV de recette et accord du bureau |

## 8. Modèle de décision prêt à faire compléter

```yaml
decision_id: LOAN-DEC-08
status: PENDING
scope: loans_and_guarantees
question: "Quel plafond et quel contrôle de garantie appliquer ?"
options_to_review:
  - "Capacité liée à la cagnotte du bénéficiaire"
  - "Capacité liée à la cagnotte du garant"
  - "Autre règle documentée dans le règlement"
  - "Multiplicateur 1x ou 12x, à arbitrer séparément"
approved_rule: null
minimum_evidence: []
approved_by: null
approved_at: null
effective_from: null
rule_version: null
exceptions_policy: null
required_tests: [CASE-03, CASE-04, CASE-05, CASE-06]
publication_authorized: false
next_action: "Faire valider les règles 13 à 15 du règlement par le bureau"
```

Le statut demeure `PENDING` jusqu'à décision expresse, et non jusqu'à saisie de cinq listes déroulantes dans la maquette.

## 9. Suite recommandée après cette PR

1. Obtenir l'arbitrage métier sur `LOAN-DEC-07` et `LOAN-DEC-08`, avec une personne responsable, une date et des preuves.
2. Examiner avec la trésorerie la disponibilité du registre des bénéficiaires, des engagements de garantie et des cagnottes arrêtées.
3. Conserver la simulation et l'instruction en lecture seule jusqu'au Go métier.
4. Réaliser une recette Supabase complète, localement ou dans une branche dédiée si ses éventuels frais ont été acceptés, puis vérifier Auth, RLS et API.
5. Traiter `HIST-001` et la date d'arrêté avant toute reprise historique.
6. Concevoir les commandes transactionnelles de brouillon, de décision, de décaissement et de remboursement.
7. Actualiser le rapport `33_NDJOCKA_LOANS_GO_NO_GO_AND_RELEASE_REPORT.md` après chaque jalon, sans confondre code vert et accord financier.

---

**Conclusion :** la qualification devient testable et traçable côté interface, le banc PostgreSQL est reproductible sans données privées, et la mise en service des prêts demeure délibérément **NO-GO** en l'absence de décisions métier.
