import { test, expect } from '@playwright/test';
import { config } from '../../../config/environments';

test.describe('Framework Foundation Smoke Suite', () => {
  test('Application health and catalog availability @smoke', async ({ page }) => {
    // 1. Validate environment configuration
    expect(config.baseUrl).toBeTruthy();
    expect(config.apiBaseUrl).toBeTruthy();

    // 2. Navigate to Toolshop home
    await page.goto('/');

    // 3. Verify page title and header elements (responsive for mobile viewports)
    await expect(page).toHaveTitle(/Practice Software Testing - Toolshop/i);
    await expect(page.locator('.navbar-brand')).toBeVisible();

    const toggler = page.locator('.navbar-toggler');
    if (await toggler.isVisible()) {
      await toggler.click();
      await page.locator('.navbar-collapse.show').waitFor({ state: 'visible' });
    }
    await expect(page.locator('[data-test="nav-home"]')).toBeVisible();

    // 4. Verify catalog grid displays products
    const productCards = page.locator('.card');
    await expect(productCards.first()).toBeVisible();
    const count = await productCards.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('Backend API status endpoint contract @smoke', async ({ request }) => {
    const response = await request.get(`${config.apiBaseUrl}/status`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('version');
    expect(body).toHaveProperty('app_name', 'Toolshop');
  });
});
