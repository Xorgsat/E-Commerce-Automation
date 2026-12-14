import { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

export class ProductDetailPage {
  readonly header: HeaderComponent;
  readonly productName: Locator;
  readonly unitPrice: Locator;
  readonly quantityInput: Locator;
  readonly increaseQuantityBtn: Locator;
  readonly decreaseQuantityBtn: Locator;
  readonly addToCartBtn: Locator;
  readonly addToFavoritesBtn: Locator;
  readonly description: Locator;
  readonly outOfStockBadge: Locator;
  readonly specsTable: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.productName = page.locator('[data-test="product-name"]');
    this.unitPrice = page.locator('[data-test="unit-price"]');
    this.quantityInput = page.locator('[data-test="quantity"]');
    this.increaseQuantityBtn = page.locator('[data-test="increase-quantity"]');
    this.decreaseQuantityBtn = page.locator('[data-test="decrease-quantity"]');
    this.addToCartBtn = page.locator('[data-test="add-to-cart"]');
    this.addToFavoritesBtn = page.locator('[data-test="add-to-favorites"]');
    this.description = page.locator('[data-test="product-description"]');
    this.outOfStockBadge = page.locator('[data-test="out-of-stock"]');
    this.specsTable = page.locator('[data-test="product-specs"]');
  }

  async open(productId: string): Promise<void> {
    await this.page.goto(`/product/${productId}`);
    await this.productName.waitFor({ state: 'visible' });
  }

  async setQuantity(qty: number): Promise<void> {
    await this.quantityInput.fill(qty.toString());
  }

  async increaseQuantity(): Promise<void> {
    await this.increaseQuantityBtn.click();
  }

  async decreaseQuantity(): Promise<void> {
    await this.decreaseQuantityBtn.click();
  }

  async addToCart(): Promise<void> {
    await Promise.all([
      this.page.waitForResponse(
        (resp) => resp.url().includes('/carts/') && resp.request().method() === 'POST' && resp.ok()
      ),
      this.addToCartBtn.click()
    ]);
  }

  async getProductName(): Promise<string> {
    return (await this.productName.textContent())?.trim() || '';
  }

  async getUnitPrice(): Promise<number> {
    const text = (await this.unitPrice.textContent())?.trim() || '$0';
    return parseFloat(text.replace('$', ''));
  }
}
