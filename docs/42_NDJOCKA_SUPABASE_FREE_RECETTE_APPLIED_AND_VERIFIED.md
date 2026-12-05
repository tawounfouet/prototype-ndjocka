**Mise à jour 05/12/2026 :** Étape de recette antérieure, avec jeux synthétiques hébergés. Depuis la nouvelle demande du commanditaire, les 43 prêts et 39 remboursements du classeur sont importés en lecture seule, et les 5 lignes fictives hébergées ont été supprimées. Voir le [document 43](43_NDJOCKA_IMPORT_HISTORIQUE_EXCEL_2026_SOURCE_READONLY.md). Les règles de finance restent NO-GO.

# 42 - NDJOCKA | Application de la recette Supabase Free et preuves

**Date :** 2026-12-05
**Base :** ndjocka-supabase (rfsjnuvtbqqgxlkbpeee), eu-west-3
**Branche GitHub :** feat/ndjocka-hosted-recette-members-loans, PR #11
**Portée :** éléments ajoutés uniquement, pas de publication historique.

## Migrations Supabase appliquées

- 20261205143100_ndjocka_shared_free_readonly_recette_20261205
- 20261205143338_ndjocka_shared_recette_loans_fk_index_20261205

Ces numéros correspondent exactement à l'historique retourné par Supabase
après l'application, et les SQL correspondants sont versionnés dans GitHub.
Les SQL sources et le rejeu CI demeurent dans supabase/recette/shared.

## Contrôle avant / après

| Élément | Avant | Après |
| --- | ---: | ---: |
| Répertoire membres réels | 23 | 23 |
| Habilitations | 8 | 8 |
| Comptes Auth | 9 | 9 |
| Membres fictifs isolés | 0 | 3 |
| Prêts fictifs TEST | 0 | 2 |
| Capital initial fictif EUR | 0 | 1 500 |
| Décaissements | 0 | 0 |

Table ndjocka_loans et ndjocka_recette_members : RLS et FORCE RLS vrais.
Aucun privilège anon SELECT. authenticated dispose de SELECT sous RLS,
sans INSERT / UPDATE / DELETE. Source REF des 23 membres réels vérifiée,
sans import d'identités ni données personnelles dans les fixtures.

Les trois vérifications SQL de rôle ont été exécutées en reproduisant un
JWT pour un administrateur actif, un membre actif et un membre suspendu.
Le résultat correspond aux règles de visibilité. Cela ne remplace pas un
test REST/JWT navigateur, à exécuter sur la Preview finale.

## Contrôle de performance et sécurité

Le contrôle Supabase a signalé un index absent sur la FK des prêts fictifs.
L'index ndjocka_loans_member_ref_idx a été créé via une deuxième migration
et le contrôle « unindexed_foreign_keys » ne ressort plus.
Un avis « unused_index » immédiatement après création est normal tant
que les deux prêts de recette ne génèrent pas de trafic.

Avis de sécurité préalable indépendant du changement :
le contrôle des mots de passe divulgués est désactivé sur Supabase Auth.
Documentation : https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

## Vercel

Le projet Preview a VITE_SUPABASE_URL pointant sur le bon REF, les clés
publiques nécessaires et la protection SSO de Preview activée.

Le déploiement du dernier commit via Vercel est BLOQUÉ par la limite du
plan gratuit : HTTP 402, api-deployments-free-per-day (nouveaux
déploiements refusés pour environ un jour au moment du contrôle).
Aucun plan payant ni branche Supabase facturée n'a été créée.
Les déploiements READY plus anciens ne sont pas la nouvelle version.
Le garde-fou de production est conservé : aucune promotion vers
production n'est autorisée par cette livraison.

## Ce qui reste NO-GO

- Publication des 43 prêts ou 39 remboursements du classeur
- Validation financière, intérêts, soldes, décaissements
- Résolution HIST-001 (écart 0,13 EUR)
- Décisions LOAN-DEC-01..16 (PENDING)
- Fusion vers main tant que l'E2E réel de Preview n'est pas terminé
- Activation de production sans revue sécurité et métier

La sauvegarde globale restaurable de Supabase n'a pas été vérifiée.
La migration exécutée est additive et transactionnelle, sans toucher
aux lignes existantes. Ne pas considérer les tests Docker comme backup.
