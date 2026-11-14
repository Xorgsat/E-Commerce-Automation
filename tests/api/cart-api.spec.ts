import { test, expect } from '@fixtures/auth.fixture';

test.describe('Cart API Lifecycle Suite @api', () => {

  test('API-005: POST /carts initializes fresh cart and GET verifies empty state', async ({
    cartApiService,
    lifecycle
  }) => {
    const createResp = await cartApiService.createCart();
    expect(createResp.status()).toBe(201);

    const { id: cartId } = (await createResp.json()) as { id: string };
    expect(cartId).toBeTruthy();
    lifecycle.registerCart(cartId);

    const getResp = await cartApiService.getCart(cartId);
    expect(getResp.status()).toBe(200);

    const cart = await getResp.json();
    expect(cart.id).toBe(cartId);
    expect(Array.isArray(cart.cart_items)).toBe(true);
    expect(cart.cart_items.length).toBe(0);
  });

  test('API-006: POST /carts/{id} adds item and PUT updates line quantity', async ({
    cartApiService,
    productApiService,
    lifecycle
  }) => {
    const product = await productApiService.getFirstInStockProduct();

    // 1. Create cart
    const createResp = await cartApiService.createCart();
    const { id: cartId } = await createResp.json();
    lifecycle.registerCart(cartId);

    // 2. Add product with quantity 2
    const addResp = await cartApiService.addItem(cartId, { product_id: product.id, quantity: 2 });
    expect(addResp.ok()).toBe(true);

    // 3. Update quantity to 4
    const updateResp = await cartApiService.updateQuantity(cartId, product.id, 4);
    expect(updateResp.ok()).toBe(true);

    // 4. Inspect cart state
    const getResp = await cartApiService.getCart(cartId);
    const cart = await getResp.json();
    expect(cart.cart_items.length).toBe(1);
    expect(cart.cart_items[0].product.id).toBe(product.id);
    expect(cart.cart_items[0].quantity).toBe(4);
  });

  test('API-007: DELETE /carts/{id}/product/{productId} removes item and DELETE /carts/{id} returns 204', async ({
    cartApiService,
    productApiService
  }) => {
    const product = await productApiService.getFirstInStockProduct();

    // 1. Create cart with item
    const { cartId } = await cartApiService.createCartWithItem(product.id, 1);

    // 2. Remove line item
    const removeItemResp = await cartApiService.removeItem(cartId, product.id);
    expect(removeItemResp.ok()).toBe(true);

    const cartAfterRemoval = await (await cartApiService.getCart(cartId)).json();
    expect(cartAfterRemoval.cart_items.length).toBe(0);

    // 3. Delete entire cart resource
    const deleteResp = await cartApiService.deleteCart(cartId);
    expect(deleteResp.status()).toBe(204);

    // 4. Verify cart no longer exists
    const subsequentGet = await cartApiService.getCart(cartId);
    expect(subsequentGet.status()).toBe(404);
  });
});
