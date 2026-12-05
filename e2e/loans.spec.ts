import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/loans-harness.html');
  await expect(page.getByRole('heading', {name: 'Gestion des prêts'})).toBeVisible();
});

test('la vue réelle ne remplace jamais une table absente par les prêts fictifs', async ({page}) => {
  await expect(page.getByRole('heading', {name: 'Module Prêts non activé'})).toBeVisible();
  await expect(page.getByText('P-001')).toHaveCount(0);
  await expect(page.getByText('K. Martin')).toHaveCount(0);
  await expect(page.getByText('LECTURE SEULE', { exact: true })).toBeVisible();
});

test('les 23 membres synthétiques sont consultables sans aucune présélection', async ({page}) => {
  await page.getByRole('button', {name: 'Nouveau dossier'}).click();
  await expect(page.getByRole('heading', {name: 'Étape 1 - Sélection du membre'})).toBeVisible();
  await expect(page.getByText('23 résultat(s) sur 23 fiches')).toBeVisible();
  await expect(page.getByRole('group', {name:'Sélectionner un membre'}).locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Suivant', exact:true})).toBeDisabled();

  await page.getByRole('searchbox', {name: 'Rechercher un membre (nom ou référence)'}).fill('M001-26');
  await expect(page.getByText('1 résultat(s) sur 23 fiches')).toBeVisible();
  await page.getByRole('button', {name:/M001-26/}).click();
  await expect(page.getByRole('button', {name: 'Suivant', exact:true})).toBeEnabled();
});

test('le parcours trois étapes calcule la projection sans écriture', async ({page}) => {
  await page.getByRole('button', {name: 'Nouveau dossier'}).click();
  await page.getByRole('button', {name:/M001-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  await expect(page.getByRole('heading', {name:'Étape 2 - Détails et simulation'})).toBeVisible();

  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('1000');
  await page.getByRole('textbox', {name:'Taux mensuel hypothétique (%)'}).fill('5');
  await page.getByLabel('Date envisagée').fill('2026-12-04');
  await page.getByRole('textbox', {name:'Remboursement hypothétique (€)'}).fill('400');

  await page.getByRole('button', {name:/Voir le récapitulatif/}).click();
  await expect(page.getByRole('heading', {name:'Étape 3 - Récapitulatif indicatif'})).toBeVisible();
  await expect(page.getByRole('row', {name:/^1 .*600,00.*400,00.*30,00/})).toBeVisible();
  await expect(page.getByRole('button', {name:/Enregistrer un prêt réel/})).toBeDisabled();
  await expect(page.getByText(/aucun prêt ni remboursement ne sera enregistré/i)).toBeVisible();
});

test('un montant invalide est refusé et le remboursement intégral ne génère pas d intérêt', async ({page}) => {
  await page.getByRole('button', {name:'Nouveau dossier'}).click();
  await page.getByRole('button', {name:/M003-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('12foo');
  await expect(page.getByText(/Montant invalide/)).toBeVisible();
  await expect(page.getByRole('button', {name:/Voir le récapitulatif/})).toBeDisabled();
  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('1000');
  await page.getByLabel('Date envisagée').fill('2026-12-04');
  await page.getByRole('textbox', {name:'Remboursement hypothétique (€)'}).fill('1000');
  await page.getByRole('button', {name:/Voir le récapitulatif/}).click();
  await expect(page.getByRole('row', {name:/^1 .*0,00.*1.*000,00.*0,00/})).toBeVisible();
});

test('le module est unifié et ne propose plus deux flux de prêts concurrents', async ({page}) => {
  await expect(page.getByRole('button', {name:'Maquette fictive'})).toHaveCount(0);
  await expect(page.getByRole('button', {name:'Consultation Supabase'})).toBeVisible();
  await page.getByRole('button', {name:'Préparer un dossier'}).click();
  await expect(page.getByRole('heading', {name:'Étape 1 - Sélection du membre'})).toBeVisible();
  await page.getByRole('button', {name:'Retour à la liste'}).click();
  await expect(page.getByRole('heading', {name:'Module Prêts non activé'})).toBeVisible();
  await expect(page.getByText('K. Martin')).toHaveCount(0);
});

test('les montants persistés sont visualisés sans calcul de solde inventé', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans');
  await expect(page.getByRole('heading', {name:'Capitaux initiaux par prêt'})).toBeVisible();
  await expect(page.getByRole('region', {name:'Vue financière des prêts consultés'})).toBeVisible();
  await expect(page.getByText('1 500,00 €')).toBeVisible();
  await expect(page.getByText('TEST-LOAN-001').first()).toBeVisible();
  const detailButton = page.getByRole('button', {name:'Détail'}).first();
  await expect(detailButton).toHaveAttribute('aria-expanded', 'false');
  await detailButton.click();
  const detail = page.getByRole('region', {name:'Détail du prêt'});
  await expect(detail).toBeVisible();
  await expect(detail.getByText(/Aucun calcul de capital restant dû/)).toBeVisible();
  await expect(detail.getByRole('heading', {name:'Détail du prêt TEST-LOAN-001'})).toBeVisible();
});

test('le graphique de simulation est indicatif et tout enregistrement réel reste désactivé', async ({page}) => {
  await page.getByRole('button', {name:'Préparer un dossier'}).click();
  await page.getByRole('button', {name:/M001-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('1000');
  await page.getByLabel('Date envisagée').fill('2026-12-05');
  await page.getByRole('button', {name:/Voir le récapitulatif/}).click();
  await expect(page.getByRole('heading', {name:'Cumul des intérêts hypothétiques'})).toBeVisible();
  await expect(page.getByRole('button',{name:/Enregistrer un prêt réel/})).toBeDisabled();
});

test('la page de préparation reste utilisable sur un petit écran', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button', {name:'Nouveau dossier'}).click();
  await expect(page.getByRole('heading', {name:'Étape 1 - Sélection du membre'})).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
});


test('la qualification déclarative reste non approuvée et ne persiste pas', async ({page}) => {
  await page.getByRole('button', {name:'Nouveau dossier'}).click();
  await page.getByRole('button', {name:/M001-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  const qualification = page.getByRole('region', {name:'Qualification métier non validée'});
  await expect(qualification).toBeVisible();
  await expect(qualification.getByText(/0 \/ 5 point/)).toBeVisible();
  await qualification.getByRole('combobox', {name:'Tontine déjà perçue'}).selectOption('yes');
  await qualification.getByRole('combobox', {name:'Ancienneté et adhésion effective'}).selectOption('declared');
  await expect(qualification.getByText(/2 \/ 5 point/)).toBeVisible();

  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('1000');
  await page.getByLabel('Date envisagée').fill('2026-12-05');
  await page.getByRole('textbox', {name:'Remboursement hypothétique (€)'}).fill('400');
  await page.getByRole('button', {name:/Voir le récapitulatif/}).click();

  const summary = page.getByRole('region', {name:'Synthèse financière indicative'});
  await expect(summary).toBeVisible();
  await expect(summary.getByText('600,00 €')).toBeVisible();
  await expect(summary.getByText('360,00 €')).toBeVisible();
  await expect(page.getByText('Déjà perçue (déclaration)')).toBeVisible();
  await expect(page.getByRole('button', {name:/Enregistrer un prêt réel/})).toBeDisabled();

  await page.getByRole('button', {name:'Retour à la liste'}).click();
  await page.getByRole('button', {name:'Nouveau dossier'}).click();
  await page.getByRole('button', {name:/M001-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  await expect(page.getByText(/0 \/ 5 point/)).toBeVisible();
});

test('la synthèse compacte reste lisible sur mobile sans permettre de mutation', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button', {name:'Nouveau dossier'}).click();
  await page.getByRole('button', {name:/M002-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('1000');
  await page.getByLabel('Date envisagée').fill('2026-12-05');
  await page.getByRole('button', {name:/Voir le récapitulatif/}).click();
  await expect(page.getByRole('region',{name:'Synthèse financière indicative'})).toBeVisible();
  await expect(page.getByRole('button',{name:/Enregistrer un prêt réel/})).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});


test('changer de bénéficiaire efface les preuves déclaratives et montants précédents', async ({page}) => {
  await page.getByRole('button', {name:'Nouveau dossier'}).click();
  await page.getByRole('button', {name:/M001-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();
  await page.getByRole('textbox', {name:'Capital envisagé (€)'}).fill('1000');
  await page.getByRole('combobox', {name:'Tontine déjà perçue'}).selectOption('yes');
  await page.getByRole('button', {name:'Précédent', exact:true}).click();
  await page.getByRole('button', {name:/M002-26/}).click();
  await page.getByRole('button', {name:'Suivant', exact:true}).click();

  await expect(page.getByRole('textbox', {name:'Capital envisagé (€)'})).toHaveValue('');
  await expect(page.getByRole('combobox', {name:'Tontine déjà perçue'})).toHaveValue('unknown');
  await expect(page.getByText(/0 \/ 5 point/)).toBeVisible();
  await expect(page.getByRole('button', {name:/Voir le récapitulatif/})).toBeDisabled();
});


test('P1.1 - fiche dédiée avec cartes source, dates et échéancier non disponible', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans');
  await page.getByRole('button', {name:'Détail'}).first().click();
  const detail = page.getByRole('region', {name:'Détail du prêt'});
  await expect(detail.getByRole('heading', {name:'Détail du prêt TEST-LOAN-001'})).toBeVisible();
  await expect(detail.getByText('M001-26')).toBeVisible();
  await expect(detail.getByText('1 000,00 €')).toBeVisible();
  await expect(detail.getByRole('region', {name:'Échéancier contractuel'})).toBeVisible();
  await expect(detail.getByRole('region', {name:'Traçabilité des données'})).toBeVisible();
  await expect(detail.getByText(/aucun échéancier ni graphique réel n'est déduit/i)).toBeVisible();
  await expect(detail.getByText(/Aucun calcul de capital restant dû/)).toBeVisible();
  await expect(detail.getByText('5 %', {exact:true})).toHaveCount(0);
});

test('P1.1 - seul le taux fourni par Supabase est affiché et non certifié', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans-rate');
  await page.getByRole('button', {name:'Détail'}).first().click();
  const detail = page.getByRole('region', {name:'Détail du prêt'});
  await expect(detail.getByText('5 %', {exact:true})).toBeVisible();
  await expect(detail.getByText('SOURCE NON CERTIFIÉE').first()).toBeVisible();
  await expect(detail.getByRole('region', {name:'Échéancier contractuel'})).toBeVisible();
  await expect(detail.getByRole('heading', {name:'Cumul des intérêts hypothétiques'})).toHaveCount(0);
});

test('P1.1 - statut soldé ne produit pas de solde et nom absent non substitué', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans-settled');
  await page.getByRole('button', {name:'Détail'}).first().click();
  const detail = page.getByRole('region', {name:'Détail du prêt'});
  await expect(detail.getByText('settled', {exact:true})).toBeVisible();
  await expect(detail.getByText(/Non disponible - données ou règles non certifiées/).first()).toBeVisible();
  await detail.getByRole('button', {name:'Retour à la liste'}).click();
  await page.goto('/e2e/loans-harness.html?fixture=loans-orphan');
  await page.getByRole('button', {name:'Détail'}).first().click();
  const unknown = page.getByRole('region', {name:'Détail du prêt'});
  await expect(unknown.getByText('UNLISTED-26')).toBeVisible();
  await expect(unknown.getByText('À confirmer').first()).toBeVisible();
});

test('P1.1 - date technique et dates métier restent séparées', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans-dates');
  await page.getByRole('button', {name:'Détail'}).first().click();
  const detail = page.getByRole('region', {name:'Détail du prêt'});
  await expect(detail.getByText('2026-12-01')).toBeVisible();
  await expect(detail.getByText('2026-12-03')).toBeVisible();
  await expect(detail.getByText('2027-01-03')).toBeVisible();
  await expect(detail.getByText('2026-11-30T09:00:00Z')).toBeVisible();
});

test('P1.1 - un capital source invalide n est pas converti en montant inventé', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans-invalid');
  await page.getByRole('button', {name:'Détail'}).first().click();
  const detail = page.getByRole('region', {name:'Détail du prêt'});
  await expect(detail.getByText('À confirmer').first()).toBeVisible();
  await expect(detail.getByText('1 000,00 €')).toHaveCount(0);
  await expect(detail.getByText('Non disponible', {exact:true})).toBeVisible();
});

test('P1.1 - retour liste et simulation indépendante sans bénéficiaire présélectionné', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans');
  await page.getByRole('button', {name:'Détail'}).first().click();
  await page.getByRole('button', {name:'Retour à la liste'}).click();
  await expect(page.getByRole('heading', {name:'Liste des prêts'})).toBeVisible();
  await page.getByRole('button', {name:'Détail'}).first().click();
  await page.getByRole('button', {name:'Préparer une simulation indépendante'}).click();
  await expect(page.getByRole('heading', {name:'Étape 1 - Sélection du membre'})).toBeVisible();
  await expect(page.getByRole('group', {name:'Sélectionner un membre'})
    .locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByRole('button', {name:'Enregistrer un prêt réel - indisponible'})).toHaveCount(0);
});

test('P1.1 - détail consultable sans débordement à 390 pixels', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/e2e/loans-harness.html?fixture=loans');
  await page.getByRole('button', {name:'Détail'}).first().click();
  await expect(page.getByRole('region', {name:'Détail du prêt'})).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
});


test('P2 - la recette hébergée indique explicitement les prêts fictifs et conserve la lecture seule', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans-hosted');
  await expect(page.getByText('RECETTE HÉBERGÉE - DONNÉES FICTIVES')).toBeVisible();
  await expect(page.getByText(/Les prêts TEST-LOAN sont synthétiques/)).toBeVisible();
  await expect(page.getByRole('button', {name:'Détail'})).toHaveCount(2);
  await expect(page.getByText('Test Alpha').first()).toBeVisible();
  await expect(page.getByText('Test Beta').first()).toBeVisible();
  await page.getByRole('button', {name:'Détail'}).first().click();
  await expect(page.getByRole('region', {name:'Détail du prêt'})).toBeVisible();
  await expect(page.getByText(/Aucun calcul de capital restant dû/)).toBeVisible();
  await expect(page.getByRole('button', {name:'Enregistrer un prêt réel - indisponible'})).toHaveCount(0);
});

test('P2 - une fixture sans marqueur vérifié ne peut pas usurper la recette hébergée', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans');
  await expect(page.getByText('RECETTE HÉBERGÉE - DONNÉES FICTIVES')).toHaveCount(0);
  await expect(page.getByText('Données Supabase - lecture seule')).toBeVisible();
});


// All source values in this test are local, fabricated facsimiles.
test('Excel 2026 - détail P002-26: remboursement 52,63 et exception HIST-001', async ({page}) => {
  await page.goto('/e2e/loans-harness.html?fixture=loans-history');
  await expect(page.getByText('HISTORIQUE SOURCE - NON CERTIFIÉ')).toBeVisible();
  await expect(page.getByText('P002-26').first()).toBeVisible();
  await page.getByRole('button',{name:'Détail'}).first().click();
  const detail=page.getByRole('region',{name:'Détail du prêt'});
  await expect(detail.getByText(/HIST-001/)).toBeVisible();
  await expect(detail.getByRole('heading',{name:'Remboursements saisis dans Excel'})).toBeVisible();
  await expect(detail.getByText('R001-26')).toBeVisible();
  await expect(detail.getByText(/52,63/).first()).toBeVisible();
  await expect(detail.getByText(/Aucun calcul de capital restant dû/)).toBeVisible();
});
