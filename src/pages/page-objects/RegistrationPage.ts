import { Locator, Page } from '@playwright/test';
import { RegisterPayload } from '@models/auth.types';

export class RegistrationPage {
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly dobInput: Locator;
  readonly streetInput: Locator;
  readonly postalCodeInput: Locator;
  readonly cityInput: Locator;
  readonly stateInput: Locator;
  readonly countryInput: Locator;
  readonly phoneInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly registerErrorAlert: Locator;

  constructor(readonly page: Page) {
    this.firstNameInput = page.locator('[data-test="first-name"]');
    this.lastNameInput = page.locator('[data-test="last-name"]');
    this.dobInput = page.locator('[data-test="dob"]');
    this.streetInput = page.locator('[data-test="street"]');
    this.postalCodeInput = page.locator('[data-test="postal_code"]');
    this.cityInput = page.locator('[data-test="city"]');
    this.stateInput = page.locator('[data-test="state"]');
    this.countryInput = page.locator('[data-test="country"]');
    this.phoneInput = page.locator('[data-test="phone"]');
    this.emailInput = page.locator('[data-test="email"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.submitButton = page.locator('[data-test="register-submit"]');
    this.registerErrorAlert = page.locator('[data-test="register-error"]');
  }

  async open(): Promise<void> {
    await this.page.goto('/auth/register');
  }

  async registerCustomer(data: RegisterPayload): Promise<void> {
    await this.firstNameInput.fill(data.first_name);
    await this.lastNameInput.fill(data.last_name);
    await this.dobInput.fill(data.dob);
    await this.streetInput.fill(data.address.street);
    if (data.address.postal_code) await this.postalCodeInput.fill(data.address.postal_code);
    await this.cityInput.fill(data.address.city);
    if (data.address.state) await this.stateInput.fill(data.address.state);
    await this.countryInput.fill(data.address.country);
    await this.phoneInput.fill(data.phone);
    await this.emailInput.fill(data.email);
    await this.passwordInput.fill(data.password);
    await this.submitButton.click();
  }
}
