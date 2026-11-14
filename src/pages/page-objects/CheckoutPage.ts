import { Locator, Page, expect } from '@playwright/test';
import { AddressFormComponent } from '../components/AddressFormComponent';
import { UserAddress } from '@models/auth.types';
import { PaymentMethod } from '@models/invoice.types';

export class CheckoutPage {
  readonly addressForm: AddressFormComponent;

  // Step 1: Cart Review
  readonly proceed1Button: Locator;

  // Step 2: Sign-in or Guest
  readonly signInTab: Locator;
  readonly guestTab: Locator;
  readonly guestFirstNameInput: Locator;
  readonly guestLastNameInput: Locator;
  readonly guestEmailInput: Locator;
  readonly guestSubmitButton: Locator;
  readonly loginEmailInput: Locator;
  readonly loginPasswordInput: Locator;
  readonly loginSubmitButton: Locator;
  readonly proceed2Button: Locator;
  readonly proceed2GuestButton: Locator;

  // Step 3: Address
  readonly proceed3Button: Locator;

  // Step 4: Payment & Completion
  readonly paymentMethodDropdown: Locator;
  readonly bankNameInput: Locator;
  readonly accountNameInput: Locator;
  readonly accountNumberInput: Locator;
  readonly finishButton: Locator;
  readonly orderConfirmationBox: Locator;

  constructor(readonly page: Page) {
    this.addressForm = new AddressFormComponent(page);

    this.proceed1Button = page.locator('[data-test="proceed-1"]');

    this.signInTab = page.locator('a[href="#signin-tab"], button:has-text("Sign in")');
    this.guestTab = page.locator('a[href="#guest-tab"]');
    this.guestFirstNameInput = page.locator('[data-test="guest-first-name"]');
    this.guestLastNameInput = page.locator('[data-test="guest-last-name"]');
    this.guestEmailInput = page.locator('[data-test="guest-email"]');
    this.guestSubmitButton = page.locator('[data-test="guest-submit"]');
    this.loginEmailInput = page.locator('[data-test="email"]');
    this.loginPasswordInput = page.locator('[data-test="password"]');
    this.loginSubmitButton = page.locator('[data-test="login-submit"]');
    this.proceed2Button = page.locator('[data-test="proceed-2"]');
    this.proceed2GuestButton = page.locator('[data-test="proceed-2-guest"]');

    this.proceed3Button = page.locator('[data-test="proceed-3"]');

    this.paymentMethodDropdown = page.locator('[data-test="payment-method"]');
    this.bankNameInput = page.locator('[data-test="bank_name"], #bank_name');
    this.accountNameInput = page.locator('[data-test="account_name"], #account_name');
    this.accountNumberInput = page.locator('[data-test="account_number"], #account_number');
    this.finishButton = page.locator('[data-test="finish"]');
    this.orderConfirmationBox = page.locator('#order-confirmation, .help-block, .alert-success, [data-test="order-confirmation"]');
  }

  async open(): Promise<void> {
    await this.page.goto('/checkout');
  }

  async proceedFromCart(): Promise<void> {
    await this.proceed1Button.click();
  }

  async loginInStep2(email: string, pass: string): Promise<void> {
    await this.loginEmailInput.fill(email);
    await this.loginPasswordInput.fill(pass);
    await this.loginSubmitButton.click();
    await this.proceed2Button.waitFor({ state: 'visible' });
    await this.proceed2Button.click();
  }

  async selectGuestCheckout(guest: { firstName: string; lastName: string; email: string }): Promise<void> {
    await this.guestTab.waitFor({ state: 'visible' });
    await this.guestTab.click();
    await this.guestFirstNameInput.fill(guest.firstName);
    await this.guestLastNameInput.fill(guest.lastName);
    await this.guestEmailInput.fill(guest.email);
    await this.guestSubmitButton.click();
    await this.proceed2GuestButton.waitFor({ state: 'visible' });
    await this.proceed2GuestButton.click();
  }

  async completeAddressStep(address: UserAddress, houseNumber: string = '123'): Promise<void> {
    await this.addressForm.fillAddress(address, houseNumber);
    await this.proceed3Button.waitFor({ state: 'visible' });
    await expect(this.proceed3Button).toBeEnabled();
    await this.proceed3Button.click();
  }

  async selectPaymentMethod(method: PaymentMethod, details?: Record<string, string>): Promise<void> {
    await this.paymentMethodDropdown.waitFor({ state: 'visible' });
    await this.paymentMethodDropdown.selectOption(method);

    if (method === 'bank-transfer' && details) {
      await this.bankNameInput.waitFor({ state: 'visible' });
      if (details['bankName']) {
        await this.bankNameInput.fill(details['bankName']);
      }
      if (details['accountName']) {
        await this.accountNameInput.fill(details['accountName']);
      }
      if (details['accountNumber']) {
        await this.accountNumberInput.fill(details['accountNumber']);
      }
    }
  }

  async finishOrder(): Promise<void> {
    await this.finishButton.waitFor({ state: 'visible' });
    await this.finishButton.click();
  }

  async getConfirmedInvoiceNumber(): Promise<string> {
    await this.orderConfirmationBox.waitFor({ state: 'visible' });
    const text = (await this.orderConfirmationBox.textContent()) || '';
    const match = text.match(/INV-\d+/i);
    return match ? match[0] : '';
  }
}
