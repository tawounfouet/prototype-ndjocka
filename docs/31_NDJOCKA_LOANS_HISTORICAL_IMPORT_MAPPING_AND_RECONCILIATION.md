# 31 - NDJOCKA | Mapping de reprise historique et protocole de rapprochement des prêts

**Statut : DRAFT / DRY-RUN SPECIFICATION / NO-GO pour la publication financière**  
**Version : 0.1.0**  
**Date de l'analyse : 2026-12-04**  
**Projet : Les Amis du NDJOCKA**  
**Dépôt : `tawounfouet/prototype-ndjocka`**  
**Objet :** établir un protocole reproductible pour extraire, contrôler, rapprocher, faire approuver puis, ultérieurement, reprendre les prêts et remboursements historiques 2026 dans Supabase.

> **Aucune reprise comptable n'est effectuée par ce document.** Les décisions `LOAN-DEC-09` (date et source de référence), `LOAN-DEC-10` (anomalie `P002-26`) et `LOAN-DEC-16` (recette et mise en service) restent `PENDING`. Le script `30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` est volontairement non activable. Il ne faut ni supprimer son garde-fou ni exécuter des écritures de prêts dans la base contenant les membres réels sans décision formelle.

## 0. Résultat attendu et frontière du périmètre

La reprise doit livrer quatre produits distincts et vérifiables :

1. **Extraction traçable :** un lot lié à une version immuable du classeur, à une feuille et à une version du mapping.
2. **Staging privé :** les lignes source de prêts et remboursements, sans exposition par la Data API ni diffusion dans GitHub.
3. **Rapport de rapprochement :** preuves agrégées et par référence, anomalies non corrigées automatiquement, écarts explicités.
4. **Décision Go/No-Go :** validation datée et attribuée à des responsables avant toute publication dans les tables financières.

Le présent périmètre comprend exclusivement les **prêts et remboursements de capital** de l'onglet « PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE ». Il exclut les écritures de cotisation, repas, épargne, garanties non structurées, sanctions et intérêts réellement encaissés. Ces dernières ne peuvent pas être inventées à partir des champs de calcul.

### 0.1 Références de conception

- `docs/27_NDJOCKA_MEMBERS_2026_SOURCE_IMPORT_AND_ACCESS.md` : référentiel des 23 membres réels.
- `docs/28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md` : modèle métier, invariants, matrice IMP-001 à IMP-016.
- `docs/29_NDJOCKA_LOANS_BUSINESS_RULES_AND_DECISION_REGISTER.md` : 16 décisions encore `PENDING`, règles financières observées.
- `docs/30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` : projet SQL non exécuté, neuf tables publiques de prêts et staging privé.

Ne pas interpréter le statut technique d'un document ou d'une PR comme une approbation des règles financières.

## 1. Identification et gel de la source

| Propriété | Valeur observée |
| --- | --- |
| Nature du fichier | Classeur Excel `.xlsx` stocké dans Google Drive ; la connexion Drive expose son contenu de façon tabulaire |
| Nom du fichier | `Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx` |
| Identifiant Drive | `1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W` |
| Empreinte SHA-256 vérifiée | `915dc5b5ea7f3aa1ca51cdb16097d5110c1c2e379a5a25745c183287d73cd15d` |
| Feuille canonique de ce lot | « PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE » |
| Exercice des identifiants | `-26` |
| Versions du mapping | `ndjocka-loans-import-v0.1.0` (proposée, non encore exécutée) |
| Table des membres cible | `public.ndjocka_members`, 23 références `M001-26` à `M023-26` |
| Projet Supabase existant | `ndjocka-supabase` / `rfsjnuvtbqqgxlkbpeee` |
| Date d'arrêté comptable certifiée | **Non déterminée** - `LOAN-DEC-09 PENDING` |

La feuille de paramètres du classeur indique un dernier mois arrêté au **01/10/2026**, une situation au **01/11/2026** et une dernière mise à jour déclarée au **08/11/2026**. L'historique des remboursements contient des dates de novembre 2026. **Ne pas remplacer ces trois repères différents par une date d'arrêté fictive.**

### 1.1 Conditions de figement du lot

- Récupérer la version **exacte** du fichier et revérifier sa valeur SHA-256.
- Si l'empreinte change, créer un **nouveau lot** et refaire tous les contrôles, même si les effectifs semblent inchangés.
- Enregistrer `source_document_ref`, `source_sheet`, `source_sha256`, `mapping_version`, identité de l'opérateur, date d'extraction et statut `prepared`.
- Laisser `source_as_of_date` à `NULL` tant que `LOAN-DEC-09` n'est pas validée.
- Ne pas committer le fichier Excel, les exports contenant des personnes, ni les `raw_values` individuels dans GitHub.
- Ne pas interpréter les dates de modification du fichier comme une attestation de trésorerie.

## 2. Délimitation des plages et constat de volumétrie

Les indices de ligne ont été relevés dans l'extraction consultée. Le numéro de ligne Excel indiqué ci-dessous utilise la numérotation usuelle, en commençant à 1.

| Bloc | En-tête | Emplacements prévus | Lignes effectivement renseignées dans l'extraction |
| --- | --- | --- | --- |
| Prêts octroyés | Ligne **7** | **8 à 207**, soit 200 places | **8 à 50**, soit 43 prêts |
| Remboursements | Ligne **214** | **215 à 514**, soit 300 places | **215 à 253**, soit 39 remboursements |

**Règle d'extraction :** lire toute la plage prévue, conserver une ligne seulement si son identifiant métier est au format attendu **et** si les champs essentiels de cette ligne sont renseignés. Les 157 places de prêt et 261 places de remboursement non utilisées ne représentent pas des opérations.

**Ne pas interrompre un import futur après 43 ou 39 lignes** si une nouvelle version contient des opérations plus bas dans les blocs : scanner toute la plage et produire une exception pour toute ligne partiellement remplie.

### 2.1 Grammaire des clés source

- Prêt : `^P[0-9]{3}-26$` ; dans le lot inspecté, `P001-26` à `P043-26`.
- Remboursement : `^R[0-9]{3}-26$` ; dans le lot inspecté, `R001-26` à `R039-26`.
- Membre : `^M[0-9]{3}-26$` ; la référence doit correspondre exactement à la clé du référentiel.
- L'identifiant source d'un prêt et l'identifiant serveur `uuid` doivent rester deux champs **distincts**.
- Aucune association par similarité de nom, ordre de ligne, courriel ou numéro de téléphone.
- Toute variation de convention d'identifiant doit entraîner une nouvelle version de mapping, et non une correction silencieuse.

## 3. Mapping prêt - colonnes Excel vers modèle Supabase

**Origine :** ligne d'en-tête 7, colonnes Excel **A à M**. Les colonnes H à K sont des valeurs de contrôle calculées ou reprises par le classeur, et non des mouvements élémentaires.

| Colonne | En-tête exact dans la source | Champ de staging / cible proposée | Transformation | Nature |
| --- | --- | --- | --- | --- |
| **A** | `ID PRÊT` | staging `source_ref` ; cible `ndjocka_loans.source_ref` et éventuellement `loan_ref` | Texte conservé, unicité contrôlée | Clé métier source |
| **B** | `ID MEMBRE` | staging `member_ref_raw` ; cible `ndjocka_loans.member_ref` | FK exacte sur `ndjocka_members.member_ref` | Clé métier source |
| **C** | `DATE DU PRÊT` | staging `source_loan_date_iso` ; cible `granted_on` **sous réserve** | Lire date ISO sans la décaler de fuseau | Date saisie |
| **D** | `CAPITAL ACCORDÉ €` | staging `source_principal_cents` ; cible `principal_initial` | Décimal en euros, conversion exacte en centimes | Montant source |
| **E** | `ÉCHÉANCE` | staging `source_due_date_iso` ; cible `due_on` | Conserver `NULL` si vide | Champ métier non renseigné dans ce lot |
| **F** | `OBJET / COMMENTAIRE` | staging `source_purpose` ; cible `purpose` | Conserver `NULL` si vide | Texte métier non renseigné dans ce lot |
| **G** | `CONTRÔLE` | staging `source_control` | Vérification secondaire, **pas** décision d'approbation | Contrôle du classeur |
| **H** | `NOM COMPLET DU MEMBRE` | staging privé facultatif ; **aucun champ de clé** | Ne jamais utiliser pour résoudre le bénéficiaire ; ne pas publier | Libellé dérivé / donnée personnelle |
| **I** | `CAPITAL REMBOURSÉ €` | staging `source_repaid_control_cents` | Valeur agrégée de contrôle ; recalculer depuis les remboursements | Contrôle dérivé |
| **J** | `RESTE À REMBOURSER €` | staging `source_balance_control_cents` | Valeur agrégée à rapprocher ; ne pas la substituer au solde transactionnel | Contrôle dérivé |
| **K** | `ÉTAT DU PRÊT` | staging `source_status` ; cible `source_status` | Conserver `OUVERT` ou `SOLDÉ` comme statut **d'origine** | Statut source |
| **L** | `RANG (TECHNIQUE)` | Aucun champ comptable | Ignorer | Technique |
| **M** | `PRÊTS OUVERTS (TECH.)` | Aucun champ comptable | Ignorer | Technique |

**Important :** dans l'extraction consultée, les **43 champs ÉCHÉANCE et 43 champs OBJET / COMMENTAIRE sont vides**. Le modèle SQL 30 permet `due_on` et `purpose` nuls ; ne pas générer une échéance de six ou douze mois et ne pas inventer le motif.

Autres champs du modèle 30 sans provenance prouvée pour l'historique : `request_id`, `disbursed_on`, `created_by`, `monthly_rate_fraction`, `rule_version` et preuves de décaissement. Les renseigner uniquement si des documents complémentaires fiables ou une décision de migration autorisent leur valeur.

La colonne D est expressément libellée en euros. L'affectation de `currency_code = 'EUR'` à la cible doit être enregistrée dans le mapping validé, en cohérence avec `LOAN-DEC-01`. Ne pas imposer un taux de 5 % à chaque prêt à partir du seul paramètre général du classeur.

### 3.1 Conversion du statut source

| Source Excel | Statut candidat dans `ndjocka_loans` | Condition |
| --- | --- | --- |
| `OUVERT` | `active` | Seulement si l'état d'ouverture et le décaissement sont validés dans l'arrêté |
| `SOLDÉ` | `settled` | Seulement après rapprochement du capital, des écritures et des exceptions |
| Absent ou inconnu | Aucun | Ligne bloquée ou réservée, pas de valeur par défaut |

Le statut `source_status` est conservé **tel quel** même lorsque la conversion vers l'état métier a été approuvée. Le contrôle `OK` dans la colonne G ne vaut pas autorisation de décaissement ni certification des montants.

## 4. Mapping remboursement - colonnes Excel vers modèle Supabase

**Origine :** ligne d'en-tête 214, colonnes Excel **A à K**.

| Colonne | En-tête exact dans la source | Champ de staging / cible proposée | Transformation | Nature |
| --- | --- | --- | --- | --- |
| **A** | `ID REMBOURSEMENT` | staging `source_ref` ; cible `ndjocka_loan_principal_repayments.source_ref` | Texte unique, conservé dans le lot | Clé source |
| **B** | `ID PRÊT` | staging `source_loan_ref` ; cible `loan_id` | Résoudre la référence du prêt par `ndjocka_loans.source_ref`, jamais par son libellé | Relation |
| **C** | `ID MEMBRE (AUTO)` | staging `source_member_ref_auto` | Comparer au membre du prêt, **sans** en déduire une autre FK | Contrôle dérivé |
| **D** | `DATE DU REMBOURSEMENT` | staging `source_paid_on_iso` ; cible `paid_on` | Date ISO, pas de décalage temporel | Date source |
| **E** | `CAPITAL REMBOURSÉ €` | staging `source_repaid_principal_cents` ; cible `principal_amount` | Conversion exacte en centimes, montant strictement positif | Montant élémentaire |
| **F** | `CONTRÔLE` | staging `source_control` | Conserver comme indice, sans présumer d'absence d'anomalie | Contrôle source |
| **G** | `NOM COMPLET DU MEMBRE` | Staging privé facultatif ; pas de rattachement | Ne pas mettre en logs, export public ou requête du frontend | Libellé sensible |
| **H** | `CAPITAL INITIAL €` | staging `source_initial_control_cents` | Comparaison avec le prêt de référence | Contrôle dérivé |
| **I** | `SOLDE APRÈS PAIEMENT €` | staging `source_balance_after_control_cents` | Recalculer dans l'ordre des dates / événements validé | Contrôle dérivé |
| **J** | `INTÉRÊTS DU MOIS €` | staging `source_interest_month_control_cents` | **Ne pas importer comme intérêt encaissé** | Calcul dérivé |
| **K** | `SOLDE ACTUEL DU PRÊT €` | staging `source_current_balance_control_cents` | Contrôle de rapprochement, non écriture | Contrôle dérivé |

Dans ce lot, **neuf lignes de remboursement présentent une valeur non nulle** dans `INTÉRÊTS DU MOIS €`. Il s'agit d'une information de calcul du classeur ; cette présence **ne prouve pas** que les sommes ont été encaissées. Ne créer aucune ligne dans `ndjocka_loan_interest_receipts` sans preuve de versement réel.

La cible `ndjocka_loan_principal_repayments` doit recevoir `source_kind = 'historical'`, `source_ref` et `import_batch_id`, **uniquement lors de la publication approuvée**. La date `recorded_at` générée au moment de l'import ne doit pas être présentée comme date historique de versement.

## 5. Règles de transformation et de validation

### 5.1 Montants et dates

- Convertir **exactement** la représentation source en centimes entiers ou en `Decimal` avant stockage en `numeric(14,2)`.
- Refuser un montant non numérique, des séparateurs ambigus, une valeur négative ou plus de deux décimales sans règle explicite.
- Conserver une trace brute de la représentation source dans le staging privé.
- Interpréter les champs de dates source en dates civiles `YYYY-MM-DD` ; ne pas appliquer un décalage UTC susceptible de modifier le jour.
- Conserver `NULL` pour les champs absents ; `0` et `NULL` ne sont pas interchangeables.
- Ne pas extrapoler une échéance, un taux individualisé, un garant ou une date de décaissement.
- Si un montant de remboursement est supérieur au capital restant, **lever une exception**, sans tronquer la valeur source pour satisfaire la contrainte cible.
- Ne pas assimiler `CONTRÔLE = OK` à une validation financière.

### 5.2 Intégrité référentielle

1. Chaque prêt renseigné doit porter un ID unique et un membre `Mxxx-26` présent dans l'annuaire.
2. Chaque remboursement renseigné doit porter un ID unique et référencer **un et un seul** prêt de ce lot.
3. `ID MEMBRE (AUTO)` du remboursement doit être cohérent avec le `member_ref` du prêt référencé.
4. La date du remboursement ne doit pas précéder la date du prêt, hors réserve explicitement documentée.
5. Les valeurs dérivées doivent être rapprochées des écritures élémentaires, non recopiées comme une deuxième transaction.
6. Les éventuelles lignes partiellement remplies dans la plage de 200/300 doivent être signalées, pas ignorées silencieusement.

### 5.3 Nomenclature des issues de qualité

| Code | Critère | Sévérité proposée | Effet sur la reprise |
| --- | --- | --- | --- |
| `DQ-001` | Référence de prêt manquante ou dupliquée | BLOCKER | Rejeter / isoler la ligne |
| `DQ-002` | Référence membre inexistante | BLOCKER | Aucune association par nom |
| `DQ-003` | Remboursement sans prêt parent | BLOCKER | Aucune création de prêt fictif |
| `DQ-004` | Date invalide ou antérieure au prêt | BLOCKER / REVIEW | Instruction et preuve |
| `DQ-005` | Capital ou remboursement non positif / non décimal | BLOCKER | Corriger la source ou documenter |
| `DQ-006` | Somme des paiements différente de `CAPITAL REMBOURSÉ` | BLOCKER / REVIEW | Rapprochement par prêt |
| `DQ-007` | `capital - payé` différent du reste source | BLOCKER / REVIEW | Cas `P002-26` |
| `DQ-008` | Statut `OUVERT` / `SOLDÉ` incohérent avec le capital | REVIEW | Qualifier statut, clôture |
| `DQ-009` | Identifiant membre auto du paiement différent de celui du prêt | BLOCKER | Vérification de l'affectation |
| `DQ-010` | Ligne partiellement renseignée hors extraction nominale | REVIEW | Contrôle du bloc complet |
| `DQ-011` | Échéance ou motif absent | DATA_GAP | Conserver `NULL`, bloquer seulement si règle future le requiert |
| `DQ-012` | Taux, date d'effet ou date d'arrêté non justifiés | DECISION_REQUIRED | Ne pas calculer des intérêts certifiés |
| `DQ-013` | Montant `INTÉRÊTS DU MOIS` sans preuve d'encaissement | SEPARATION_REQUIRED | Ne pas créer de reçu d'intérêt |
| `DQ-014` | Empreinte source ou version de mapping divergente | BLOCKER | Nouveau lot et nouveau dry-run |
| `DQ-015` | Statut ou approbation déduits seulement de `CONTRÔLE = OK` | BLOCKER | Décision manuelle requise |
| `DQ-016` | Historique du cahier ajouté en double | BLOCKER | Exclure archives non liées |

Les sévérités sont **proposées** ; le modèle de décision final doit être validé par la trésorerie et le commanditaire.

## 6. Rapport de rapprochement calculé sur l'extraction consultée

### 6.1 Volumes et qualité des liens

| Test | Résultat observé | Commentaire |
| --- | ---: | --- |
| Emplacements de prêt du modèle Excel | 200 | Capacité, pas nombre de transactions |
| Prêts effectivement renseignés | **43** | 43 IDs distincts |
| Prêts avec référence membre présente | **43** | Aucun membre inconnu dans l'annuaire source 2026 |
| Emprunteurs distincts | **15** | Références, pas noms |
| Statut source `OUVERT` | **13** | Non certifié au jour du déploiement |
| Statut source `SOLDÉ` | **30** | Non certifié au jour du déploiement |
| Prêts sans remboursement inscrit | **12** | Ne pas confondre avec 13 prêts ouverts |
| Prêts ayant au moins un remboursement | **31** | Une ou plusieurs écritures |
| Emplacements de remboursement du modèle Excel | 300 | Capacité |
| Remboursements effectivement renseignés | **39** | 39 IDs distincts |
| Remboursements sans prêt correspondant | **0** | Liens vérifiés dans cette extraction |
| IDs membre auto divergents sur remboursement | **0** | Cohérents avec le prêt |
| Remboursements datés avant leur prêt | **0** | Contrôle effectué sur les valeurs consultées |
| Lignes actives avec `CONTRÔLE = OK` | 43 prêts + 39 paiements | `OK` n'est pas une certification |
| Prêts sans échéance renseignée | **43** | Conserver `NULL` |
| Prêts sans objet/commentaire renseigné | **43** | Conserver `NULL` |
| Remboursements avec intérêt mensuel calculé non nul | **9** | Pas de preuve d'encaissement |

Les dates des prêts renseignés vont de **janvier à octobre 2026** ; celles des remboursements de **mars à novembre 2026**.

### 6.2 Rapprochement en centimes exacts

| Agrégat | Valeur source observée |
| --- | ---: |
| Capital initial, somme des 43 prêts | **50 568,93 €** |
| Capital remboursé, somme des contrôles cumulés des 43 prêts | **33 469,91 €** |
| Capital remboursé, somme des 39 mouvements élémentaires | **33 469,91 €** |
| Reste à rembourser, somme des 43 cellules source | **17 099,15 €** |
| Solde arithmétique `accordé - remboursé` | **17 099,02 €** |
| Différence `somme des restes source - solde arithmétique` | **+0,13 €** |

La concordance globale entre les contrôles cumulés et les 39 paiements **ne supprime pas** la divergence entre les soldes de prêt. Le rapport doit confronter les résultats **par identifiant**, pas uniquement les totaux.

### 6.3 Exception bloquante HIST-001 / P002-26

| Champ | Valeur |
| --- | ---: |
| Capital accordé | 52,50 € |
| Capital remboursé (contrôle source) | 52,63 € |
| Somme des mouvements de remboursement associés | 52,63 € |
| Reste source affiché | 0,00 € |
| Solde arithmétique brut | **-0,13 €** |
| Écart `reste affiché - solde arithmétique` | **+0,13 €** |
| Statut | `PENDING - LOAN-DEC-10` |

**Action :** identifier la pièce d'origine et la ventilation exacte du montant auprès de la trésorerie. Hypothèses possibles à **instruire sans en retenir aucune** : trop-perçu de capital, intérêt mélangé au principal, arrondi, correction d'écriture ou erreur de saisie.

**Interdictions :** ne pas modifier silencieusement les `52,63 €` en `52,50 €` ; ne pas réduire automatiquement les remboursements ; ne pas injecter un solde négatif comme dette résiduelle ; ne pas présenter le solde de `17 099,15 €` comme certifié. La réservation d'une exception avec preuve et décision datée est requise pour un import avec réserve.

### 6.4 Pourquoi `CONTRÔLE = OK` ne clôt pas HIST-001

L'extraction indique `OK` pour les **43 prêts et 39 remboursements**, y compris les écritures liées à `P002-26`, tout en contenant un excédent de remboursement de `0,13 €`. Le contrôle du classeur n'est donc pas suffisant pour certifier indépendamment l'égalité `capital initial = remboursements + reste`.

## 7. Modèle de staging privé et de lot

Le document 30 propose :

- `public.ndjocka_loan_import_batches` : version de source, hash, mapping, statut, date de situation et validation.
- `ndjocka_staging.loan_source_rows` : lignes prêt avec `batch_id`, `source_row`, `source_ref`, `member_ref_raw` et `raw_values`.
- `ndjocka_staging.repayment_source_rows` : lignes remboursement avec `batch_id`, `source_row`, `source_ref`, `source_loan_ref` et `raw_values`.
- `public.ndjocka_loan_import_issues` : exceptions **expurgées** de données personnelles.

Ce modèle SQL est encore **DRAFT** et n'a pas été appliqué à la base réelle. Son verrou d'activation doit rester en place.

### 7.1 Convention d'extraction dans `raw_values` (proposée)

Afin de rendre les comparaisons déterministes, conserver une représentation **normalisée** en plus de la trace source dans le staging privé.

**Prêt :**

```json
{
  "source_loan_date_iso": "YYYY-MM-DD",
  "source_principal_cents": 100000,
  "source_due_date_iso": null,
  "source_purpose": null,
  "source_control": "OK",
  "source_repaid_control_cents": 40000,
  "source_balance_control_cents": 60000,
  "source_status": "OUVERT"
}
```

**Remboursement :**

```json
{
  "source_member_ref_auto": "M001-26",
  "source_paid_on_iso": "YYYY-MM-DD",
  "source_repaid_principal_cents": 40000,
  "source_control": "OK",
  "source_interest_month_control_cents": null
}
```

**Ces deux blocs sont des exemples de structure avec chiffres synthétiques et dates placeholders**, pas des extraits de membres ou de transactions du classeur.

Ne jamais insérer dans une colonne d'import visible depuis le frontend un nom, une adresse, un courriel ou un numéro de téléphone provenant de champs dérivés. Si une valeur brute nominative est conservée pour preuve de rapprochement, elle reste exclusivement dans le staging privé et sous une politique de conservation approuvée.

### 7.2 Calculs et rapport provisoire à produire

Pour chaque `source_ref` prêt :

```text
capital_initial_cents = colonne D des prêts
principal_paye_cents = somme(colonne E des remboursements ayant ID PRÊT = source_ref)
controle_rembourse_cents = colonne I des prêts
controle_reste_cents = colonne J des prêts

delta_rembourse_cents = principal_paye_cents - controle_rembourse_cents
solde_brut_cents = capital_initial_cents - principal_paye_cents
delta_solde_cents = controle_reste_cents - solde_brut_cents
```

Les calculs doivent s'effectuer en centimes entiers (ou en `Decimal` exact) et ne pas écraser les chiffres de contrôle source.

**Rapport attendu :** nombre de lignes, nombre de liens, totaux, répartition des états, liste des références problématiques, champs à qualifier, date source/arrêté, hash, mapping, responsable, horodatage, statut de gate et prochaine action. Produire une vue publique **agrégée et sans PII**, et conserver la revue détaillée dans l'espace privé de la trésorerie.

## 8. Pipeline opératoire contrôlé

| Étape | Action et contrôles | Statut de sortie proposé | Effet sur les prêts réels |
| --- | --- | --- | --- |
| **S0 - Source** | Capturer le fichier, hash et onglet ; vérifier les 23 membres et le format des clés | `prepared` | Aucun |
| **S1 - Extraction** | Scanner les 200/300 places, isoler 43/39 lignes renseignées, consigner le numéro Excel | `prepared` | Aucun |
| **S2 - Normalisation** | Convertir dates et montants, conserver les valeurs brutes et les champs inconnus | `prepared` | Aucun |
| **S3 - Staging** | Charger les lignes dans une base de recette isolée avec RLS / permissions privées | `dry_run` | Aucun |
| **S4 - Rapprochement** | IMP-001 à IMP-016, DQ-001 à DQ-016, HIST-001, contrôles par prêt et totaux | `review_requested` | Aucun |
| **S5 - Décisions** | Trésorerie : valider version de source, arrêté, correction ou réserve, preuves et signataires | `approved` ou `rejected` | Aucun |
| **S6 - Publication** | Sur autorisation distincte, transaction atomique, FK réelles, références source et journal | `published` | Création des prêts et paiements historiques |
| **S7 - Contre-rapprochement** | Recalculer totaux et états depuis la base, comparer aux chiffres approuvés | Rapport de recette signé | Pas de correction implicite |
| **S8 - Exploitation** | Activer d'abord la consultation administrateur, puis les écritures seulement après décision métier | Release Go/No-Go | Conditionnel |

**L'exécution doit s'arrêter à S0-S2** tant que les tables de staging n'existent pas dans une recette autorisée. Le présent document **n'exécute** aucune étape S3-S8.

### 8.1 Idempotence

- Identité unique de lot candidate : `source_sha256 + source_sheet + mapping_version`.
- Identité unique de prêt : `source_ref` dans son périmètre source, avec contrôle d'unicité sur la cible.
- Identité unique de remboursement : `source_ref` dans son périmètre source, avec résolution préalable du prêt.
- Relancer le même lot ne doit jamais dupliquer un prêt, un principal remboursé, un intérêt ni un événement.
- Une nouvelle version du classeur **n'écrase pas** des écritures historiques déjà publiées. Tout delta doit devenir un nouveau changement documenté et validé.
- Si le lot échoue, l'ensemble des écritures de publication doit être annulé atomiquement ; la preuve du dry-run doit rester conservée séparément.

## 9. Rapport de tests de conformité (IMP-001 à IMP-016)

| Test du document 28 | Résultat de la vérification source | Décision d'import |
| --- | --- | --- |
| **IMP-001** - 23 membres présents | 23 membres dans la base, références uniques `M001-26` à `M023-26` | Référence disponible, habilitations à conserver |
| **IMP-002** - Prêts et IDs uniques | **43 / 43 uniques** | OK technique source |
| **IMP-003** - Remboursements et IDs uniques | **39 / 39 uniques** | OK technique source |
| **IMP-004** - Nombre d'emprunteurs | **15** | OK technique source |
| **IMP-005** - Statuts source | **13 OUVERT + 30 SOLDÉ** | À certifier avant conversion |
| **IMP-006** - Paiements orphelins | **0** | OK technique source |
| **IMP-007** - Capital accordé | **50 568,93 €** | À certifier |
| **IMP-008** - Capital remboursé | **33 469,91 €**, identique au total des mouvements | À certifier |
| **IMP-009** - Soldes affichés | **17 099,15 €** | Non certifié, HIST-001 |
| **IMP-010** - Solde par différence | **17 099,02 €** | Divergence de 0,13 € |
| **IMP-011** - Anomalie HIST-001 | `P002-26`, excès de remboursement de **0,13 €** | **BLOCKER** |
| **IMP-012** - Second passage du même lot | Non exécuté | À tester en recette |
| **IMP-013** - Aucun changement des membres | Aucun import de prêt dans la base à ce stade | À tester à la publication |
| **IMP-014** - Séparation fictif / réel | Modèle distinct, aucune écriture de prêt réel effectuée | Vérifier les flux UI au déploiement |
| **IMP-015** - Traçabilité de lot | Hash et mapping documentés, lot DB non créé | À implémenter |
| **IMP-016** - Staging privé / RLS | Spécifié dans le document 30, **non migré** | À auditer en recette |

Un `OK technique source` signifie uniquement que les validations de lecture et de cohérence mentionnées ont réussi. **Il ne constitue pas un Go d'import.**

### 9.1 Contrôles additionnels recommandés

| ID | Test | Attendu |
| --- | --- | --- |
| `IMP-017` | 43 prêts avec échéance absente | Conserver `NULL`, pas de durée fabriquée |
| `IMP-018` | 43 prêts sans commentaire d'objet | Conserver `NULL`, question métier séparée |
| `IMP-019` | 9 lignes avec intérêt mensuel calculé non nul | Zéro reçu d'intérêt créé sans preuve d'encaissement |
| `IMP-020` | Remboursements avant date du prêt | 0 dans cette extraction ; rejeter une nouvelle occurrence |
| `IMP-021` | Membre auto incohérent sur remboursement | 0 dans cette extraction ; bloquer si non nul |
| `IMP-022` | Changement d'empreinte du classeur | Nouveau lot, revérification complète |
| `IMP-023` | Exécution concurrente / double publication | Unicité, verrou, une seule transaction |
| `IMP-024` | Contrôle de provenance des archives du cahier | Aucune écriture dupliquée |
| `IMP-025` | Contrôle de visibilité RLS | Aucun membre ordinaire ni anonyme n'accède aux prêts d'autrui |
| `IMP-026` | Contrôle de restauration après échec | Pas de demi-import ni écriture orpheline |

## 10. Mesures de confidentialité et de sécurité

- Le projet Supabase existant contient **23 fiches réelles de membres**. La Preview Vercel pointe vers cette ressource ; Preview ne doit donc pas être considérée comme environnement de recette isolé.
- Les futures tables de staging `ndjocka_staging` doivent être dans un schéma **non exposé par PostgREST**, sans privilèges `anon` / `authenticated`, avec RLS activée selon le document 30.
- Les tables métier exposées par la Data API doivent disposer d'une RLS explicite ; lecture limitée aux administrateurs actifs tant que les permissions plus fines sont en attente.
- Les fonctions de migration ou de paiement ne doivent pas être appelables librement depuis le navigateur ou avec une clé `VITE_*`.
- La clé `service_role` et les secrets PostgreSQL ne doivent jamais être publiés, copiés dans un bundle Vite, ajoutés dans le présent document ou journalisés.
- Les noms et coordonnées de la feuille Excel, ses garants et les détails de domiciliation ne doivent pas apparaître dans les rapports GitHub ou de CI.
- Les preuves d'approbation, éventuels reçus et journaux privés doivent être conservés dans un stockage protégé, selon une politique de conservation validée.
- Les fichiers de staging et exports locaux contenant des données personnelles doivent rester hors Git, avec accès limité et nettoyage après qualification.
- Les tests E2E publics doivent utiliser des membres et prêts **synthétiques**, et non la liste réelle.

## 11. Décisions métier bloquantes et matrice Go/No-Go

| Gate | Dépendances | Go uniquement si | No-Go si |
| --- | --- | --- | --- |
| **G0 - Extraction** | Source exacte, hash, mapping | Fichier gelé, lignes identifiées, valeurs brutes traçables | Hash divergent ou plage incorrecte |
| **G1 - Staging recette** | `LOAN-DEC-16` | Recette isolée, migration revue, accès privé et sauvegarde | Staging exposé ou test sur les données réelles non autorisé |
| **G2 - Rapprochement** | `LOAN-DEC-09/10`, `HIST-001` | Arrêté identifié, écarts résolus ou réserves signées, totaux justifiés | Différence de 0,13 € régularisée sans preuve |
| **G3 - Publication historique** | `LOAN-DEC-01/05/09/10/11/16` | Validation trésorerie + technique, import atomique et audit | Conversion des statuts, dates ou paiements par défaut non validés |
| **G4 - Consultation réelle** | `LOAN-DEC-06/12/16` | Contrôles RLS, identité admin, absence de fuite entre membres | Annuaire ou prêts visibles en anonyme |
| **G5 - Nouvelles écritures** | `LOAN-DEC-01..08` et `11/14/15/16` | Règles de prêt, échéances, garanties, remboursements et workflow approuvés | Fonctions de calcul ou approbation non arbitrées |

**État au 04/12/2026 :** G0 documenté et à confirmer sur fichier gelé ; G1 à G5 **NO-GO**. Aucune signature métier formelle n'a été fournie dans cette étude.

### 11.1 Registre de décision pour la trésorerie

| Sujet | État | Action attendue |
| --- | --- | --- |
| `LOAN-DEC-09` - arrêté et version source | PENDING | Choisir le dernier instant certifié et geler le fichier |
| `LOAN-DEC-10` - `P002-26` | PENDING | Expliquer et documenter les 0,13 € |
| `LOAN-DEC-01` - devise et arrondis | PENDING | Confirmer représentation monétaire et arrondi |
| `LOAN-DEC-05` - affectation des paiements | PENDING | Séparer principal, intérêt reçu et autres flux |
| `LOAN-DEC-06` - acteurs autorisés | PENDING | Désigner les responsables d'import et d'approbation |
| `LOAN-DEC-11` - pièces de preuve | PENDING | Définir les justificatifs attendus |
| `LOAN-DEC-16` - recette et sauvegarde | PENDING | Valider environnement isolé et plan de restauration |

## 12. Livrables attendus pour une future exécution

| Livrable | Format proposé | Caractère sensible |
| --- | --- | --- |
| Manifeste de lot (SHA, mapping, onglet, dates, auteur) | JSON privé | Faible, mais journaliser sans secret |
| Extraction brute des lignes source | XLSX/CSV/JSON **privé** | Potentiellement personnel |
| Staging normalisé | PostgreSQL, schéma `ndjocka_staging` | Potentiellement personnel |
| Rapport de comptage et totaux | Markdown sans PII | Publiable après revue |
| Registre d'anomalies par référence | DB privée + synthèse expurgée | Financier / confidentiel |
| Décision de trésorerie / preuves de réserve | PV ou document signé, accès restreint | Sensible |
| Requête de contre-rapprochement | Script SQL de lecture seule | Publier uniquement des agrégats |
| Tests de second passage, rollback et RLS | CI de recette isolée | Anonymiser toute trace |

### 12.1 Résumé d'acceptation à signer (modèle)

```yaml
import_batch:
  source_document_ref: "1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W"
  source_sha256: "915dc5b5ea7f3aa1ca51cdb16097d5110c1c2e379a5a25745c183287d73cd15d"
  source_sheet: "PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE"
  mapping_version: "ndjocka-loans-import-v0.1.0"
  source_as_of_date: null
  expected_loans: 43
  expected_repayments: 39
reconciliation:
  principal_granted_eur: "50568.93"
  principal_repaid_eur: "33469.91"
  source_outstanding_eur: "17099.15"
  arithmetic_outstanding_eur: "17099.02"
  unresolved_difference_eur: "0.13"
  open_issue_ids: ["HIST-001"]
approval:
  status: "PENDING"
  responsible_treasurer: null
  business_approver: null
  technical_reviewer: null
  approved_at: null
  signed_evidence_ref: null
publication:
  executed: false
  executed_at: null
  published_loans: 0
  published_repayments: 0
```

**Ce bloc est un formulaire de décision prérempli avec les constats de l'extraction ; il ne constitue pas un PV de validation.**

## 13. Prochaines étapes du projet

1. Faire confirmer par la trésorerie l'empreinte du fichier, la date d'arrêté et l'explication de `P002-26`.
2. Transformer le projet SQL 30 en migrations **revues et testées exclusivement en recette isolée**, sans supprimer prématurément le verrou du document de conception.
3. Implémenter l'extracteur reproductible, le stockage privé du lot, les tests de qualité et le rapport de dry-run sans données personnelles dans les journaux.
4. Documenter les exceptions et recueillir l'autorisation explicite de reprise.
5. Reprendre ensuite uniquement les écritures approuvées, par transaction atomique, puis effectuer le contre-rapprochement.
6. Utiliser `32_NDJOCKA_LOANS_FRONTEND_VERTICAL_SLICE_AND_E2E_TESTS.md` pour concevoir les écrans de consultation et les parcours d'écriture conditionnels.
7. Terminer par le `33_NDJOCKA_LOANS_GO_NO_GO_AND_RELEASE_REPORT.md`, après preuves de sécurité, de calcul et d'exploitation.

---

**Conclusion :** la source contient **43 prêts**, **39 remboursements** et **23 membres référencés**, avec une différence identifiée de **0,13 €** sur le prêt `P002-26`. Les écritures et le solde historique ne sont pas certifiés. Le protocole vise à produire un **dry-run reproductible, une décision financière traçable et un import idempotent**, sans transformer l'existant en vérité comptable par simple copie de cellules Excel.
