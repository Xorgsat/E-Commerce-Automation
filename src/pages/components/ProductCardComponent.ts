import { Locator } from '@playwright/test';

export class ProductCardComponent {
  readonly name: Locator;
  readonly price: Locator;
  readonly ecoBadge: Locator;
  readonly outOfStockBadge: Locator;

  constructor(readonly root: Locator) {
    this.name = root.locator('[data-test="product-name"]');
    this.price = root.locator('[data-test="product-price"]');
    this.ecoBadge = root.locator('[data-test="eco-badge"]');
    this.outOfStockBadge = root.locator('[data-test="out-of-stock"]');
  }

  async getName(): Promise<string> {
    return (await this.name.textContent())?.trim() || '';
  }

  async getPrice(): Promise<number> {
    const text = (await this.price.textContent())?.trim() || '$0';
    return parseFloat(text.replace('$', ''));
  }

  async isOutOfStock(): Promise<boolean> {
    return this.outOfStockBadge.isVisible();
  }

  async click(): Promise<void> {
    await this.root.click();
  }
}
