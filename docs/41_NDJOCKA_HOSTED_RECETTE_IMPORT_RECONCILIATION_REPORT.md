# 41 - NDJOCKA | Rapport de recette et reprise historique

Date : 2026-12-05
Statut : EN COURS - RÉSULTATS SYNTHÉTIQUES UNIQUEMENT

## Implémentation de code

- Branche : feat/ndjocka-hosted-recette-members-loans.
- Historique : aucune donnée 2026 téléchargée dans CI ni commit de PII.
- Dry-run : script d'extraction XLSX et tests synthétiques livrés.
- SQL : bootstrap synthétique fail-closed, schéma 9 tables, staging privé,
  policies RLS, seed TEST-LOAN-001 et TEST-LOAN-002, assertions.
- Comptes : script opérateur de création admin/membre/suspendu, non exécuté.
- Tests navigateur : suite Playwright existante maintenue.
- Publication : aucune écriture de prêt réel, aucun schéma Supabase réel modifié.

## Compteurs et rapprochement historiques (référence, NON REJOUÉS)

| Mesure source | Attendu selon analyse précédente |
| --- | ---: |
| Membres dans le vrai Supabase | 23 |
| Habilitations dans le vrai Supabase | 8 |
| Prêts Excel renseignés | 43 |
| Remboursements Excel renseignés | 39 |
| Capital accordé source | 50 568,93 EUR |
| Principal remboursé source | 33 469,91 EUR |
| Différence arithmétique | 17 099,02 EUR |
| Soldes affichés Excel | 17 099,15 EUR |
| HIST-001 P002-26 | +0,13 EUR, PENDING |

Ces agrégats proviennent du cadrage et ne constituent PAS un résultat
d'import, de certification ou d'un dry-run sur le fichier figé. Recalculer
avec scripts/historical-import/dry_run.py sur le XLSX exact avant gate G2B.

## Etat des gates

| Gate | Etat |
| --- | --- |
| CI Python dry-run sur fixtures | VALIDÉ (synthetic only) |
| SQL schéma/RLS Docker | Contrôle en CI |
| Hosted Supabase recette séparé | NON CRÉÉ - coût à accepter |
| Auth/JWT/REST sur hosted | NON TESTÉ |
| Preview hébergée connectée | BLOQUÉE en attente de cible isolée |
| Staging réel autorisé | NON |
| Publication 43/39 | NO-GO |
| Ecritures financières | NO-GO |
| Production | NO-GO |

## Prochain verrou

Obtenir l'accord sur le coût et l'organisation du Supabase isolé, créer
la branche, vérifier le schéma et les trois identités synthétiques,
puis déployer et contrôler une Preview Vercel avec les variables publiques
du nouveau projet uniquement.
