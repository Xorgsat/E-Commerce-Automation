import { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

export class LoginPage {
  readonly header: HeaderComponent;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;
  readonly loginErrorAlert: Locator;
  readonly registerLink: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.emailInput = page.locator('[data-test="email"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.submitButton = page.locator('[data-test="login-submit"]');
    this.emailError = page.locator('[data-test="email-error"]');
    this.passwordError = page.locator('[data-test="password-error"]');
    this.loginErrorAlert = page.locator('[data-test="login-error"]');
    this.registerLink = page.locator('[data-test="register-link"]');
  }

  async open(): Promise<void> {
    await this.page.goto('/auth/login');
  }

  async login(email: string, pass: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(pass);
    await this.submitButton.click();
  }

  async getLoginErrorMessage(): Promise<string> {
    await this.loginErrorAlert.waitFor({ state: 'visible' });
    return (await this.loginErrorAlert.textContent())?.trim() || '';
  }
}
