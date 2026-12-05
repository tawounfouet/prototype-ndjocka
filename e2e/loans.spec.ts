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
  page.on('pageerror', (error) => console.error('Synthetic loan detail pageerror:', error.stack || error.message));
  await detailButton.click();
  console.log('Detail expanded state:', await detailButton.getAttribute('aria-expanded'));
  console.log('Detail region count:', await page.getByRole('region', {name:'Détail du prêt'}).count());
  await expect(detailButton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', {name:'Détail du prêt'})).toBeVisible();
  await expect(page.getByText(/Aucun calcul de capital restant dû/)).toBeVisible();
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
