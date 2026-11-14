import { Locator, Page } from '@playwright/test';
import { UserAddress } from '@models/auth.types';

export class AddressFormComponent {
  readonly streetInput: Locator;
  readonly houseNumberInput: Locator;
  readonly cityInput: Locator;
  readonly stateInput: Locator;
  readonly countrySelect: Locator;
  readonly postalCodeInput: Locator;

  constructor(protected readonly page: Page) {
    this.streetInput = page.locator('[data-test="street"]');
    this.houseNumberInput = page.locator('[data-test="house_number"]');
    this.cityInput = page.locator('[data-test="city"]');
    this.stateInput = page.locator('[data-test="state"]');
    this.countrySelect = page.locator('[data-test="country"]');
    this.postalCodeInput = page.locator('[data-test="postal_code"]');
  }

  async fillAddress(address: UserAddress, houseNumber: string = '123'): Promise<void> {
    if (await this.houseNumberInput.isVisible()) {
      await this.houseNumberInput.fill(houseNumber);
    }
    if (await this.streetInput.isVisible()) {
      await this.streetInput.fill(address.street);
    }
    if (await this.cityInput.isVisible()) {
      await this.cityInput.fill(address.city);
    }
    if (address.state && await this.stateInput.isVisible()) {
      await this.stateInput.fill(address.state);
    }
    if (await this.countrySelect.isVisible()) {
      // Determine whether to match by 2-letter ISO code or full label
      const isIso = address.country.length === 2;
      if (isIso) {
        await this.countrySelect.selectOption({ value: address.country });
      } else {
        await this.countrySelect.selectOption({ label: address.country });
      }
    }
    if (address.postal_code && await this.postalCodeInput.isVisible()) {
      await this.postalCodeInput.fill(address.postal_code);
    }
  }
}
