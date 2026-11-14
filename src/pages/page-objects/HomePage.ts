import { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { SearchFilterComponent } from '../components/SearchFilterComponent';
import { ProductCardComponent } from '../components/ProductCardComponent';

export class HomePage {
  readonly header: HeaderComponent;
  readonly filters: SearchFilterComponent;
  readonly productGrid: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.filters = new SearchFilterComponent(page);
    this.productGrid = page.locator('.col-md-9');
  }

  async open(): Promise<void> {
    await this.page.goto('/');
    await this.page.locator('.card').first().waitFor({ state: 'visible' });
  }

  getProductCards(): Locator {
    return this.page.locator('.card');
  }

  getProductCard(index: number): ProductCardComponent {
    return new ProductCardComponent(this.getProductCards().nth(index));
  }

  async getProductNames(): Promise<string[]> {
    return this.page.locator('[data-test="product-name"]').allTextContents();
  }

  async selectProductByName(name: string): Promise<void> {
    const productCard = this.page.locator('.card', { hasText: name });
    await productCard.click();
  }
}
