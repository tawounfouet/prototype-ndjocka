import {test,expect} from '@playwright/test';
const base='/e2e/dashboard-harness.html';

test('UX-01 - le tableau Excel conserve les huit KPI et cinq panneaux historiques',async({page})=>{
  await page.goto(base+'?source=hosted');
  const layout=page.locator('[data-dashboard-design="ndjocka-legacy"]');
  await expect(layout).toBeVisible();
  await expect(layout).toHaveAttribute('data-dashboard-source','excel_2026');
  await expect(page.getByText('Source Excel 2026 - non certifiée')).toBeVisible();
  await expect(page.getByRole('region',{name:'Huit indicateurs'})).toBeVisible();
  await expect(page.locator('[aria-label="Huit indicateurs"] article')).toHaveCount(8);
  await expect(page.getByText('Répartition des prêts')).toBeVisible();
  await expect(page.getByText('Bénéficiaires de la tontine')).toBeVisible();
  await expect(page.getByText('Hôtes des réunions')).toBeVisible();
  await expect(page.getByText('Dernières opérations')).toBeVisible();
  await expect(page.getByText('Actions rapides')).toBeVisible();
  await expect(page.getByText('HIST-001 - P002-26')).toBeVisible();
  await expect(page.getByText(/0,13/).first()).toBeVisible();
  await expect(page.getByText('R002-26 · Prêt P002-26')).toBeVisible();
  await expect(page.getByText('À renseigner').first()).toBeVisible();
  await expect(page.getByText('Cotisations cumulées à date')).toHaveCount(0);
  await page.getByRole('button',{name:'Consulter les membres'}).click();
  await expect(page.getByRole('status',{name:''}).filter({hasText:'Navigation vers membres'})).toBeVisible();
});

test('UX-02 - la même structure responsive sert la maquette locale et Excel',async({page})=>{
  await page.goto(base+'?source=local');
  const local=page.locator('[data-dashboard-design="ndjocka-legacy"]');
  await expect(local).toHaveAttribute('data-dashboard-source','local');
  const legacyGrid=await page.locator('[aria-label="Huit indicateurs"]').getAttribute('class');
  const panelGrid=await page.locator('[aria-label="Huit indicateurs"] + section').count();
  await page.goto(base+'?source=hosted');
  await expect(page.locator('[aria-label="Huit indicateurs"]')).toHaveAttribute('class',legacyGrid!);
  await expect(page.getByText('Données de démonstration')).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('[aria-label="Huit indicateurs"] article')).toHaveCount(8);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('DAT-07 - filtre mois ne fabrique pas un solde historique',async({page})=>{
  await page.goto(base+'?source=hosted');
  await expect(page.getByText('Prêts inscrits (Excel)')).toBeVisible();
  await page.getByRole('combobox',{name:'Vue'}).selectOption('month');
  await page.getByRole('combobox',{name:'Période'}).selectOption('3');
  const cards=page.locator('[aria-label="Huit indicateurs"] article');
  await expect(cards.nth(1)).toContainText('1');
  await expect(cards.nth(2)).toContainText('52,50');
  await expect(cards.nth(4)).toContainText('52,63');
  await expect(cards.nth(5)).toContainText('Non calculable');
  await expect(cards.nth(7)).toContainText('Non calculable');
  await expect(page.getByText('Répartition des prêts')).toBeVisible();
  await expect(page.getByText('Non calculable sur cette période avec les dates disponibles.')).toBeVisible();
  await expect(page.getByText('R002-26 · Prêt P002-26')).toBeVisible();
  await expect(page.getByText('R001-26 · Prêt P001-26')).toHaveCount(0);
  await page.getByRole('combobox',{name:'Vue'}).selectOption('all');
  await expect(cards.nth(5)).toContainText('1');
});

test('SEC-03 - un compte sans droit ne voit aucune donnée fictive en remplacement',async({page})=>{
  await page.goto(base+'?source=denied');
  await expect(page.getByRole('alert')).toContainText('Données Excel indisponibles');
  await expect(page.locator('[data-dashboard-source="excel_2026"]')).toBeVisible();
  await expect(page.getByText('Cotisations cumulées à date')).toHaveCount(0);
  await expect(page.getByText('1 000 €')).toHaveCount(0);
});

test('DEP-UI - seuls les paramètres de présentation varient, pas le design source',async({page})=>{
  await page.goto(base+'?source=hosted');
  const layout=page.locator('[data-dashboard-design="ndjocka-legacy"]');
  await expect(layout.getByRole('combobox',{name:'Année'})).toHaveValue('2026');
  await expect(layout.getByRole('combobox',{name:'Vue'})).toHaveValue('all');
  await expect(layout.getByRole('combobox',{name:'Période'})).toHaveValue('0');
  await layout.getByRole('button',{name:'Actualiser'}).click();
  await expect(layout.getByText('Source Excel 2026 - non certifiée')).toBeVisible();
});
