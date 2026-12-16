import { test, expect } from '@fixtures/test.fixture';

test.describe('Catalog Discovery and Navigation Suite @discovery', () => {

  test('PRD-001: Filter catalog by category updates product grid', async ({ homePage, page }) => {
    await homePage.open();

    const initialCards = homePage.getProductCards();
    await expect(initialCards.first()).toBeVisible();

    // 1. Select 'Hand Tools' category filter with HTTP QUERY synchronization
    const [queryResponse] = await Promise.all([
      page.waitForResponse(
        (resp) =>
          resp.url().includes('/products') &&
          resp.request().method() === 'QUERY' &&
          resp.status() === 200
      ),
      homePage.filters.toggleCategoryCheckbox('Hand Tools')
    ]);

    expect(queryResponse.ok()).toBe(true);

    // 2. Verify filtered product cards in DOM
    const productNames = await homePage.getProductNames();
    expect(productNames.length).toBeGreaterThan(0);

    // Spot check relevant hand tools in results
    const hasHandTool = productNames.some((name) =>
      /pliers|hammer|saw|wrench|cutter/i.test(name)
    );
    expect(hasHandTool).toBe(true);
  });

  test('PRD-002: Filter catalog by brand narrows results', async ({ homePage, page }) => {
    await homePage.open();

    // 1. Select brand filter with HTTP QUERY synchronization
    const [queryResponse] = await Promise.all([
      page.waitForResponse(
        (resp) =>
          resp.url().includes('/products') &&
          resp.request().method() === 'QUERY' &&
          resp.status() === 200
      ),
      homePage.filters.toggleBrandCheckbox('ForgeFlex Tools')
    ]);

    expect(queryResponse.ok()).toBe(true);

    const productNames = await homePage.getProductNames();
    expect(productNames.length).toBeGreaterThan(0);
  });

  test('PRD-003: Keyword search filters products and clear restores catalog', async ({ homePage, page }) => {
    await homePage.open();

    // 1. Search for keyword "Pliers"
    const searchResponse = page.waitForResponse(
      (resp) => resp.url().includes('/products/search') && resp.status() === 200
    );
    await homePage.filters.search('Pliers');
    await searchResponse;

    const filteredNames = await homePage.getProductNames();
    expect(filteredNames.length).toBeGreaterThan(0);
    for (const name of filteredNames) {
      expect(name.toLowerCase()).toContain('pliers');
    }

    // 2. Clear search
    const resetResponse = page.waitForResponse(
      (resp) => resp.url().includes('/products') && resp.status() === 200
    );
    await homePage.filters.clearSearch();
    await resetResponse;

    // Catalog should have more products restored
    const restoredNames = await homePage.getProductNames();
    expect(restoredNames.length).toBeGreaterThanOrEqual(filteredNames.length);
  });

  test('PRD-004: Sort products by price orders results deterministically', async ({ homePage, page }) => {
    await homePage.open();

    // 1. Sort by Price High to Low
    await Promise.all([
      page.waitForResponse(
        (resp) =>
          resp.url().includes('/products') &&
          resp.request().method() === 'QUERY' &&
          resp.status() === 200
      ),
      homePage.filters.sortBy('price,desc')
    ]);

    // Retry reading rendered card prices until Angular finishes DOM re-order
    await expect(async () => {
      const cardsHighLow = homePage.getProductCards();
      const countHL = await cardsHighLow.count();
      expect(countHL).toBeGreaterThan(1);

      const pricesDesc: number[] = [];
      for (let i = 0; i < Math.min(countHL, 6); i++) {
        pricesDesc.push(await homePage.getProductCard(i).getPrice());
      }

      for (let i = 0; i < pricesDesc.length - 1; i++) {
        expect(pricesDesc[i]!).toBeGreaterThanOrEqual(pricesDesc[i + 1]!);
      }
    }).toPass({ timeout: 5000 });

    // 2. Sort by Price Low to High
    await Promise.all([
      page.waitForResponse(
        (resp) =>
          resp.url().includes('/products') &&
          resp.request().method() === 'QUERY' &&
          resp.status() === 200
      ),
      homePage.filters.sortBy('price,asc')
    ]);

    await expect(async () => {
      const cardsLowHigh = homePage.getProductCards();
      const countLH = await cardsLowHigh.count();
      expect(countLH).toBeGreaterThan(1);

      const pricesAsc: number[] = [];
      for (let i = 0; i < Math.min(countLH, 6); i++) {
        pricesAsc.push(await homePage.getProductCard(i).getPrice());
      }

      for (let i = 0; i < pricesAsc.length - 1; i++) {
        expect(pricesAsc[i]!).toBeLessThanOrEqual(pricesAsc[i + 1]!);
      }
    }).toPass({ timeout: 5000 });
  });

  test('PRD-005: Product Detail Page renders comprehensive product attributes', async ({
    productDetailPage,
    productApiService
  }) => {
    // Dynamically retrieve an in-stock product from the API
    const targetProduct = await productApiService.getFirstInStockProduct();
    expect(targetProduct.id).toBeTruthy();

    await productDetailPage.open(targetProduct.id);

    // Verify key attributes
    await expect(productDetailPage.productName).toHaveText(targetProduct.name);
    const unitPrice = await productDetailPage.getUnitPrice();
    expect(unitPrice).toBe(targetProduct.price);

    await expect(productDetailPage.description).toBeVisible();
    await expect(productDetailPage.addToCartBtn).toBeVisible();
    await expect(productDetailPage.addToCartBtn).toBeEnabled();
  });
});
