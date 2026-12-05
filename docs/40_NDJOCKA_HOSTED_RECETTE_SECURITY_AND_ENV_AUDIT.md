# 40 - NDJOCKA | Audit des environnements de recette et de sécurité

Date : 2026-12-05
Statut : AUDIT TECHNIQUE / ENVIRONNEMENT HÉBERGÉ ISOLÉ NON CRÉÉ

## Etat vérifié

| Ressource | Etat / preuve |
| --- | --- |
| GitHub main | 53989283, Auth et Prêts P0/P1/P1.1 déjà fusionnés |
| Supabase actuel | ndjocka-supabase, ref rfsjnuvtbqqgxlkbpeee |
| Tables public | ndjocka_members : 23 ; ndjocka_access : 8 |
| Prêts et remboursements | ndjocka_loans et ndjocka_loan_principal_repayments absentes |
| Migrations prod | 20261204204347_ndjocka_auth_access ; 20261204210526_ndjocka_members_source_2026 |
| Branches Supabase | Aucune branche hébergée existante |
| Vercel | prototype-ndjocka / Vite, production depuis main |
| Variables | Variables publiques et secrets de DB présents en Preview, production non prête |
| Protection de Preview | SSO de Preview activé |
| Publication financière | Aucune autorisation |

## Risques et mesures

1. La Preview non isolée peut pointer vers le Supabase ayant 23 vraies fiches.
   Le build de cette branche GitHub est donc ignoré dans Vercel jusqu'à ce
   qu'une cible isolée et ses seules variables publiques soient configurées.
2. Une branche Supabase peut entraîner des coûts horaires. Sa création exige
   une confirmation explicite de la tarification et de l'organisation.
   **Aucune branche n'a été créée ou payée** dans ce lot.
3. Des clés service_role, JWT et accès PostgreSQL existent dans le contexte
   Preview de Vercel : revoir et retirer les variables serveur non requises
   avant activation d'une Preview publique. Ne jamais les préfixer VITE_.
4. Le frontend reste fail-closed sans URL et clé publique valides.
5. Les 23 membres historiques ne sont pas un jeu de fixtures. Aucun compte
   Auth ne doit être inféré depuis un nom ou courriel du classeur.
6. Ne pas exécuter docs/30 sur le projet réel, ni supprimer son garde-fou.
7. Le SQL de recette fonctionne uniquement avec une sentinelle créée dans un
   environnement vide, après une vérification de cible.
8. Supabase Data API : les nouvelles tables de public peuvent ne pas être
   exposées automatiquement depuis les changements de 2026. Vérifier la
   configuration d'exposition et les GRANT/RLS sur la branche isolée.
9. RLS vérifiée en CI PostgreSQL : cela ne remplace pas le test Supabase
   réel Auth/JWT/REST sur la branche hébergée.

## Garde-fou Vercel

Ignored Build Step configuré pour :
- ignorer toute construction en PRODUCTION ;
- ignorer les Preview de feat/ndjocka-hosted-recette-members-loans
  tant que l'environnement Supabase isolé n'est pas vérifié ;
- conserver le comportement des autres previews.

Le garde-fou ne doit être désactivé qu'après validation de G2A et
vérification de la nouvelle configuration de Preview. Vérifier la
dernière version de production séparément, sans confondre intégration et publication.

## Décisions nécessaires avant étape hébergée

- Confirmer l'organisation Supabase à utiliser.
- Afficher et accepter explicitement le coût de la branche ou du projet isolé.
- Autoriser et tester la migration sur la nouvelle branche vide.
- Désigner un responsable de recette et de révocation des comptes de test.
- Confirmer les URLs Auth et la protection SSO de la preview.
- Prévoir sauvegarde/restauration si l'environnement a une valeur durable.

## Limites de l'audit

Il ne prouve ni l'isolation d'un environnement non créé, ni la validité
contractuelle de l'historique 2026. Les décisions LOAN-DEC demeurent PENDING.
