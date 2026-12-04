# 29 - NDJOCKA | Règles métier des prêts et registre des décisions

**Statut : DRAFT - RÈGLES NON VALIDÉES / DECISIONS PENDING**  
**Version : 0.1.0**  
**Date de cadrage : 2026-12-04**  
**Projet : Les Amis du NDJOCKA**  
**Dépôt : `tawounfouet/prototype-ndjocka`**  
**Prédécesseur : `docs/28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md`**  
**Objet :** établir un référentiel traçable des règles de prêt, séparer les constats de la source des options de conception, recueillir les décisions du commanditaire et conditionner la mise en service des écritures financières.

> IMPORTANT : une règle observée dans le classeur de gestion 2026 n'est pas automatiquement une règle contractuelle approuvée. Le présent document n'autorise aucun décaissement, remboursement, changement de rôle, import comptable ni mutation Supabase.

## 0. Synthèse exécutive et périmètre de décision

L'objectif est de connecter l'assistant Prêts React aux **23 membres** de `ndjocka_members` et, après réconciliation, aux **43 prêts et 39 remboursements** du classeur 2026, sans mélanger les simulations et les mouvements comptables. La référence financière actuelle reste la feuille source à qualifier.

Trois niveaux sont obligatoirement distingués :

1. **OBSERVÉ** : texte, formule, paramètre ou valeur effectivement retrouvé dans la source Excel ou le code.
2. **PROPOSÉ** : hypothèse de conception, option d'interface ou règle technique à soumettre aux responsables métier.
3. **VALIDÉ** : décision explicite portant une réponse, un décideur autorisé, une date, une preuve versionnée, une date d'effet et un périmètre d'application.

**Décision de pilotage actuelle : NO-GO pour les écritures de prêts réels.** La consultation de l'annuaire avec RLS, les écrans en lecture seule, les simulations sur données synthétiques, les tests et le staging historique sans publication restent autorisés sous leurs contrôles respectifs.

### 0.1 Ce que ce document ne doit pas faire

- Transformer automatiquement le taux de 5 % en taux contractuel de chaque nouveau prêt.
- Assimiler les 12 mois du tableau de projection à une durée maximale de crédit.
- Transformer l'« âge limite des prêts (mois) = 6 » en échéance contractuelle ou en sanction automatique.
- Choisir le multiplicateur de plafond `1×` ou `12×` à la place du commanditaire.
- Considérer un membre de l'annuaire comme actif, solvable, éligible ou doté d'un compte Supabase Auth par défaut.
- Confondre capital remboursé, intérêt calculé, intérêt encaissé, pénalité ou cotisation.
- Inventer une date d'arrêté ou corriger sans preuve l'écart de **0,13 € sur P002-26**.

## 1. Références, provenance et force probante

| Réf. | Source | Portée | Niveau |
| --- | --- | --- | --- |
| SRC-01 | Classeur privé `Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx`, Drive ID `1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W` | Règlements intérieurs, paramètres, prêts et remboursements, membres | OBSERVÉ - non approuvé formellement |
| SRC-02 | Onglet « Règlements intérieurs », règles numérotées 1 à 15 | Réunions, cotisation/repas, prêt, épargne, garantie, sanctions, ancienneté | OBSERVÉ - statut et version juridique à vérifier |
| SRC-03 | Onglet « Paramètres - Intérêts mensuels » | Taux, base d'intérêt, horizon de projection, indicateurs de trésorerie et de risque | OBSERVÉ - paramétrage Excel |
| SRC-04 | Onglet « PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE » | Prêts, remboursements et contrôles historiques 2026 | OBSERVÉ - rapprochement nécessaire |
| SRC-05 | `docs/25_NDJOCKA_FEEDBACK_01_CLIENT_FUNCTIONAL_REVIEW_AND_BACKLOG.md` | FB-016 à FB-022 ; DEC-004, DEC-011, DEC-012, DEC-017 | Backlog de revue |
| SRC-06 | `docs/27_NDJOCKA_MEMBERS_2026_SOURCE_IMPORT_AND_ACCESS.md` | 23 membres réels et sécurisation de l'annuaire | État technique documenté |
| SRC-07 | `docs/28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md` | Domaine, modèle cible, 43 prêts, 39 remboursements, HIST-001 et gates | Architecture de référence DRAFT |
| SRC-08 | `src/features/loans/LoansModule.jsx` et `src/features/loans/lib/loanCalculations.ts` | Parcours 3 étapes et ancien calcul à intérêts simples constants | Comportement du prototype, non règle métier |

**Protection des données :** le classeur et ses informations nominatives restent hors du dépôt public/partagé. Aucun numéro de téléphone, e-mail, adresse, nom de garant, mot de passe ou clé Supabase n'est recopié ici. Les identifiants `Mxxx-26` et `Pxxx-26` sont utilisés uniquement comme clés de référence.

### 1.1 Données de cadrage 2026, non certifiées à la date du document

| Mesure constatée dans la source | Valeur |
| --- | ---: |
| Membres référencés dans `ndjocka_members` | 23 |
| Prêts historiques renseignés | 43 |
| Emprunteurs distincts | 15 |
| Prêts de statut source `OUVERT` | 13 |
| Prêts de statut source `SOLDÉ` | 30 |
| Remboursements de capital renseignés | 39 |
| Capital accordé | 50 568,93 € |
| Capital remboursé (somme des mouvements) | 33 469,91 € |
| Restes à rembourser affichés dans Excel | 17 099,15 € |
| Capital accordé moins remboursé | 17 099,02 € |
| Différence à rapprocher (HIST-001) | +0,13 € |

Le classeur annonce un dernier mois arrêté au **01/10/2026**, une situation au **01/11/2026** et une dernière mise à jour déclarée au **08/11/2026**. Ces dates ne sont pas un arrêté comptable validé au 04/12/2026.

## 2. Catalogue des règles observées (pas encore approuvées)

Chaque identifiant `BR-` représente un **constat métier**, et non un traitement autorisé en production.

| ID | Règle ou paramètre source | Origine | Qualification / limite | Décisions liées |
| --- | --- | --- | --- | --- |
| BR-001 | Caisse ouverte pour épargne et emprunt, avec taux mentionné de 5 % | SRC-02, règle 8 | Le champ d'application exact du taux est ambigu | LOAN-DEC-03, 05 |
| BR-002 | Taux mensuel du modèle d'intérêts : `0,05` | SRC-03, ligne « Taux mensuel » | C'est un taux mensuel de référence du classeur, pas un TAEG ou une politique universelle approuvée | LOAN-DEC-01, 03 |
| BR-003 | Intérêt du mois = **capital restant après remboursements du mois × taux mensuel** | SRC-03, ligne « Règle de calcul » | Formule du classeur à reproduire dans les tests comparatifs | LOAN-DEC-01, 03, 04 |
| BR-004 | Remboursement intégral : **aucun intérêt pour le mois du remboursement** | SRC-03 | La définition des dates et du début du prêt reste à arrêter | LOAN-DEC-04, 05 |
| BR-005 | Remboursement partiel : intérêts sur la partie restante dès ce mois, sans prorata | SRC-03 | Agréger les remboursements admissibles du mois avant calcul | LOAN-DEC-04, 05 |
| BR-006 | Calendrier de projection : 12 mois maximum par prêt | SRC-03 | Limitation du modèle Excel, pas nécessairement de la durée contractuelle | LOAN-DEC-02 |
| BR-007 | « Âge limite des prêts (mois) » = 6 | SRC-03, paramètres de pilotage | **Indicateur/limite de surveillance à qualifier**, ne pas l'assimiler à l'échéance contractuelle | LOAN-DEC-02, 14 |
| BR-008 | Intérêts calculés != intérêts reçus ; seules les sommes encaissées s'ajoutent à la caisse | SRC-03, règle de caisse | Séparation des événements et des agrégats obligatoire | LOAN-DEC-05, 11, 13 |
| BR-009 | Période de mise à l'épreuve des nouveaux : 2 ans | SRC-02, règle 12 | Point de départ, catégories d'adhésion, exemptions et effet réel sur les prêts inconnus | LOAN-DEC-07, 15 |
| BR-010 | Bénéficiaire ayant déjà reçu la tontine : garant requis pour emprunter | SRC-02, règle 13 | La preuve « déjà bénéficiaire » et la portée de l'obligation sont à définir | LOAN-DEC-08 |
| BR-011 | « Bon » <= cagnotte du bénéficiaire **ou** du garant | SRC-02, règle 14 | Le sens de « ou », les dates de calcul et la nature de « bon » doivent être clarifiés | LOAN-DEC-08 |
| BR-012 | Total des garanties d'un même garant, tous bons confondus, <= cagnotte du garant | SRC-02, règle 15 | Calcul du disponible, prêts simultanés et libérations à préciser | LOAN-DEC-08, 14 |
| BR-013 | « Un nom = 1 000 € » et « cagnotte maximale 12 000 € » | SRC-02, règle 2 | Montant de référence historique, **pas** montant de prêt garanti automatiquement | LOAN-DEC-08 |
| BR-014 | Paramètre « Multiple du plafond : 1 ou 12 » ; `1×` prudent, `12×` alternative | SRC-03, paramètres 19 et 39 | Le classeur lui-même demande validation selon les statuts | LOAN-DEC-08 |
| BR-015 | Frais de retard déduits de la cagnotte si impayés | SRC-02, règle 7 | Nature du retard, imputation et articulation avec prêts à confirmer | LOAN-DEC-05, 14, 15 |
| BR-016 | Dernier mois d'épargne : mars | SRC-02, règle 9 | Contexte épargne ; ne doit pas bloquer un prêt sans décision liée | LOAN-DEC-15 |
| BR-017 | Seuil minimum de caisse : 2 000 € (seuil proposé, à adapter) | SRC-03, paramètre 15-16 | **Alerte de pilotage**, pas seuil de rejet de prêt validé | LOAN-DEC-08, 16 |
| BR-018 | Emploi des fonds : orange à 85 %, rouge à 95 % | SRC-03, paramètres 20-21 | Seuils de vigilance proposés, non limites transactionnelles | LOAN-DEC-08, 13, 16 |
| BR-019 | Couverture minimale : 1 ; concentration n°1 orange à 20 %, rouge à 25 % | SRC-03, paramètres 22-23 et 36 | Définitions et dénominateurs non formalisés | LOAN-DEC-08, 13 |
| BR-020 | Encours ancien : orange à 15 %, rouge à 20 % | SRC-03, paramètres 24 et 37 | Critère d'ancienneté à définir (6 mois est distinct) | LOAN-DEC-02, 13, 14 |
| BR-021 | Rendement cible de 5 %, écarts orange à 0,005 et rouge à 0,01 | SRC-03, paramètres 26, 32-33 | Pilotage et comparaison, pas montant encaissé | LOAN-DEC-03, 13 |
| BR-022 | Recouvrement du capital : 100 % ; scénario de récupération du principal sans dates présumées | SRC-03, paramètres 31 et 40 | Objectif / scénario, non garantie de recouvrement réel | LOAN-DEC-13, 14 |
| BR-023 | Les « Prets du cahier » et « Remboursements cahier » sont des archives non reliées aux `Loan_ID` | SRC-03, ligne 9 | Ne pas mélanger ces archives avec les 43/39 opérations sans rapprochement explicite | LOAN-DEC-09, 10 |
| BR-024 | Règles du règlement relatives aux repas, retards de réunion et absences | SRC-02, règles 3 à 6 et 11 | Hors du périmètre du capital de prêt sauf arbitrage d'affectation | LOAN-DEC-05, 15 |

### 2.1 Hiérarchie des sources à faire approuver

**PROPOSITION :** la source faisant foi pour un prêt futur devrait être une version datée du règlement intérieur, complétée par des décisions de gestion approuvées et historisées. Le classeur 2026 reste une source de reconstitution de l'historique et d'analyse du calcul. Si les deux divergent, **ne pas trancher silencieusement** : créer une décision de rapprochement.

### 2.2 Ce que les paramètres ne prouvent pas

- `12 mois` peut être seulement l'horizon du tableau, tandis que `6 mois` peut être un seuil de vigilance.
- `1×` / `12×` ne définit pas la formule des plafonds sans données de cagnotte, statut et engagements d'autres prêts.
- `5 %` ne précise ni la date d'effet, ni le mois d'octroi, ni l'arrondi au centime.
- `13 OUVERT` et `30 SOLDÉ` correspondent à des **statuts historiques source**, non à des statuts certifiés au jour du déploiement.
- La fonction associative d'un membre ne suffit pas à lui attribuer le droit de créer ou d'approuver un prêt.

## 3. Modèle de règles proposé pour le moteur métier

### 3.1 Membre et éligibilité

**Entrées candidates :** `member_ref`, `joined_year` et preuve de date d'adhésion, statut d'adhésion effectif, preuve d'attribution antérieure de la tontine, encours et garanties actives, dossier de pièces.

**Invariants proposés :**
- Une demande de prêt référence un `ndjocka_members.member_ref` existant, non un nom libre ou un utilisateur Auth présumé.
- Une fiche « complète » dans Excel ne vaut pas éligibilité au prêt.
- Si l'éligibilité ne peut pas être prouvée, la demande reste **à qualifier** ; elle ne devient ni acceptée ni décaissée automatiquement.
- La règle de deux ans ne doit pas être calculée à partir de la seule année d'adhésion lorsque la date exacte et les exemptions sont inconnues.

### 3.2 Garanties et plafond

**Variables à définir :** cagnotte de référence du demandeur, cagnotte de référence du garant, garanties déjà engagées, disponible réel, caution par prêt, date d'observation, modalités de libération, multi-garants.

**Expression illustrative, NON VALIDÉE :**

```text
capacité_garant_disponible
  = plafond_garant_validé - somme(garanties_actives_du_garant)
```

Ce calcul ne doit pas être activé tant que la définition de `plafond_garant_validé`, l'unité de mesure et les engagements pris en compte ne sont pas formellement décidés.

### 3.3 Intérêts mensuels

**Règle source pour les tests de comparaison :**

```text
P = capital initial du prêt
R_m = somme des remboursements de capital admissibles jusqu'à la fin du mois m
C_m = max(0, P - R_m)
I_m = arrondi(C_m * taux_mensuel)
```

- L'expression `max(0, ...)` est un **garde-fou de simulation** : elle ne doit pas masquer un sur-remboursement historique (HIST-001).
- `I_m = 0` si le capital devient nul pendant le mois, conformément à la feuille.
- Pas de prorata pour un remboursement partiel intervenant au cours du mois.
- Les décisions sur le mois d'octroi, le cut-off des mouvements et l'arrondi sont encore ouvertes.
- Pour les projections de nouveaux prêts, utiliser les dates/échéances connues et une hypothèse **explicitement affichée**, non une trajectoire de remboursement inventée.

**Exemple synthétique sans valeur contractuelle :**

| Situation | Capital après remboursements du mois | Intérêt du mois à 5 % selon la règle Excel |
| --- | ---: | ---: |
| Prêt de 1 000 € sans remboursement | 1 000 € | 50 € |
| Remboursement de principal de 400 € | 600 € | 30 € |
| Remboursement supplémentaire de 100 € le même mois | 500 € | 25 € |
| Remboursement intégral de tout le restant | 0 € | 0 € |

### 3.4 Paiements, intérêts perçus, pénalités et caisse

| Écriture | Traitement proposé | Règle de séparation |
| --- | --- | --- |
| Principal remboursé | Réduction du capital restant | Ne signifie pas revenu d'intérêts |
| Intérêt théorique / calculé | Calcul daté, versionné | Pas d'entrée de caisse sans encaissement |
| Intérêt encaissé | Paiement reçu, preuve, date de valeur | Peut alimenter le reporting encaissé |
| Pénalité | Mouvement distinct identifié | Ne pas l'ajouter automatiquement au principal |
| Décaissement | Sortie de caisse distincte du dossier approuvé | Aucun versement implicite à l'approbation |
| Trop-perçu | Exception et décision de régularisation | Ne pas tronquer silencieusement la source |

L'ordre d'imputation d'un versement global, les moyens de paiement, la possibilité d'un paiement composite et les corrections d'écriture doivent être décidés avant l'activation des mutations.

## 4. Registre canonique de 16 décisions (toutes PENDING)

**Champs obligatoires à renseigner par décision :** `decision_id`, `source`, `question`, `options`, `réponse validée`, `décideur`, `date de décision`, `preuve`, `date d'effet`, `périmètre`, `version de règle`, `impact`, `statut`, `prochaine action`.

La table ci-dessous reprend **les mêmes identifiants LOAN-DEC-01 à LOAN-DEC-16 du document 28**, sans réinitialiser ni renuméroter les décisions.

| ID | Question soumise à arbitrage | Options ou précisions attendues | Gate | Statut |
| --- | --- | --- | --- | --- |
| **LOAN-DEC-01** / DEC-017 | Devise officielle, précision, arrondi de chaque intérêt | EUR ? centime ? arrondi par prêt/mois ou par agrégat ? taux fraction/%, politique de révision ? | Avant L3 | PENDING |
| **LOAN-DEC-02** / DEC-012 | Durée contractuelle et horizon de projection | 12 mois = UI ? durée ? `âge limite 6 mois` = surveillance ? pénalité ? | Avant L5 | PENDING |
| **LOAN-DEC-03** | Taux de 5 % et conditions de modification | Taux fixe/variable ? par prêt ? par exercice ? période/version ? | Avant L5 | PENDING |
| **LOAN-DEC-04** | Date de départ et de valeur des intérêts | Mois d'octroi ? date de décaissement ? mois incomplet ? remboursement même jour ? cut-off ? | Avant L5 | PENDING |
| **LOAN-DEC-05** / DEC-011 | Affectation des versements | Principal / intérêt / repas / pénalité ; priorité, reçu, retours, corrections | Avant L6 | PENDING |
| **LOAN-DEC-06** | Habilitations et circuit de décision | Créateur, contrôleur, approbateur, caisse, auditeur ; séparation des tâches | Avant L5 | PENDING |
| **LOAN-DEC-07** | Mise à l'épreuve de 2 ans / éligibilité | Date de départ, exemptions, statut, preuves, blocage ou contrôle manuel | Avant L5 | PENDING |
| **LOAN-DEC-08** | Garanties et plafond de crédit | Garant obligatoire ? formule cagnotte ? ``1×` ou `12×` ? engagements cumulés ? | Avant L5 | PENDING |
| **LOAN-DEC-09** | Date d'arrêté de l'historique 2026 | Quelle version et date de situation font foi ? qui signe les soldes ? | Avant L4 | PENDING |
| **LOAN-DEC-10** | HIST-001 : `P002-26`, excès de `0,13 €` | Trop-perçu, intérêt mal ventilé, arrondi, correction source ou réserve explicite | Avant L4 | PENDING |
| **LOAN-DEC-11** | Preuves exigées pour chaque action | Reçu, virement, procès-verbal, approbation, pièce, conservation, horodatage | Avant L5/L6 | PENDING |
| **LOAN-DEC-12** | Correspondance utilisateur Auth / membre | Vérification identité, consentement, membres multi-comptes, lecture personnelle | Avant espace membre réel | PENDING |
| **LOAN-DEC-13** / DEC-004 | KPI prêts et ratio non remboursé | Capital accordé ou décaissé ? stock à date ? intérêts inclus ? date d'observation ? | Avant L7 | PENDING |
| **LOAN-DEC-14** | Incidents, révision, clôture, recouvrement | Impayés, paiements excessifs, report, prolongation, annulation et règlement | Avant L6 | PENDING |
| **LOAN-DEC-15** | Version du règlement intérieur applicable | Date d'entrée en vigueur, version historique, dérogations, approbation | Avant L5 | PENDING |
| **LOAN-DEC-16** | Environnement et validation de mise en service | Recette isolée, sauvegarde, restauration, validations, rollback et audit | Avant toute écriture | PENDING |

### 4.1 Ordre de priorité proposé au commanditaire

- **Groupe A - Schéma et calculs :** LOAN-DEC-01, 02, 03, 04, 08.
- **Groupe B - Gouvernance / octroi :** LOAN-DEC-06, 07, 11, 15.
- **Groupe C - Reprise historique :** LOAN-DEC-09, 10.
- **Groupe D - Mutations et exceptions :** LOAN-DEC-05, 14, 16.
- **Groupe E - Espace membre et reporting :** LOAN-DEC-12, 13.

L'ordre proposé ne remplace ni les dépendances techniques ni l'urgence d'une anomalie financière déjà constatée.

## 5. Fiches d'arbitrage : réponses requises avant développement

Chaque ligne constitue une **question à poser** et non une valeur définie par le développeur.

| ID | Question opérationnelle à poser | Élément de preuve attendu | Responsable à désigner | Livrable impacté |
| --- | --- | --- | --- | --- |
| LOAN-DEC-01 | À quel moment arrondit-on au centime ? Les intérêts de chaque mois sont-ils figés une fois arrêtés ? | Exemple signé de deux mois avec centimes | Trésorerie + commanditaire | Fonction de calcul et types SQL |
| LOAN-DEC-02 | Un prêt peut-il courir plus de 12 mois ? Que signifie exactement le seuil de 6 mois ? | Article du règlement / décision | Commanditaire | Échéance, alertes et sélecteur |
| LOAN-DEC-03 | Le 5 % s'applique-t-il à tout emprunteur et depuis quelle date ? Une dérogation est-elle autorisée ? | Grille des taux approuvée | Commanditaire + trésorerie | Taux snapshot par prêt |
| LOAN-DEC-04 | Le mois du décaissement produit-il des intérêts ? Et s'il est remboursé avant la clôture du mois ? | Deux cas datés corrigés | Trésorerie | Calendrier et moteur d'intérêts |
| LOAN-DEC-05 | Peut-on verser principal et intérêts en un seul paiement ? Dans quel ordre les imputer ? | Procédure / modèle de reçu | Trésorerie | Écritures, opérations et caisse |
| LOAN-DEC-06 | Une seule personne peut-elle créer, approuver et décaisser le même prêt ? | Matrice des rôles et délégations | Bureau / commanditaire | RLS et workflow de décision |
| LOAN-DEC-07 | Les deux années de mise à l'épreuve interdisent-elles tout prêt ou imposent-elles seulement une validation ? | Texte applicable et cas d'exemption | Bureau / commanditaire | Validation de l'éligibilité |
| LOAN-DEC-08 | Comment calcule-t-on la cagnotte du garant et le plafond restant utilisable ? | Cas chiffrés avec 2 prêts simultanés | Commanditaire + trésorerie | Réservation de garanties et contrôles |
| LOAN-DEC-09 | Quelle situation exacte de 2026 faut-il importer : au 01/10, au 01/11 ou après correction du classeur ? | Arrêté et fichier final figé avec hash | Trésorerie | Staging, lot d'import |
| LOAN-DEC-10 | Que représente l'excédent de 0,13 € sur `P002-26` ? | Reçu/justificatif et décision de correction | Trésorerie | Exception HIST-001 |
| LOAN-DEC-11 | Quelle pièce minimum doit accompagner l'accord, le décaissement et le remboursement ? | Liste de justificatifs approuvés | Trésorerie + bureau | Journal et stockage de preuves |
| LOAN-DEC-12 | Qui valide le rattachement de la fiche du membre à son compte Supabase ? | Procédure d'identification | Responsable données | Espace membre et RLS |
| LOAN-DEC-13 | Quel dénominateur retenir pour le ratio non remboursé à une date choisie ? | Maquette KPI chiffrée et validée | Trésorerie | Dashboard MTD/YTD |
| LOAN-DEC-14 | Quand un prêt est-il considéré en retard, en litige ou clôturé ? Comment annuler un paiement erroné ? | Arbre de décision et cas limites | Trésorerie + bureau | États, corrections et audit |
| LOAN-DEC-15 | Quelle version du règlement couvre un prêt ancien, et quelle version couvre un nouveau prêt ? | Texte signé / PV et entrée en vigueur | Commanditaire / secrétariat | Versionnement des règles |
| LOAN-DEC-16 | Quelle base sert à la recette et qui donne le Go de production ? | Plan sauvegarde/restauration + PV de recette | Responsable technique + métier | Migration et release |

## 6. Dépendances et effets sur la conception

### 6.1 Matrice décision -> contrôle -> comportement UI -> test

| Décisions | Contrôle moteur / serveur (après validation) | Comportement UI avant validation | Tests associés |
| --- | --- | --- | --- |
| 01, 03, 04 | Intérêts décimaux, taux snapshot et mois datés | Simulateur étiqueté « règle Excel indicative » | LOAN-T03 à T06 |
| 02 | Durée maximale et alertes de dépassement distinctes | Champ « horizon de projection 1-12 » sans plafond de crédit présumé | LOAN-T07 |
| 06, 07, 08, 15 | Éligibilité, garanties et décideur autorisé | « Dossier à qualifier » ; pas de décaissement | LOAN-T02, T19 |
| 05, 11, 14 | Versements transactionnels, justificatifs, clôture | Formulaire inactif pour les écritures réelles | LOAN-T08, T09, T10, T17, T18 |
| 09, 10 | Rapprochement de 43/39 mouvements et traitement des écarts | Historique en staging / statut « non certifié » | IMP-002 à IMP-015, LOAN-T13/14 |
| 12 | Rattachement `auth.users` <-> `member_ref` vérifié | Aucune liste de prêts personnels visible à un compte membre | LOAN-T11/T12 |
| 13 | KPIs capital, ratio et date d'observation | Indicateurs non calculés ou clairement fictifs | REC-004/005 |
| 16 | Recette isolée, restore et permissions RLS | Mode lecture seule en présence de données réelles | IMP-016, LOAN-T20 |

### 6.2 Règles techniques transverses proposées

- Utiliser `numeric(14,2)` pour les montants et une convention explicite pour le taux (par exemple `0.05000` pour 5 %), **à approuver** par LOAN-DEC-01.
- Réaliser les contrôles d'écriture dans une transaction serveur/PostgreSQL avec verrou de prêt et clé d'idempotence.
- Ne pas autoriser `INSERT` ou `UPDATE` directs depuis le navigateur sur les tables financières tant que les fonctions et rôles n'ont pas été audités.
- Activer RLS sur toutes les tables exposées ; aucune lecture anonyme d'informations financières ou personnelles.
- Séparer `ndjocka_members` (annuaire), `ndjocka_access` (habilitation), `ndjocka_loans` (prêts) et `auth.users` (identités).
- Empêcher toute correspondance de membre fondée seulement sur son nom ou e-mail non vérifié.
- Conserver les lignes source dans un staging privé ; aucun prêt historique n'est créé automatiquement par ce document.
- Les justificatifs sensibles doivent être stockés dans un espace protégé avec contrôle d'accès, pas dans GitHub.

## 7. Modèle de décision et protocole de validation

### 7.1 Statuts du registre

| Statut | Définition | Autorise l'exécution ? |
| --- | --- | --- |
| `PENDING` | Question ouverte, non arbitrée | Non |
| `PROPOSED` | Réponse candidate formulée, non approuvée | Non |
| `VALIDATED` | Décision validée, preuve, auteur et date d'effet consignés | Oui, uniquement dans son périmètre et avec gate technique franchi |
| `REJECTED` | Option examinée mais refusée, motif tracé | Non |
| `SUPERSEDED` | Décision remplacée par une version ultérieure liée | Non pour les nouveaux événements, mais conservée pour l'historique |

**Règle anti-ambiguïté :** une démonstration fonctionnelle, la valeur affichée dans Excel, une PR mergée ou un « test vert » ne constitue jamais, à lui seul, une décision `VALIDATED`.

### 7.2 Fiche de décision à recopier (modèle)

```yaml
decision_id: LOAN-DEC-XX
status: PENDING
title: ""
source_references: []
question: ""
observed_rule: ""
proposed_options: []
selected_option: null
business_justification: null
owner_to_confirm: null
decided_by: null
decided_at: null
effective_from: null
effective_until: null
rule_version: null
evidence_url_or_document_ref: null
impacted_entities: []
impacted_ui: []
required_tests: []
deployment_gate: null
next_action: ""
supersedes: null
```

Ce formulaire est un **modèle**, pas une déclaration de décision déjà enregistrée. Éviter de mettre des données personnelles et pièces sensibles en clair dans ce fichier.

### 7.3 Circuit d'approbation proposé

1. **Préparation :** responsable fonctionnel relève la question, la source exacte et les scénarios divergents.
2. **Instruction :** trésorerie et bureau décrivent les options et leurs conséquences financières.
3. **Arbitrage :** décideur habilité approuve une option ou demande des vérifications supplémentaires.
4. **Enregistrement :** inscrire réponse, version de règle, date d'effet, décideur, preuve et décisions remplacées.
5. **Traduction technique :** tests et migration spécifient la version validée, sans modifier l'historique par défaut.
6. **Recette :** tests métier/SQL/UI, audit de rôles et rapprochement financier.
7. **Activation :** Go/No-Go distinct signé pour l'environnement et le lot concernés.

### 7.4 Matrice de responsabilités candidate (à confirmer)

| Acteur proposé | Tâches | Limite |
| --- | --- | --- |
| Commanditaire / bureau | Décider éligibilité, garanties, dérogations et règles applicables | Responsable à nommer et délégation à formaliser |
| Trésorerie | Certifier encours historiques, taux, encaissements et arrondis | Ne crée pas seul un droit technique par la seule fonction de trésorier |
| Responsable applicatif | Préparer le registre, traduire les règles en cas de test, contrôler les versions | Ne remplace pas l'autorité métier |
| Responsable données / sécurité | Approuver permissions, conservation et périmètre de consultation | N'invente pas les conditions financières |
| Relecteur / testeur | Exécuter tests et rapprochements, consigner anomalies et écarts | Aucun pouvoir d'approbation implicite |

## 8. Registre des preuves et cas de test de décision

### 8.1 Vecteurs de calcul à faire signer

| ID | Données synthétiques | Attendu selon formule source | Points PENDING |
| --- | --- | --- | --- |
| CALC-001 | Prêt 1 000 €, 5 %, 0 remboursement | Intérêt 50 € / mois | Mois d'octroi |
| CALC-002 | Prêt 1 000 €, remboursement de 400 € en mois M | Solde 600 €, intérêt de M = 30 € | Date d'effet / arrondi |
| CALC-003 | Même prêt, remboursements de 400 € puis 100 € en mois M | Solde 500 €, intérêt de M = 25 € | Ordonnancement |
| CALC-004 | Remboursement intégral durant M | Solde 0 €, intérêt de M = 0 € | Encaissement des intérêts antérieurs |
| CALC-005 | Plusieurs remboursements, total > reste dû | Erreur/exception, pas de capital négatif | Traitement des trop-perçus |
| CALC-006 | Prêt au taux spécial proposé | Aucun résultat officiel sans taux approuvé | Dérogation et règle versionnée |
| CALC-007 | Prêt octroyé le dernier jour du mois | À confirmer | Départ des intérêts |
| CALC-008 | Intérêt calculé mais non payé | Caisse d'intérêts encaissés inchangée | Date de clôture |
| CALC-009 | Garantie de 2 prêts accordée par le même membre | Capacité disponible non définie sans plafond validé | Type de cagnotte et engagement |
| CALC-010 | Paiement historique P002-26 | Conserver 52,50 € accordés / 52,63 € remboursés / 0 € restant | HIST-001 |

### 8.2 Journal des anomalies et éléments incomplets

| Réf. | Constat | Risque | Action attendue | Statut |
| --- | --- | --- | --- | --- |
| **HIST-001** | `P002-26` : 52,50 € accordés, 52,63 € remboursés, solde 0 € | Écart 0,13 € sur situation et rapprochement | Trésorerie : retrouver la preuve et formaliser correction/réserve | PENDING |
| **RULE-001** | Horizon 12 mois vs indicateur « âge limite » 6 mois | Plafond ou alerte incorrect | Clarifier portée des deux paramètres | PENDING |
| **RULE-002** | Plafond « 1× ou 12× » non arbitré | Sur-engagement des garanties | Préciser formule et cas d'usage | PENDING |
| **RULE-003** | Date du mois d'octroi et arrondis non spécifiés | Intérêts erronés | Fournir cas avec dates et centimes | PENDING |
| **RULE-004** | Pièces et responsabilités d'approbation absentes | Prêt actif sans validation autorisée | Nommer les acteurs et fournir une matrice des droits | PENDING |
| **RULE-005** | Annuaire des membres sans statut d'éligibilité établi | Octroi à un membre non qualifié | Définir les preuves et les exceptions | PENDING |
| **RULE-006** | Risque de confusion modèle Excel / intérêts encaissés | KPI ou caisse surestimés | Séparer agrégats et paiements | PENDING |
| **RULE-007** | Ambiguïté autour de la date d'arrêté de la source | Import à date non certifiée | Choisir le référentiel daté et signer le lot | PENDING |

## 9. Conditions de Go / No-Go

| Gate | Go possible si | No-Go si |
| --- | --- | --- |
| **D0 - Règles** | LOAN-DEC-01 à 08 applicables au périmètre choisi et versionnées | Taux, garanties ou éligibilité implicites |
| **D1 - Import historique** | LOAN-DEC-09/10, HIST-001, rapprochement et traçabilité validés | Chiffres non certifiés ou corrigés silencieusement |
| **D2 - Contrôle des écritures** | LOAN-DEC-05/06/11/14, audit, preuves, concurrence et idempotence testés | Écriture directe en frontend, absence de workflow |
| **D3 - Permissions et mise en service** | LOAN-DEC-12/15/16, RLS, recette isolée, sauvegarde et validation | Données réelles en démo ouverte, absence de restauration |
| **D4 - Reporting** | LOAN-DEC-13, règles stocks/flux, dates d'observation et intérêts encaissés validés | KPI déduits de données fictives ou approximatives |

### 9.1 Décisions non bloquantes pour les premiers travaux

La construction des formulaires **sans sauvegarde**, le design des états, la recherche en lecture seule des membres, les calculs comparatifs sur cas fictifs et le staging de l'historique **sans publication** peuvent avancer malgré les `PENDING`. L'interface doit cependant afficher clairement « simulation / non certifié » et ne proposer aucun chemin mutatif réel.

### 9.2 Gate vers le document 30

**Avant de produire ou exécuter des migrations financières sur la base de données réelle :**

- Les champs monétaires et de taux (LOAN-DEC-01/03/04) sont figés pour une version donnée.
- Les relations membre/demande/prêt/garant sont structurées sans supposer un statut d'éligibilité automatique.
- Le modèle contient une séparation principal/intérêts/encaissements et un registre d'audit.
- Les permissions de lecture/écriture et l'environnement de recette sont validés.
- Les migrations sont évaluées en dry-run et n'importent aucun prêt historique par défaut.

## 10. Actions de validation recommandées

| Priorité | Action | Responsable proposé | Livrable de preuve |
| --- | --- | --- | --- |
| P0 | Réunion de cadrage taux, durée, dates, arrondis et capital restant | Trésorerie + commanditaire | LOAN-DEC-01 à 04 signées |
| P0 | Arbitrage éligibilité, garant, plafonds et circuit d'approbation | Bureau + trésorerie | LOAN-DEC-06 à 08 et 15 |
| P0 | Certifier l'état historique, identifier l'excédent sur P002-26 | Trésorerie | LOAN-DEC-09/10, décision HIST-001 |
| P0 | Désigner les responsables et autorisations d'écriture | Commanditaire + technique | LOAN-DEC-06/11/16 |
| P1 | Créer des tests purs et une vue de lecture seule fondés sur des données synthétiques | Équipe de développement | Tests LOAN-T03 à T06, capture de recette |
| P1 | Construire le staging de l'historique et un rapport de rapprochement | Développement + trésorerie | IMP-001 à IMP-016 sans écriture métier |
| P1 | Détailler les impacts sur KPI et espace membre | Métier + responsable données | LOAN-DEC-12/13 |
| P2 | Mettre en oeuvre un workflow transactionnel et la recette de production | Équipe de développement et bureau | Tests, audit, décision Go/No-Go |

## 11. Versionnement et liaison aux artefacts suivants

- `28_NDJOCKA_LOANS_DOMAIN_MODEL_BACKEND_AND_HISTORICAL_IMPORT.md` : architecture et reprise historique, source des identifiants de décision.
- **`29_NDJOCKA_LOANS_BUSINESS_RULES_AND_DECISION_REGISTER.md`** : présent registre canonique ; versionner chaque arbitrage.
- `30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` : futur schéma et politiques, après revue ; ne pas exécuter aveuglément.
- `31_NDJOCKA_LOANS_HISTORICAL_IMPORT_MAPPING_AND_RECONCILIATION.md` : dry-run de reprise et preuve de certification.
- `32_NDJOCKA_LOANS_FRONTEND_VERTICAL_SLICE_AND_E2E_TESTS.md` : parcours React connectés et tests.
- `33_NDJOCKA_LOANS_GO_NO_GO_AND_RELEASE_REPORT.md` : rapport de recette et signatures de mise en production.

**Règle de maintenance :** toute modification de calcul ou d'habilitation doit référencer l'ID LOAN-DEC et la nouvelle version applicable. Les états historiques antérieurs demeurent interprétables selon leur propre règle d'effet.

---

**Conclusion :** tant que les 16 décisions sont `PENDING`, il est permis d'implémenter des couches de consultation, des démonstrateurs et des tests avec données synthétiques, mais **aucune écriture de prêt réel, ni aucun import historique certifié** ne doit être activé. Une décision `VALIDATED` n'entre en vigueur qu'après preuve de validation, date d'effet et gate technique franchi.
