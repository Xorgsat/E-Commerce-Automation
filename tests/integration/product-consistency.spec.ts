import { test, expect } from '@fixtures/test.fixture';

test.describe('Cross-Layer Product Contract Consistency @integration', () => {

  test('INT-001: Backend product model matches UI Product Detail Page attributes', async ({
    productApiService,
    productDetailPage
  }) => {
    // 1. Arrange: Fetch known product directly from backend API
    const backendProduct = await productApiService.getFirstInStockProduct();
    expect(backendProduct.id).toBeTruthy();
    expect(backendProduct.name).toBeTruthy();
    expect(backendProduct.price).toBeGreaterThan(0);

    // 2. Act: Navigate to UI Product Detail Page
    await productDetailPage.open(backendProduct.id);

    // 3. Assert (Consistency): Compare UI presentation against backend contract
    const uiName = await productDetailPage.getProductName();
    expect(uiName).toBe(backendProduct.name);

    const uiPrice = await productDetailPage.getUnitPrice();
    expect(uiPrice).toBe(backendProduct.price);

    const uiDescription = await productDetailPage.description.innerText();
    expect(uiDescription.trim()).toBe(backendProduct.description.trim());

    // Validate in-stock button state matches backend flag
    if (backendProduct.in_stock) {
      await expect(productDetailPage.addToCartBtn).toBeEnabled();
      await expect(productDetailPage.outOfStockBadge).not.toBeVisible();
    } else {
      await expect(productDetailPage.addToCartBtn).toBeDisabled();
      await expect(productDetailPage.outOfStockBadge).toBeVisible();
    }
  });
});
