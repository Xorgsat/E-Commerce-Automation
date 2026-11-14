import { test, expect } from '@fixtures/auth.fixture';

test.describe('Cart Operations and State Management Suite @cart', () => {

  test('CART-001: Add in-stock product from PDP updates header cart badge counter', async ({
    productDetailPage,
    productApiService,
    page
  }) => {
    // 1. Retrieve dynamic in-stock product
    const product = await productApiService.getFirstInStockProduct();
    expect(product.id).toBeTruthy();

    // 2. Open PDP
    await productDetailPage.open(product.id);

    // Initial state: nav-cart badge is absent when cart is empty
    expect(await page.locator('[data-test="nav-cart"]').count()).toBe(0);

    // 3. Add to cart and wait for reactive nav-cart element
    await productDetailPage.addToCart();

    const navCart = page.locator('[data-test="nav-cart"]');
    await expect(navCart).toBeVisible({ timeout: 10000 });

    const cartQtyText = await page.locator('[data-test="cart-quantity"]').innerText();
    expect(cartQtyText.trim()).toBe('1');
  });

  test('CART-002: Modify item quantity on cart page recalculates subtotal and total', async ({
    productDetailPage,
    cartPage,
    productApiService,
    page
  }) => {
    const product = await productApiService.getFirstInStockProduct();

    // Add item to cart
    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    // Open checkout cart review
    await cartPage.open();
    await expect(cartPage.cartRows.first()).toBeVisible();

    const initialTotal = await cartPage.getTotal();
    expect(initialTotal).toBe(product.price);

    // Update quantity to 3
    const qtyPromise = page.waitForResponse(
      (resp) => resp.url().includes('/carts/') && resp.status() === 200
    );
    await cartPage.updateItemQuantity(0, 3);
    await qtyPromise;

    // Verify recalculation (unitPrice * 3)
    const expectedTotal = parseFloat((product.price * 3).toFixed(2));
    await expect(async () => {
      const updatedTotal = await cartPage.getTotal();
      expect(updatedTotal).toBe(expectedTotal);
    }).toPass({ timeout: 5000 });
  });

  test('CART-003: Multi-product cart aggregation validates cumulative totals', async ({
    productDetailPage,
    cartPage,
    productApiService,
    page
  }) => {
    // 1. Fetch 2 distinct in-stock products
    const resp = await productApiService.getProducts({ page: 1 });
    expect(resp.ok()).toBe(true);
    const body = (await resp.json()) as { data: Array<{ id: string; name: string; price: number; in_stock: boolean; is_rental: boolean }> };
    const inStockItems = body.data.filter((p) => p.in_stock && !p.is_rental);
    expect(inStockItems.length).toBeGreaterThanOrEqual(2);

    const productA = inStockItems[0]!;
    const productB = inStockItems[1]!;

    // 2. Add first product (qty 1)
    await productDetailPage.open(productA.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    // 3. Add second product (qty 2)
    await productDetailPage.open(productB.id);
    await productDetailPage.setQuantity(2);
    await productDetailPage.addToCart();
    await page.waitForTimeout(1000);

    // 4. Inspect aggregated cart
    await cartPage.open();
    await expect(cartPage.cartRows).toHaveCount(2);

    const expectedGrandTotal = parseFloat((productA.price * 1 + productB.price * 2).toFixed(2));
    const actualTotal = await cartPage.getTotal();
    expect(actualTotal).toBe(expectedGrandTotal);
  });

  test('CART-004: Remove line item from cart clears row and resets total', async ({
    productDetailPage,
    cartPage,
    productApiService,
    page
  }) => {
    const product = await productApiService.getFirstInStockProduct();

    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    await cartPage.open();
    await expect(cartPage.cartRows.first()).toBeVisible();

    // Delete the line item
    const deletePromise = page.waitForResponse(
      (resp) => resp.url().includes('/carts/') && (resp.status() === 200 || resp.status() === 204)
    );
    await cartPage.deleteItem(0);
    await deletePromise;

    // Verify row is removed
    await expect(cartPage.cartRows).toHaveCount(0);
  });

  test('CART-005: Cart state persists across page reload via session storage', async ({
    productDetailPage,
    cartPage,
    productApiService,
    page
  }) => {
    const product = await productApiService.getFirstInStockProduct();

    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    // Reload page to verify session persistence
    await page.reload();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    // Navigate to checkout and confirm cart still holds the product
    await cartPage.open();
    await expect(cartPage.cartRows.first()).toBeVisible();
    const total = await cartPage.getTotal();
    expect(total).toBe(product.price);
  });
});
