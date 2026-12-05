# 39 - NDJOCKA | Implementation - Supabase hosted recette, Membres et Prets

Date : 2026-12-05
Statut : EN IMPLEMENTATION / GO LIMITÉ AUX FIXTURES SYNTHÉTIQUES
Branche : feat/ndjocka-hosted-recette-members-loans
Source : Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx (Drive 1w9SiLP6gQxAlwq9UrOSFMIqZ0OOCJ03W)

## Objectif et perimetre

Livrer une Preview Vercel reliée à un Supabase **hébergé et distinct** pour
valider un administrateur actif, un membre ordinaire et un compte suspendu,
la lecture de membres et de prêts de recette, les politiques RLS et la fiche P1.1.

**Interdiction** : ne jamais remplacer l'instance contenant les 23 vrais membres
(rfsjnuvtbqqgxlkbpeee) par un environnement de test, importer des données
financières historiques dans les tables visibles, utiliser une clé privilégiée
dans le frontend, supprimer ou modifier les données réelles.

## Etat confirmé

- main : Auth, P0/P1 et P1.1 intégrés, CI verte au commit 53989283.
- Supabase réel : 23 membres / 8 habilitations, tables prêts et remboursements absentes.
- Source Excel : 43 prêts / 39 remboursements renseignés ; 200/300 slots
  sont des capacités de formulaire, pas des opérations.
- Capital source : 50 568,93 EUR ; remboursements : 33 469,91 EUR.
- Solde affiché : 17 099,15 EUR ; arithmétique : 17 099,02 EUR.
- HIST-001 sur P002-26 : 0,13 EUR toujours non rapprochés.
- LOAN-DEC-01..16 : décisions métier PENDING.
- Vercel : production protégée ; preview branch-specific ignorée jusqu'à
  ce qu'un Supabase isolé soit configuré.

## Deux parcours séparés

### A. Recette synthétique prioritaire

1. Obtenir l'accord pour l'organisation Supabase et le coût de la branche.
2. Créer une branche Supabase neuve qui ne copie aucune donnée réelle.
3. Vérifier la cible, la liste des migrations, les variables et les secrets.
4. Appliquer le bootstrap/schéma **uniquement sur la nouvelle cible isolée**.
5. Seed 3 membres fictifs, 2 prêts fictifs et comptes Auth de test.
6. Tester admin actif, membre, administrateur suspendu, anon et refus d'écriture.
7. Pointer la Preview Vercel vers les **variables publiques** de la branche.
8. Enregistrer captures, URL, résultats E2E, Go/No-Go.

Le fichier design SQL 30 conserve son garde-fou; la recette est une séquence
séparée sous supabase/recette/hosted et ne doit pas être installée sur main
ou sur le Supabase contenant les 23 vraies fiches.

### B. Historique 2026 en lecture seule

1. Geler le classeur, recalculer SHA-256 et la version de mapping.
2. Parcourir les positions prêts 8..207 et remboursements 215..514,
   sans confondre lignes vides et opérations.
3. Rapport agrégé local, montants en centimes exacts et issues expurgées.
4. Valider source, dates, références FK, totaux et HIST-001.
5. Staging privé seulement après autorisation de la trésorerie et de sécurité.
6. Publication visible seulement avec LOAN-DEC-09/10/16, preuve et GO explicite.

## Composants livrés dans la branche

- scripts/historical-import/dry_run.py : lecture locale XLSX, aucune requête réseau,
  rapport JSON autorisé sans noms/coordonnées, source_as_of_date non inventée.
- tests/historical_import/test_dry_run.py : centimes, rapprochement, confidentialité,
  mauvais hash, références orphelines et lignes partielles.
- supabase/recette/hosted/ : bootstrap synthétique, 9 tables et RLS,
  seed de 2 prêts, tests des rôles et privilèges ; jamais migrations prod.
- scripts/recette-hosted-local.sh : exécution PostgreSQL dans Docker jetable,
  sans port exposé, et test d'idempotence.
- scripts/recette/hostedTargetGuard.mjs et setupHostedAuth.mjs : refus
  du projet réel et création des comptes fictifs seulement avec un secret serveur
  fourni en environnement de confiance.
- .github/workflows/ci.yml : suite frontend, RLS SQL de recette et dry-run synthétique.
- docs/40... et docs/41... : audit des environnements et suivi des gates.

## Test de l'extraction historique

En local, dans un environnement privé avec la copie autorisée du XLSX :

~~~bash
python -m pip install -r scripts/historical-import/requirements.txt
python scripts/historical-import/dry_run.py \
  /chemin/prive/Gestion_NJOCKA_2026_fiche_recapitulative_REPAREE.xlsx \
  --expected-sha256 EMPREINTE_VERIFIEE \
  --output /chemin/prive/rapport-agrege.json
~~~

Conserver hors de Git tout fichier Excel et rapport détaillé. Le script ne
transmet pas de données à Supabase ou Vercel.

## Activation du parcours A - uniquement après autorisation de coût

Créer un branche Supabase isolée après accord; relever son nouveau REF et
l'URL correspondante. Exécuter les scripts SQL dans cet ordre sur la **seule**
cible autorisée (par outil de migration avec REF explicite et revue) :

1. migrations Auth/annuaire existantes dans la nouvelle branche ;
2. 10_bootstrap_synthetic_only.sql (refuse toute fiche réelle) ;
3. 20_loans_schema_readonly.sql ;
4. 30_seed_synthetic_loans.sql ;
5. 40_verify_hosted_schema_rls.sql ;
6. création des trois comptes fictifs via setupHostedAuth.mjs.

Le script setupHostedAuth exige :
- NDJOCKA_RECETTE_PROJECT_REF (jamais rfsjnuvtbqqgxlkbpeee)
- SUPABASE_URL exact
- NDJOCKA_HOSTED_RECETTE_CONFIRM=SYNTHETIC_ONLY
- SUPABASE_SERVICE_ROLE_KEY (secret local, jamais VITE_*)
- NDJOCKA_LOCAL_TEST_PASSWORD (mot de passe fort, en variable privée).

Le schéma de recette est enregistré sous des noms non-migration. Pour une
activation approuvée, générer de véritables migrations horodatées selon la
version courante de la CLI et revoir le diff; ne jamais déplacer le fichier
design SQL 30 tel quel sous supabase/migrations.

## Conditions GO / NO-GO

G0 cible isolée et coût accepté : EN ATTENTE.
G1 migration RLS testée dans Docker : TESTABLE EN CI.
G2A comptes, API et Preview Vercel hébergés : EN ATTENTE D'INSTANCE.
G2B extraction historique privée : IMPLEMENTEE, PAS DE GEL VALIDE.
G3 staging réel : NO-GO.
G4 publication des 43/39 historiques : NO-GO.
G5 consultation des prêts historiques : NO-GO.
G6 Preview fonctionnelle Auth + P1.1 : NO-GO avant tests réels hébergés.
G7 production : NO-GO.
G8 écritures financières : NO-GO.

Références : docs/27..38, particulièrement 29 (règles), 30 (SQL de
conception non activable), 31 (mapping), 38 (garde-fou de production).
