# NDJOCKA - Banc de recette des prêts (PostgreSQL éphémère)

**Environnement fictif exclusivement. Aucun accès à Supabase hébergé.**

Ce dossier sert à vérifier la conception SQL du document 30 avant toute discussion sur l'activation d'un prêt réel. Les décisions métier restent **PENDING** et les données de l'association ne sont pas copiées ici.

## Prérequis

Docker Desktop ou OrbStack avec une interface Docker fonctionnelle. Le conteneur utilise `postgres:17-alpine`, la même version majeure que le projet Supabase principal. Le script ne publie **aucun port** et ne laisse aucun volume persistant.

Depuis la racine du dépôt :

```bash
bash scripts/recette-loans-local.sh
```

Le script crée la base temporaire `ndjocka_loans_recette`, injecte des rôles et membres synthétiques, refuse explicitement le SQL dans une base de mauvais nom, installe **en local seulement** le schéma des prêts proposé, puis vérifie la RLS. Le conteneur est supprimé à la fin, y compris si un test échoue.

## Contrôles effectués

| Contrôle | Attendu |
| --- | --- |
| Table sentinelle et nom de base | Obligatoires |
| 9 tables de prêts | Présentes en recette |
| 2 tables de staging privé | Présentes, invisibles aux rôles navigateur |
| RLS forcée sur tables de prêts | Oui |
| `anon` | Aucun accès aux prêts |
| `authenticated` | Lecture autorisée par la politique uniquement |
| Admin actif synthétique | Lit 3 membres et 2 prêts fictifs |
| Membre actif synthétique | Ne lit ni prêts ni annuaire collectif |
| Admin suspendu synthétique | Aucun accès |
| INSERT/UPDATE/DELETE sur prêts depuis navigateur | Refusés |
| Principal, intérêts calculés, intérêts encaissés | Agrégats distincts |
| Journal de prêt | Append-only |
| Test de garde-fou contre base non autorisée | Refus vérifié |

Les testeurs utilisent uniquement des identifiants fictifs `M001-99` à `M003-99` et des prêts `TEST-LOAN-001` et `TEST-LOAN-002`. Aucun nom réel, reçu, fichier Excel ni secret Supabase n'entre dans ce banc.

## Avertissements de sécurité

- Ne **jamais** copier ce script sandbox dans `supabase/migrations/`.
- Ne **jamais** supprimer le `RAISE EXCEPTION` du fichier `docs/30_NDJOCKA_LOANS_SUPABASE_SCHEMA_AND_RLS.sql` pour exécuter dans le SQL Editor de production.
- Ne **jamais** lancer un import des 43 prêts sur la base de membres existante sans arbitrage LOAN-DEC-09/10/16.
- Le test de sécurité utilise des rôles SQL simulés et **ne remplace pas** une recette Supabase Auth/PostgREST avec de vrais JWT fictifs en recette séparée.
- Ne pas faire de `supabase db push` ou `supabase migration up --linked` à partir des scripts de ce dossier.
- L'environnement de Preview Vercel pointe actuellement vers les vrais membres et n'est pas un environnement isolé.
- Ne jamais committer `.env.local`, des clés `service_role` ni le répertoire auxiliaire `ndjocka-demo-auth/`.

## Evolution vers Supabase local complet

Une fois les décisions pertinentes cadrées, utiliser Supabase CLI et un moteur Docker sur le Mac avec une **configuration locale distincte**. La CLI lance une pile Auth/PostgREST/PostgreSQL locale ; elle ne doit pas être liée au projet de production pour cette recette.

Documentation officielle :
- https://supabase.com/docs/guides/local-development
- https://supabase.com/docs/guides/deployment/branching

La recette finale devra utiliser les vraies tables et politiques RLS validées, de faux comptes Auth, un stockage privé de justificatifs, puis les tests d'idempotence et de remboursement en concurrence. Aucun de ces points n'est déclaré validé par le banc PostgreSQL de cette itération.
