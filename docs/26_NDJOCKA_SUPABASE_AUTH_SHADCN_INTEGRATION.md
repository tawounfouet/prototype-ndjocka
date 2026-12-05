# 26 - NDJOCKA | Supabase Auth, Vercel et interface shadcn/ui

Statut : **IMPLEMENTED IN FEATURE BRANCH / ACTIVATION PENDING**

## Objectif

Ajouter une page d'authentification reprenant la composition visuelle à deux panneaux du parcours d'AssoLedger (référence : `tawounfouet/assoledger`, branche `feat/rem20d-oauth-google`) et des blocs shadcn/ui, tout en conservant le branding noir, crème et or des Amis du NDJOCKA.

Il s'agit d'une **nouvelle intégration Supabase Auth**. AssoLedger utilise **Neon Auth** dans sa branche de référence : le code d'authentification n'a donc pas été copié ou réutilisé comme backend.

## Architecture livrée

- Frontend React 19 / Vite / Tailwind 3.
- Primitives shadcn/ui : `src/components/ui/{button,input,label,card}.jsx`, `class-variance-authority`, `@radix-ui/react-label`, `@radix-ui/react-slot`, `clsx`, `tailwind-merge`.
- Supabase JS : `src/lib/supabase.js`, variables publiques Vite et persistance de session gérées par Supabase Auth.
- Page de connexion : `src/auth/AuthScreen.jsx` et `src/styles/auth.css`, responsive, e-mail / mot de passe, visibilité du mot de passe et réinitialisation.
- Google OAuth : uniquement si activé explicitement dans le projet Supabase ET via `VITE_SUPABASE_GOOGLE_ENABLED=true`. Le fournisseur reste visiblement désactivé sinon.
- Autorisation : `src/auth/AuthProvider.jsx` et `src/auth/accessPolicy.js`, accès refusé si aucune identité, aucune ligne d'accès active ou rôle inconnu.
- SQL : `supabase/migrations/20261204_001_ndjocka_auth_access.sql`. La table `public.ndjocka_access` est protégée par RLS ; l'utilisateur authentifié ne peut lire que **son propre rôle**. Il ne peut ni attribuer ni modifier ses permissions depuis le navigateur.

## Activation via l'intégration Supabase du compte Vercel

L'intégration Marketplace Supabase existe : `icfg_uu419J9jDwKWYkHBI4YLulBQ` (compte Vercel). À l'inspection, aucun projet Supabase n'était encore attaché au projet Vercel `prototype-ndjocka`, et celui-ci n'avait aucune variable d'environnement.

1. Dans Vercel, ouvrir le projet **prototype-ndjocka > Storage / Integrations**, sélectionner Supabase et créer ou connecter un **projet Supabase dédié à NDJOCKA**, de préférence dans la région UE décidée par le responsable des données. Ne pas réutiliser la base métier d'AssoLedger.
2. Associer l'intégration aux environnements souhaités (au moins Preview pour la recette ; Production après validation).
3. Configurer les variables suivantes dans le projet Vercel :
   - `VITE_SUPABASE_URL` : URL publique HTTPS du projet (non secrète).
   - `VITE_SUPABASE_PUBLISHABLE_KEY` : clé **publishable** (ou clé publique anon héritée). Jamais `service_role` / `sb_secret_*`.
   - `VITE_SUPABASE_GOOGLE_ENABLED` : `false` tant que Google OAuth n'est pas paramétré.
   Les noms auto-provisionnés par Vercel peuvent différer : adapter le mapping sans divulguer de clé privée. La logique Vite accepte aussi `VITE_PUBLIC_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` et `VITE_PUBLIC_SUPABASE_ANON_KEY`.
4. Dans Supabase > SQL Editor, inspecter et appliquer `supabase/migrations/20261204_001_ndjocka_auth_access.sql`. Ne pas exécuter sur une base partagée sans revue.
5. Dans Supabase > Authentication > URL Configuration, définir le Site URL sur le domaine de production et ajouter les URLs de prévisualisation autorisées. Éviter les redirections génériques non nécessaires.
6. Dans Supabase > Authentication > Providers, activer **Email**. Activer Google seulement après configuration de ses identifiants OAuth, URI de callback et domaines autorisés.
7. Inviter ou créer un **compte utilisateur réel**, puis attribuer son rôle depuis un contexte administrateur SQL fiable, après vérification de son identité. Exemple conceptuel (adapter et confirmer l'identité) :

```sql
insert into public.ndjocka_access (user_id, role, status)
select id, 'admin', 'active'
from auth.users
where email = 'email-confirme@exemple.fr'
on conflict (user_id) do update
set role = excluded.role, status = excluded.status, updated_at = now();
```

8. Confirmer l'habilitation en ouvrant une session valide sur Vercel. Un compte authentifié **sans rôle actif** doit afficher `Accès non attribué`, et non un tableau de bord.

## Périmètre et sécurité

- La page d'authentification est une vraie interface d'authentification Supabase une fois reliée à un projet.
- Un utilisateur authentifié n'obtient **jamais** le rôle administrateur par défaut.
- `ndjocka_access` est une table de contrôle d'accès, **pas** un modèle de cotisations, de prêts, de comptes ou d'épargne.
- Le tableau de bord existant utilise encore des **données synthétiques incorporées au frontend** : une connexion ne les rend pas confidentielles. Les véritables données devront être stockées derrière RLS et des API sécurisées avant toute utilisation réelle.
- Pas de demande d'inscription publique dans cette itération. Création de comptes / invitations gérées par l'administrateur.
- Aucune mise à jour des données financières, création d'un membre réel ou envoi de messages n'est implémenté.
- En l'absence de variables Supabase, le panneau de connexion affiche **Configuration en attente** et refuse d'afficher l'administration : aucun faux login ne contourne l'accès.
- La version de production actuellement publiée ne doit pas être remplacée par cette branche tant que l'intégration Vercel, le schéma et au moins un compte autorisé ne sont pas validés.

## Recette obligatoire avant fusion production

1. Aucune variable Supabase : panneau de connexion visible, désactivé, aucune fuite de page administration.
2. Mot de passe erroné : erreur générique et aucune session.
3. Identifiants valides mais aucun rôle : `Accès non attribué`.
4. Rôle `member` actif : page membre non financière, sans données personnelles fictives d'un autre membre.
5. Rôle `admin` actif : tableau de bord et parcours existants utilisables.
6. Déconnexion admin et membre : retour à la connexion, accès bloqué à l'administration.
7. `?espace=membre` sans session : accès bloqué.
8. Mot de passe oublié / réinitialisation : chemin d'e-mail valide et mot de passe renouvelé.
9. Google OAuth : désactivé jusqu'à la configuration réelle, ensuite callback et vérification de rôle.
10. Tests E2E Chromium desktop et mobile ; Safari iPhone à vérifier.
11. Contrôles RLS en SQL : utilisateur A ne peut lire ni écrire le rôle de B, rôle non attribuable depuis `anon`.
12. Environnements Preview/Production distincts ou explicitement validés ; jamais de clé `service_role` dans le bundle.
