import { test as baseTest, expect } from '@playwright/test';
import { HomePage } from '@pages/page-objects/HomePage';
import { ProductDetailPage } from '@pages/page-objects/ProductDetailPage';
import { CartPage } from '@pages/page-objects/CartPage';
import { CheckoutPage } from '@pages/page-objects/CheckoutPage';
import { LoginPage } from '@pages/page-objects/LoginPage';
import { RegistrationPage } from '@pages/page-objects/RegistrationPage';
import { AccountPage } from '@pages/page-objects/AccountPage';
import { InvoiceDetailPage } from '@pages/page-objects/InvoiceDetailPage';

import { AuthApiService } from '@api/services/AuthApiService';
import { ProductApiService } from '@api/services/ProductApiService';
import { CartApiService } from '@api/services/CartApiService';
import { InvoiceApiService } from '@api/services/InvoiceApiService';

export interface TestFixtures {
  // Page Objects
  homePage: HomePage;
  productDetailPage: ProductDetailPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  loginPage: LoginPage;
  registrationPage: RegistrationPage;
  accountPage: AccountPage;
  invoiceDetailPage: InvoiceDetailPage;

  // Typed API Services
  authApiService: AuthApiService;
  productApiService: ProductApiService;
  cartApiService: CartApiService;
  invoiceApiService: InvoiceApiService;
}

/**
 * Extended Playwright test definition providing dependency-injected
 * Page Objects and typed API service clients.
 */
export const test = baseTest.extend<TestFixtures>({
  // Page Objects
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  productDetailPage: async ({ page }, use) => {
    await use(new ProductDetailPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  registrationPage: async ({ page }, use) => {
    await use(new RegistrationPage(page));
  },
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },
  invoiceDetailPage: async ({ page }, use) => {
    await use(new InvoiceDetailPage(page));
  },

  // API Services
  authApiService: async ({ request }, use) => {
    await use(new AuthApiService(request));
  },
  productApiService: async ({ request }, use) => {
    await use(new ProductApiService(request));
  },
  cartApiService: async ({ request }, use) => {
    await use(new CartApiService(request));
  },
  invoiceApiService: async ({ request }, use) => {
    await use(new InvoiceApiService(request));
  }
});

export { expect };
