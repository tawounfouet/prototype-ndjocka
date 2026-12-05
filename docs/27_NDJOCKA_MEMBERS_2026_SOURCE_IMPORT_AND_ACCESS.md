# 27 - NDJOCKA | Import de l'annuaire 2026 et habilitations

**Statut :** import Supabase effectué / affichage React livré sur branche d'authentification, recette des comptes actifs à faire.

## Source et périmètre

- Classeur privé : `Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx` (Google Drive, identifiant `1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W`).
- Onglet source : `Liste des membres`. Pas d'import automatique des autres onglets financiers.
- Empreinte SHA-256 du fichier vérifiée lors de l'import : `915dc5b5ea7f3aa1ca51cdb16097d5110c1c2e379a5a25745c183287d73cd15d`.
- Import réalisé le 4 décembre 2026 dans le projet Supabase dédié `ndjocka-supabase`, référence `rfsjnuvtbqqgxlkbpeee`, table `public.ndjocka_members`.
- 23 fiches importées par référence d'origine `M001-26` à `M023-26`, sans doublons.
- Import idempotent par `member_ref`, sans suppression arbitraire des lignes absentes de la source. Une réimportation requiert relecture, qualification et validation.

## Mapping

| Excel | Supabase | Remarque |
| --- | --- | --- |
| ID membre | `member_ref` | Identifiant métier unique, non UUID Auth |
| Nom / Prénom | `last_name` / `first_name` | Aucun nom inventé si absent |
| Fonction | `association_function` | Fonction associative, pas rôle technique admin |
| Montant de la cotisation | `contribution_reference_amount` | Référence source, pas encaissement |
| Montant du repas | `meal_reference_amount` | Référence source, pas encaissement |
| Numéro de téléphone | `phone_raw` | Valeur brute, indicatif non déduit |
| Adresse mail | `email` | N'entraîne pas création d'utilisateur |
| Adresse postale (N°, Voie, Libellé, Code postal, Ville) | `address_number`, `address_street_type`, `address_street_name`, `postal_code`, `city` | Champs séparés, sensibles |
| Année adhésion | `joined_year` | Origine telle quelle |
| Garants, niveaux 1 à 3 | `guarantor_level_1`, `guarantor_level_2`, `guarantor_level_3` | Noms non automatiquement reliés à des membres |
| Fiche Complète | `profile_complete_source` | Oui -> true, vide -> null ; pas un statut d'adhésion |
| Onglet et ligne | `source_sheet`, `source_row` | Traçabilité de l'import |

**Exclusions volontaires :** `Info Complémentaire` (colonne N) contient notamment des codes d'entrée et des indications d'accès à des logements. Ces informations ne sont ni importées ni versionnées. L'ancienneté calculée (colonne P) n'est pas persistée : elle est dérivable. Le classeur privé et les données de personnes ne sont pas committés dans GitHub.

## Qualité de la donnée

- 3 noms de famille manquants.
- 19 adresses e-mail manquantes.
- 6 villes manquantes.
- 1 code postal de moins de cinq caractères, à vérifier sur la source sans correction automatique.
- Seules 4 fiches sont explicitement marquées « oui » dans le champ `Fiche Complète` ; les autres restent inconnues, pas rejetées.
- Aucun statut `actif` / `suspendu` d'adhésion n'est déduit des cotisations, de la fonction ou du champ `Fiche Complète`.

## Confidentialité et droits d'accès

- Table `public.ndjocka_members` : RLS activée et forcée.
- `anon` : aucun accès SELECT.
- `authenticated` : SELECT autorisé uniquement si l'utilisateur possède la ligne `ndjocka_access` avec `role = 'admin'` et `status = 'active'`.
- Aucun INSERT / UPDATE / DELETE depuis le navigateur.
- Test de lecture en tant que `authenticated` sans JWT : zéro ligne visible.
- L'annuaire est consultable en lecture seule sous l'onglet « Membres », mode « Annuaire 2026 (Supabase) », après vérification de la session et des droits. La maquette fictive demeure dans un mode distinct.
- Aucune association automatique avec `auth.users`, aucun mot de passe, aucune habilitation déduite des noms ou e-mails.

## Ce qui n'a pas été effectué

- Aucun transfert des opérations financières vers des écritures comptables.
- Aucun calcul de KPI réels à partir de la table `ndjocka_members`.
- Aucun changement des six membres fictifs utilisés par les simulations de prêts.
- Aucun déploiement en production ni mise à disposition publique de données personnelles.

## Contrôles de recette restants

1. Dans Supabase Auth, vérifier un compte réel de recette avec `ndjocka_access.admin/active`.
2. Connecter localement la branche `feat/supabase-auth-shadcn` (et vérifier les variables publiques Preview).
3. Dans « Membres > Annuaire 2026 (Supabase) », constater les 23 lignes ; vérifier la recherche et les champs manquants.
4. Avec un rôle membre, sans rôle, ou un compte suspendu : l'annuaire doit être inaccessible.
5. Conserver les données de maquette séparées des données réelles tant que les règles financières et les permissions n'ont pas été approuvées.
6. Remédier à l'alerte Supabase « Leaked Password Protection Disabled » dans les paramètres Auth si le plan le permet.
