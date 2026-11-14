import { test, expect } from '@fixtures/auth.fixture';

test.describe('Cross-Layer Cart Synchronization Integration @integration', () => {

  test('INT-002: Fast API-seeded cart renders immediately in UI and mutations sync to backend', async ({
    cartApiService,
    productApiService,
    cartPage,
    lifecycle,
    page
  }) => {
    // 1. Arrange: Dynamically discover in-stock product
    const product = await productApiService.getFirstInStockProduct();

    // 2. Act (API): Pre-seed cart with 3 items via API
    const { cartId } = await cartApiService.createCartWithItem(product.id, 3);
    lifecycle.registerCart(cartId);

    // 3. Inject cart_id into browser sessionStorage so Angular CartService hooks into it
    await page.addInitScript((id: string) => {
      window.sessionStorage.setItem('cart_id', id);
    }, cartId);

    // 4. Assert (UI): Direct navigation to checkout renders seeded item and computed total
    await cartPage.open();
    await expect(cartPage.cartRows).toHaveCount(1);

    const initialTotal = await cartPage.getTotal();
    const expectedInitialTotal = parseFloat((product.price * 3).toFixed(2));
    expect(initialTotal).toBe(expectedInitialTotal);

    // 5. Act (UI Mutation): Update quantity to 1 via UI form
    const updateResponse = page.waitForResponse(
      (resp) => resp.url().includes('/carts/') && resp.status() === 200
    );
    await cartPage.updateItemQuantity(0, 1);
    await updateResponse;

    // 6. Assert (API): Backend cart entity immediately reflects mutated quantity
    const getCartResp = await cartApiService.getCart(cartId);
    expect(getCartResp.status()).toBe(200);
    const backendCart = await getCartResp.json();
    expect(backendCart.cart_items[0].quantity).toBe(1);

    // 7. Act (UI Mutation): Delete item via UI
    const deletePromise = page.waitForResponse(
      (resp) => resp.url().includes('/carts/') && (resp.status() === 200 || resp.status() === 204)
    );
    await cartPage.deleteItem(0);
    await deletePromise;

    // 8. Assert (Cross-layer): Both UI table and backend cart are empty
    await expect(cartPage.cartRows).toHaveCount(0);
    const emptyBackendCart = await (await cartApiService.getCart(cartId)).json();
    expect(emptyBackendCart.cart_items.length).toBe(0);
  });
});
