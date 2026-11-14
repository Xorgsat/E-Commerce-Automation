import { test, expect } from '@fixtures/test.fixture';

test.describe('Phase 4 Core Framework Components Verification', () => {
  test('HomePage and ProductCardComponent integration @smoke', async ({ homePage }) => {
    await homePage.open();
    await expect(homePage.header.navHome).toBeVisible();

    const productCards = homePage.getProductCards();
    const count = await productCards.count();
    expect(count).toBeGreaterThanOrEqual(1);

    // Validate first product card component encapsulation
    const firstCard = homePage.getProductCard(0);
    const productName = await firstCard.getName();
    const productPrice = await firstCard.getPrice();

    expect(productName.length).toBeGreaterThan(0);
    expect(productPrice).toBeGreaterThan(0);
  });

  test('ProductDetailPage component encapsulation @smoke', async ({ productDetailPage, productApiService }) => {
    // 1. Dynamically retrieve an in-stock product from the API
    const targetProduct = await productApiService.getFirstInStockProduct();
    expect(targetProduct.id).toBeTruthy();

    // 2. Open product detail page via POM
    await productDetailPage.open(targetProduct.id);
    await expect(productDetailPage.productName).toHaveText(targetProduct.name);

    const price = await productDetailPage.getUnitPrice();
    expect(price).toBe(targetProduct.price);

    // 3. Test quantity stepper interactions
    await productDetailPage.setQuantity(2);
    await expect(productDetailPage.quantityInput).toHaveValue('2');
  });

  test('CartApiService and Public Cart Teardown @smoke', async ({ cartApiService, productApiService }) => {
    const product = await productApiService.getFirstInStockProduct();

    // 1. Create cart and seed item via typed API service
    const { cartId, cart } = await cartApiService.createCartWithItem(product.id, 2);
    expect(cartId).toBeTruthy();
    expect(cart.cart_items.length).toBe(1);
    expect(cart.cart_items[0]?.quantity).toBe(2);

    // 2. Perform public cart teardown (clean lifecycle)
    const deleteResp = await cartApiService.deleteCart(cartId);
    expect(deleteResp.status()).toBe(204);

    // 3. Verify cart is purged
    const getResp = await cartApiService.getCart(cartId);
    expect(getResp.status()).toBe(404);
  });

  test('AuthApiService token acquisition @smoke', async ({ authApiService }) => {
    const token = await authApiService.getAccessToken();
    expect(token).toBeTruthy();
    expect(token.split('.').length).toBe(3); // Valid JWT structure

    const meResp = await authApiService.getMe(token);
    expect(meResp.status()).toBe(200);

    const me = await meResp.json();
    expect(me).toHaveProperty('email', 'customer@practicesoftwaretesting.com');
  });
});
