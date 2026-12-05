**Mise à jour 05/12/2026 :** Étape de recette antérieure, avec jeux synthétiques hébergés. Depuis la nouvelle demande du commanditaire, les 43 prêts et 39 remboursements du classeur sont importés en lecture seule, et les 5 lignes fictives hébergées ont été supprimées. Voir le [document 43](43_NDJOCKA_IMPORT_HISTORIQUE_EXCEL_2026_SOURCE_READONLY.md). Les règles de finance restent NO-GO.

# 41 - NDJOCKA | Rapport de recette Supabase Free

**Date :** 2026-12-05
**PR :** #11, implémentation sans branche payante.

## Résultat logiciel

- SQL additif et contrôles sous supabase/recette/shared.
- Tests PostgreSQL Docker sans port exposé ; exercice des rôles et du refus
  des écritures client.
- 3 identités de recette et 2 prêts fictifs distincts des vrais membres.
- Frontend : noms de recette récupérés depuis leur propre table RLS et
  bandeau explicite de provenance des données de test.
- Extracteur XLSX privé en lecture seule et tests Python sur données
  purement fictives ; aucun import historique.
- CI et tests navigateur intégrés à GitHub Actions.

## Compteurs de référence

| Objet | Référence avant | Cible additive |
| --- | ---: | ---: |
| ndjocka_members | 23 | 23 inchangé |
| ndjocka_access | 8 | 8 inchangé |
| auth.users | 9 | 9 inchangé |
| ndjocka_recette_members | absent | 3 fictifs |
| ndjocka_loans | absent | 2 fictifs (1 500 EUR) |
| historiques publiés | 0 | 0 |
| remboursements réels | 0 | 0 |

## Historique 2026, non certifié

43 prêts / 39 remboursements dans le classeur.
Capital initial 50 568,93 EUR ; principal remboursé 33 469,91 EUR.
Reste arithmétique 17 099,02 EUR ; reste source 17 099,15 EUR.
HIST-001 = 0,13 EUR, PENDING, sans correction arbitraire.
Aucun de ces montants n'a été publié dans les nouvelles tables.

## Gates

CI SQL : SUCCESS sur le commit c4610cb.
Supabase live additif : APPLIQUÉ et vérifié (23/8/9 inchangés, 3/2 fictifs).
RLS SQL par rôles : VALIDÉ, tests REST/JWT navigateur encore à exécuter.
Vercel Preview SSO : configuration vérifiée, nouveau build bloqué par quota Free.
Production et mutations financières : NO-GO.