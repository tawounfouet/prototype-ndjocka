# 43 - NDJOCKA | Import historique Excel 2026 dans Supabase Free

Date : 5 décembre 2026.
Statut : IMPORTÉ EN LECTURE SEULE / SOURCE NON CERTIFIÉE.
Projet Supabase : ndjocka-supabase, ref rfsjnuvtbqqgxlkbpeee (eu-west-3).
Lot : excel-2026-915dc5b5.
PR frontend : #11, feat/ndjocka-hosted-recette-members-loans.

## 1. Demande métier et état exécuté

Le commanditaire souhaite tester les modules Membres et Prêts avec les écritures
du classeur 2026 et conserver les membres et prêts fictifs exclusivement
dans les tests locaux.

- 23 fiches membres réelles, 8 habilitations, 9 comptes Auth INCHANGÉS.
- 43 prêts issus du classeur, sans correction de montants.
- 39 remboursements source, sans présumer de preuves bancaires.
- 0 prêt fictif et 0 membre fictif restant dans le Supabase hébergé.
- Fixtures TEST-LOAN conservées dans les tests locaux et CI seulement.
- Écritures financières réelles, validation comptable : toujours NO-GO.

## 2. Source figée, lot et extraction

Fichier source : Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx
Drive ID : 1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W
Taille Google Drive : 873576 octets.
Dernière modification Google Drive : 2026-11-26T15:17:09Z.
SHA-256 déclaré par Drive :
915dc5b5ea7f3aa1ca51cdb16097d5110c1c2e379a5a25745c183287d73cd15d
Mapping : ndjocka-loans-import-v0.1.0.
Source : feuille PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE.
Lignes renseignées : prêts 8 à 50 ; remboursements 215 à 253.
Lignes préparées mais vides : non importées.
Date d'arrêté comptable certifiée : NULL, toujours à déterminer.

Aucun nom, téléphone, email ou adresse n'est copié dans les nouvelles tables
financières ni dans GitHub. Les références Mxxx-26 sont résolues par clé
étrangère sur l'annuaire existant.

## 3. Migrations et contrôles

Migration effectivement appliquée à Supabase :
20261205150058_ndjocka_historical_excel_source_readonly_20261205

SQL de conception : supabase/recette/historical/20_create_historical_source_readonly.sql
SQL versionné : supabase/migrations/20261205150058_ndjocka_historical_excel_source_readonly_20261205.sql
Répétition Docker : supabase/recette/historical/30_ci_source_rls.sql

L'import DML issu du fichier est exécuté hors GitHub par transaction, avec
preflight, totalisation, test des liens, source SHA et contrôle postflight.
Les 2 prêts et 3 membres fictifs de l'ancienne recette en ligne ont été
supprimés dans la même transaction, après contrôle de leurs IDs.

Tables :
- public.ndjocka_historical_batches : lot et empreinte source.
- ndjocka_staging.loan_source_2026 et repayment_source_2026 : staging privé.
- public.ndjocka_historical_loans : 43 prêts source.
- public.ndjocka_historical_repayments : 39 remboursements source.
- public.ndjocka_historical_import_issues : HIST-001 PENDING.
- public.ndjocka_loans et public.ndjocka_recette_members : anciennes tables
  de recette désormais VIDES, laissées en place pour éviter des DROP risqués.

## 4. Contrôles de volumétrie

| Mesure | Source Excel | Supabase après import |
| --- | ---: | ---: |
| Membres réels | 23 | 23 |
| Comptes Auth | indépendants des fiches | 9 |
| Habilitations | indépendantes des fiches | 8 |
| Prêts historiques | 43 | 43 |
| Remboursements | 39 | 39 |
| Capital initial source | 50 568,93 EUR | 50 568,93 EUR |
| Principal remboursé source | 33 469,91 EUR | 33 469,91 EUR |
| Solde affiché par Excel | 17 099,15 EUR | 17 099,15 EUR |
| Solde arithmétique brut | 17 099,02 EUR | NON CERTIFIÉ |
| Prêts fictifs hébergés | n/a | 0 |
| Membres fictifs hébergés | n/a | 0 |

Statuts du classeur : 13 OUVERT et 30 SOLDÉ. Ils restent des observations
source, non une validation de clôture juridique.

## 5. HIST-001 : P002-26

Capital initial : 52,50 EUR.
Remboursement source : 52,63 EUR.
Solde affiché source : 0,00 EUR.
Solde arithmétique : -0,13 EUR.
Écart de rapprochement : +0,13 EUR.
Statut de l'issue : PENDING.

Aucune correction, troncature ou affectation présumée à des intérêts
n'est effectuée. LOAN-DEC-01..16 restent PENDING.

## 6. Confidentialité et droits

- ENABLE et FORCE RLS sur les nouvelles tables historiques.
- SELECT réservé aux administrateurs actifs par le registre des habilitations.
- Aucun accès anonyme ; aucun INSERT/UPDATE/DELETE accordé aux clients.
- Staging et métadonnées du lot privés.
- Tests SQL avec JWT simulé : admin actif lit 43/39 ; membre actif 0/0 ;
  membre suspendu 0/0.
- Aucun lien automatique entre compte Auth et fiche membre.

## 7. Intégration React et déploiement

- La liste de Prêts interroge ndjocka_historical_loans.
- La fiche P1.1 récupère les lignes ndjocka_historical_repayments du prêt.
- La date de saisie Excel est distincte d'un octroi contractuel certifié.
- Le reste Excel est distinct du solde comptable certifié.
- Le tableau de bord hébergé affiche les données source au lieu des KPI
  fictifs, et la maquette de membres est réservée au local.
- Les tests E2E utilisent des fixtures locales uniquement.

La base est importée, mais la Preview Vercel du dernier code doit encore
être déployée et testée avant de la partager au commanditaire.
La production reste protégée.

## 8. Go/No-Go

GO : import source en lecture seule ; RLS SQL admin/membre/suspendu ;
séparation du vrai annuaire ; qualité source avec anomalie connue.
EN ATTENTE : CI finale de PR #11, Preview Vercel et tests REST/JWT navigateur.
NO-GO : comptabilité certifiée, écritures financières, intérêts encaissés,
décaissements et activation automatique de la production.
