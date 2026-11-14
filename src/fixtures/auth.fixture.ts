import { test as baseTest, expect } from './test.fixture';
import { LifecycleManager } from '@utilities/lifecycle.manager';
import { config } from '@config/environments';

export interface AuthFixtures {
  /**
   * Pre-authenticated browser page with a valid, fresh JWT token injected into localStorage.
   * Enables testing authenticated customer views in milliseconds without going through UI login forms.
   */
  authenticatedPage: void;

  /**
   * Fresh JWT token for API operations during the test.
   */
  customerToken: string;

  /**
   * Test-scoped lifecycle manager ensuring automatic cleanup of created test resources.
   */
  lifecycle: LifecycleManager;

  /**
   * An isolated, fresh shopping cart ID automatically created via API and injected into sessionStorage.
   * Guarantees zero cross-contamination and is automatically cleaned up in teardown.
   */
  isolatedCartId: string;
}

export const test = baseTest.extend<AuthFixtures>({
  lifecycle: async ({ cartApiService }, use) => {
    const manager = new LifecycleManager(cartApiService);
    await use(manager);
    const { failed } = await manager.cleanup();
    if (failed.length > 0) {
      console.warn(`[Cleanup Notice] Some test resources could not be deleted: ${failed.join(', ')}`);
    }
  },

  customerToken: async ({ authApiService }, use) => {
    const token = await authApiService.getAccessToken(config.testUserEmail, config.testUserPassword);
    await use(token);
  },

  authenticatedPage: async ({ page, customerToken }, use) => {
    // Inject the valid JWT into localStorage before any page navigation occurs
    await page.addInitScript((token: string) => {
      window.localStorage.setItem('auth-token', token);
    }, customerToken);

    await use();
  },

  isolatedCartId: async ({ cartApiService, lifecycle, page }, use) => {
    const resp = await cartApiService.createCart();
    if (!resp.ok()) {
      throw new Error(`Failed to create isolated cart: ${resp.status()}`);
    }
    const { id: cartId } = (await resp.json()) as { id: string };

    // Register with lifecycle manager for guaranteed API teardown
    lifecycle.registerCart(cartId);

    // Inject cart_id into sessionStorage so Angular CartService recognizes it immediately
    await page.addInitScript((id: string) => {
      window.sessionStorage.setItem('cart_id', id);
    }, cartId);

    await use(cartId);
  }
});

export { expect };
