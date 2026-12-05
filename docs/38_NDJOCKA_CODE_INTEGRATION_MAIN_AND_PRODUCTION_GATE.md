# 38 - NDJOCKA | Intégration de code vers main et garde-fou de production

**Date :** 2026-12-05
**Périmètre :** code du prototype, authentification, consultation des prêts P0/P1 et fiche P1.1.
**Interdiction inchangée :** aucune opération financière réelle et aucun Go métier/production.

## Chaîne de dépendances

1. PR #10 (fiche P1.1 et Vitest 4.1.12) consolidée dans la branche P0/P1 par squash.
2. PR #9 (UX P0/P1 et P1.1) consolidée dans la branche Auth par squash.
3. PR #5 porte la consolidation finale de la branche Auth vers main, après CI.

La consolidation ne change aucune règle LOAN-DEC-01..16 (toutes PENDING), n'approuve ni décaissement, ni remboursement, ni reprise des 43 prêts / 39 remboursements, et ne résout pas HIST-001 (écart 0,13 EUR).

## Garde-fou Vercel

Projet : prototype-ndjocka, équipe team_kADIdSXoe5gjB1v4caUhPoex.

Vérification faite le 05/12/2026 : la production est liée à main et les variables VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY sont configurées seulement pour les **previews**. Le frontend auth est volontairement fail-closed sans ces valeurs. Fusionner le code ne signifie donc **pas** activer l'authentification sur la production publique.

Le paramètre du projet Vercel `commandForIgnoringBuildStep` a été configuré pour ignorer un build si VERCEL_ENV = production (exit 0) et autoriser les previews (exit 1). Ce garde-fou doit rester actif tant que la recette du périmètre production n'est pas approuvée. Il ne concerne pas une migration Supabase.

Avant toute activation de production :
- Disposer de l'environnement Supabase de production approuvé, des migrations et RLS revues et des comptes administrateur réels validés.
- Configurer les variables VITE publiques de production séparément, sans exposer de clé service_role et sans réutiliser implicitement les comptes de recette.
- Vérifier les redirections Auth, le domaine Vercel, la connexion, la déconnexion et les accès interdits.
- Vérifier explicitement les étiquettes de provenance, l'affichage des fixtures, et l'absence d'écriture financière.
- Approuver le Go/No-Go métier, sécurité et exploitation, puis modifier volontairement le garde-fou Vercel et contrôler la mise en ligne.

## Contrôles de l'intégration

- CI GitHub : `npm ci`, TypeScript, ESLint, Vitest, build et Playwright Chromium, mobile Chromium, WebKit.
- Recette PostgreSQL dans un conteneur éphémère, avec attente de fin d'initialisation avant SQL, garde de schéma et tests RLS.
- En local, les trois cas Supabase Auth Chromium sur comptes fictifs (admin actif, membre, admin suspendu) ont été validés le 05/12/2026 ; ces tests ne remplacent pas une revue directe de la RLS de l'environnement de production.
- Ne pas désactiver la protection Vercel par simple effet secondaire d'une fusion Git.

## Différence intégration et publication

La fusion dans main a pour objectif un historique source unifié et sans PR ouvertes. Le site public conserve sa dernière version stable tant qu'un déploiement de production n'est pas explicitement autorisé et validé.
