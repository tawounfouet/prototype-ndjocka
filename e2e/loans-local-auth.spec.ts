import { test, expect } from '@playwright/test';

/**
 * Optional browser-level verification against the local Auth + RLS stack.
 * Run only with explicit opt-in and a synthetic local password.
 * CI runs the independent synthetic harness in loans.spec.ts.
 */
const enabled = process.env.NDJOCKA_LOCAL_AUTH_E2E === '1' &&
  Boolean(process.env.NDJOCKA_LOCAL_TEST_PASSWORD);

test.describe('NDJOCKA - navigateur + Auth Supabase local', () => {
  test.skip(!enabled, 'Nécessite NDJOCKA_LOCAL_AUTH_E2E=1 et un mot de passe fictif.');

  async function login(page, email) {
    await page.goto('/');
    await page.locator('#nd-auth-email').fill(email);
    await page.locator('#nd-auth-password').fill(process.env.NDJOCKA_LOCAL_TEST_PASSWORD || '');
    await page.getByRole('button', {name:'Se connecter'}).click();
  }

  test('admin voit les deux prêts et les trois membres fictifs', async ({page}) => {
    await login(page, 'admin.active@example.test');
    await expect(page.getByText('Espace Administration')).toBeVisible();
    await page.getByRole('button', {name:'Prêts', exact:true}).click();
    await expect(page.getByRole('heading', {name:'Capitaux initiaux par prêt'})).toBeVisible();
    await expect(page.getByText('TEST-LOAN-001').first()).toBeVisible();
    await expect(page.getByText('TEST-LOAN-002').first()).toBeVisible();
    await expect(page.getByText(/Recette locale - données fictives/i)).toBeVisible();
    await page.getByRole('button', {name:'Membres', exact:true}).click();
    await expect(page.getByText('Test Alpha')).toBeVisible();
    await expect(page.getByText('Test Beta')).toBeVisible();
    await expect(page.getByText('Test Gamma')).toBeVisible();
  });

  test('membre simple ne voit aucune vue financière administrateur', async ({page}) => {
    await login(page, 'member.active@example.test');
    await expect(page.getByRole('heading', {name:/Bienvenue dans votre espace membre/i})).toBeVisible();
    await expect(page.getByRole('button', {name:'Prêts', exact:true})).toHaveCount(0);
    await expect(page.getByText('TEST-LOAN-001')).toHaveCount(0);
  });

  test('administrateur suspendu ne peut pas accéder au portefeuille', async ({page}) => {
    await login(page, 'admin.suspended@example.test');
    await expect(page.getByText('admin.suspended@example.test')).toBeVisible();
    await expect(page.getByRole('button', {name:'Prêts', exact:true})).toHaveCount(0);
    await expect(page.getByText('TEST-LOAN-001')).toHaveCount(0);
  });
});
