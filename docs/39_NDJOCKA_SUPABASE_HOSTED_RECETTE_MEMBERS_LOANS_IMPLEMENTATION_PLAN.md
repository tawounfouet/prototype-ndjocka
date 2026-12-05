**Mise à jour 05/12/2026 :** Étape de recette antérieure, avec jeux synthétiques hébergés. Depuis la nouvelle demande du commanditaire, les 43 prêts et 39 remboursements du classeur sont importés en lecture seule, et les 5 lignes fictives hébergées ont été supprimées. Voir le [document 43](43_NDJOCKA_IMPORT_HISTORIQUE_EXCEL_2026_SOURCE_READONLY.md). Les règles de finance restent NO-GO.

# 39 - NDJOCKA | Implémentation de la recette dans le Supabase gratuit existant

**Date :** 2026-12-05
**Statut :** Implémentation en PR #11, activation hébergée contrôlée
**Projet :** ndjocka-supabase (rfsjnuvtbqqgxlkbpeee), eu-west-3
**Décision :** conserver une seule instance gratuite. Aucune branche Supabase payante.

## 1. État de référence

Les requêtes SQL en lecture seule ont confirmé 23 membres réels issus du classeur
2026, 8 habilitations, 9 comptes Auth et aucune table de prêts.
Les politiques RLS existantes protègent l'annuaire et les habilitations.
Référence source : classeur Google Drive 1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W.

## 2. Séparation logique

- public.ndjocka_members et public.ndjocka_access : **aucune mutation** ;
  conserver respectivement 23 et 8 enregistrements.
- auth.users : conserver les 9 comptes existants, sans création d'identité.
- public.ndjocka_recette_members : 3 membres entièrement fictifs, identifiés
  M001-99 / M002-99 / M003-99, sans coordonnées personnelles réelles.
- public.ndjocka_loans : 2 prêts synthétiques TEST-LOAN-001 / 002, capitaux
  initiaux 1 000 EUR et 500 EUR, sans décaissement ni remboursement.
  Clé étrangère vers les membres fictifs exclusivement.
- Contraintes de base : loan_ref TEST-LOAN, dataset_kind synthetic_recette,
  source_status SYNTHETIC_RECETTE. Reprise historique interdite dans cette table.
- ndjocka_staging : schéma privé vide, non exposé aux rôles API.

## 3. Migrations et contrôles

Migration additive transactionnelle :
supabase/recette/shared/10_additive_readonly_recette.sql
Vérification :
supabase/recette/shared/20_verify_readonly_recette.sql
Rejeu en PostgreSQL isolé :
scripts/recette-shared-local.sh

Le préflight refuse les 23 membres ou 8 habilitations manquants, toute référence
de source différente ou un schéma financier déjà créé. Le postflight impose
23 / 8 / 3 / 2, total fictif 1 500 EUR, sans décaissement. Aucune requête
UPDATE, DELETE ou INSERT ne cible les tables réelles ou auth.users.
Cette isolation n'est pas une sauvegarde Supabase complète : un export
restaurable des données reste recommandé avant toute autre migration.

## 4. Sécurité

Seul un utilisateur Auth avec un enregistrement role=admin, status=active peut
lire les nouvelles tables, via des politiques RLS et FORCE RLS.
Aucun client anon, membre ou suspendu ne peut voir le portefeuille.
Aucun INSERT/UPDATE/DELETE n'est accordé aux clients.
La vue React distingue clairement la recette synthétique des données
financières historiques ou contractuelles.

## 5. Parcours de recette

1. Vérification des objets, des 23 fiches, des 8 droits et du projet exact.
2. CI Docker : schéma additif, contrôle des droits et vérification des fixtures.
3. Application contrôlée de la migration additive sur le projet gratuit.
4. Vérifications postflight en SQL, tests Auth/JWT/REST des trois profils.
5. Validation Vercel Preview protégée SSO avec les seules variables VITE
   publiques. Maintien du verrou de production.
6. Revue visuelle du module Membres (annuaire réel) et Prêts (recette).
7. Go/No-Go métier, puis seulement décision séparée sur la fusion de la PR.

## 6. Historique financier, non publié

Les 43 prêts et 39 remboursements du classeur demeurent hors des tables
Supabase consultables. L'extracteur local en lecture seule se trouve dans
scripts/historical-import/dry_run.py.
HIST-001 : écart de 0,13 EUR sur P002-26, encore à rapprocher.
LOAN-DEC-01..16 : décisions métier toujours PENDING.
Aucun historique certifié, aucun décaissement, aucun taux contractuel
automatisé et aucune écriture financière ne sont autorisés.

## 7. Critères de clôture

- Décomptes 23/8/9 avant et après.
- Décomptes 3/2 fictifs, source et montants identifiés.
- Permissions RLS, API REST et refus d'écriture validés.
- CI Vitest, Python et E2E verte.
- Preview Vercel accessible sous SSO, production inchangée.
- Historique 43/39 non publié.