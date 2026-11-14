import { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

export class CartPage {
  readonly header: HeaderComponent;
  readonly cartRows: Locator;
  readonly subtotalText: Locator;
  readonly discountText: Locator;
  readonly ecoDiscountText: Locator;
  readonly totalText: Locator;
  readonly proceedButton: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.cartRows = page.locator('table tbody tr');
    this.subtotalText = page.locator('[data-test="cart-subtotal"]');
    this.discountText = page.locator('[data-test="cart-discount"]');
    this.ecoDiscountText = page.locator('[data-test="cart-eco-discount"]');
    this.totalText = page.locator('[data-test="cart-total"]');
    this.proceedButton = page.locator('[data-test="proceed-1"]');
  }

  async open(): Promise<void> {
    await this.page.goto('/checkout');
  }

  async getSubtotal(): Promise<number> {
    const text = (await this.subtotalText.textContent())?.trim() || '$0';
    return parseFloat(text.replace('$', ''));
  }

  async getTotal(): Promise<number> {
    const text = (await this.totalText.textContent())?.trim() || '$0';
    return parseFloat(text.replace('$', ''));
  }

  async updateItemQuantity(rowIndex: number, qty: number): Promise<void> {
    const qtyInput = this.cartRows.nth(rowIndex).locator('[data-test="product-quantity"]');
    await qtyInput.fill(qty.toString());
    await qtyInput.press('Enter');
  }

  async deleteItem(rowIndex: number): Promise<void> {
    const deleteBtn = this.cartRows.nth(rowIndex).locator('.btn-danger, .fa-remove, [data-test="remove-item"]');
    await deleteBtn.click();
  }

  async proceedToCheckout(): Promise<void> {
    await this.proceedButton.click();
  }
}
