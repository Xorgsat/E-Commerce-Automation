import { Locator, Page } from '@playwright/test';

export class SearchFilterComponent {
  readonly searchInput: Locator;
  readonly searchSubmitButton: Locator;
  readonly searchResetButton: Locator;
  readonly sortDropdown: Locator;
  readonly noResultsMessage: Locator;

  constructor(protected readonly page: Page) {
    this.searchInput = page.locator('[data-test="search-query"]');
    this.searchSubmitButton = page.locator('[data-test="search-submit"]');
    this.searchResetButton = page.locator('[data-test="search-reset"]');
    this.sortDropdown = page.locator('[data-test="sort"]');
    this.noResultsMessage = page.locator('[data-test="no-results"]');
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.searchSubmitButton.click();
  }

  async clearSearch(): Promise<void> {
    await this.searchResetButton.click();
  }

  async sortBy(sortOption: 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc'): Promise<void> {
    await this.sortDropdown.selectOption(sortOption);
  }

  async toggleCategoryCheckbox(categoryName: string): Promise<void> {
    const checkbox = this.page.locator('label', { hasText: categoryName }).locator('input[type="checkbox"]').first();
    await checkbox.check();
  }

  async toggleBrandCheckbox(brandName: string): Promise<void> {
    const checkbox = this.page.locator('label', { hasText: brandName }).locator('input[type="checkbox"]').first();
    await checkbox.check();
  }
}
