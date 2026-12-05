**Mise à jour 05/12/2026 :** Étape de recette antérieure, avec jeux synthétiques hébergés. Depuis la nouvelle demande du commanditaire, les 43 prêts et 39 remboursements du classeur sont importés en lecture seule, et les 5 lignes fictives hébergées ont été supprimées. Voir le [document 43](43_NDJOCKA_IMPORT_HISTORIQUE_EXCEL_2026_SOURCE_READONLY.md). Les règles de finance restent NO-GO.

# 40 - NDJOCKA | Audit sécurité et isolation sur Supabase Free

**Date :** 2026-12-05
**Décision :** une seule base gratuite, sans branche hébergée payante.

## Contrôles déjà observés

- Instance ndjocka-supabase, ref rfsjnuvtbqqgxlkbpeee, ACTIVE_HEALTHY.
- 23 vrais membres dans ndjocka_members, 8 habilitations dans ndjocka_access,
  9 comptes dans auth.users.
- RLS annuaire : administrateur actif uniquement.
- RLS habilitations : chaque utilisateur lit seulement son rôle et statut.
- Aucune table ndjocka_loans avant migration.

## Garanties de la nouvelle architecture

- Aucun membre fictif inséré dans l'annuaire réel.
- 3 identités fictives dans ndjocka_recette_members, FK propre.
- Prêts uniquement TEST-LOAN, statut source SYNTHETIC_RECETTE.
- Seuls les comptes administrateurs actifs voient ces deux nouvelles tables.
- FORCE RLS, aucun grant client d'écriture.
- ndjocka_staging est un schéma privé, vide et inaccessible à la Data API.
- Les comptes membres et suspendus n'accèdent à aucune fiche financière.
- Les 43/39 opérations historiques restent non importées.

## Déploiement et secrets

La Preview Vercel doit rester protégée par SSO. Vérifier URL et clé publique
Supabase avant publication. Ne pas exposer service_role, mots de passe
PostgreSQL ou JWT secrets dans le bundle frontend. Supprimer des variables
Vercel non nécessaires uniquement après avoir confirmé les consommateurs.

La production Vercel reste derrière le garde-fou de build existant.
Une fusion Git n'équivaut pas à une activation en production.

## Sauvegarde et reprise

Cette migration est additive, transactionnelle et limitée aux objets nouveaux.
Elle ne remplace pas un dump restaurable et aucune sauvegarde complète
vérifiée n'est prétendue ici.
La restauration éventuelle ne concerne que les tables fictives, après un
contrôle qu'elles ne contiennent rien d'autre que les 3 membres et 2 prêts
de recette. Aucun DROP de tables métier existantes.

## Blocages métier

HIST-001 (+0,13 EUR) et LOAN-DEC-01..16 restent PENDING.
Ne pas assimiler simulations, données sources et créances financières.