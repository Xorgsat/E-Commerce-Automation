import { Locator, Page } from '@playwright/test';

export class HeaderComponent {
  readonly navHome: Locator;
  readonly navCategories: Locator;
  readonly navContact: Locator;
  readonly navSignIn: Locator;
  readonly navUserMenu: Locator;
  readonly navMyAccount: Locator;
  readonly navMyInvoices: Locator;
  readonly navMyProfile: Locator;
  readonly navSignOut: Locator;
  readonly navCart: Locator;
  readonly cartQuantityBadge: Locator;

  constructor(protected readonly page: Page) {
    this.navHome = page.locator('[data-test="nav-home"]');
    this.navCategories = page.locator('[data-test="nav-categories"]');
    this.navContact = page.locator('[data-test="nav-contact"]');
    this.navSignIn = page.locator('[data-test="nav-sign-in"]');
    this.navUserMenu = page.locator('[data-test="nav-menu"]');
    this.navMyAccount = page.locator('[data-test="nav-my-account"]');
    this.navMyInvoices = page.locator('[data-test="nav-my-invoices"]');
    this.navMyProfile = page.locator('[data-test="nav-my-profile"]');
    this.navSignOut = page.locator('[data-test="nav-sign-out"]');
    this.navCart = page.locator('[data-test="nav-cart"]');
    this.cartQuantityBadge = page.locator('[data-test="cart-quantity"]');
  }

  async navigateToHome(): Promise<void> {
    await this.navHome.click();
  }

  async navigateToCart(): Promise<void> {
    await this.navCart.click();
  }

  async navigateToSignIn(): Promise<void> {
    await this.navSignIn.click();
  }

  async openUserMenu(): Promise<void> {
    await this.navUserMenu.click();
  }

  async signOut(): Promise<void> {
    await this.openUserMenu();
    await this.navSignOut.click();
  }

  async navigateToInvoices(): Promise<void> {
    await this.openUserMenu();
    await this.navMyInvoices.click();
  }

  async navigateToProfile(): Promise<void> {
    await this.openUserMenu();
    await this.navMyProfile.click();
  }

  async getCartQuantity(): Promise<number> {
    const text = await this.cartQuantityBadge.textContent();
    return parseInt(text?.trim() || '0', 10);
  }
}
