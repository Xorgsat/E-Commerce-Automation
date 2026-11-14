import { test, expect } from '@fixtures/auth.fixture';
import { CustomerFactory } from '@factories/CustomerFactory';

test.describe('End-to-End Checkout Journey Suite @checkout', () => {

  test('CHK-001: Authenticated customer completes order via Cash on Delivery', async ({
    checkoutPage,
    productDetailPage,
    productApiService,
    authApiService,
    page
  }) => {
    // 1. Create a dedicated customer identity
    const customer = CustomerFactory.createRegisterPayload();
    const regResp = await authApiService.register(customer);
    expect(regResp.status()).toBe(201);

    // 2. Add in-stock product to cart
    const product = await productApiService.getFirstInStockProduct();
    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    // 3. Step 1: Cart Review
    await checkoutPage.open();
    await expect(checkoutPage.proceed1Button).toBeVisible();
    await checkoutPage.proceedFromCart();

    // 4. Step 2: Sign-in within checkout wizard
    await checkoutPage.loginInStep2(customer.email, customer.password);

    // 5. Step 3: Complete Billing Address
    await checkoutPage.completeAddressStep(customer.address, '101');

    // 6. Step 4: Select Cash on Delivery and submit
    await checkoutPage.selectPaymentMethod('cash-on-delivery');
    await checkoutPage.finishOrder();

    // 7. Verify order completion confirmation
    await expect(
      page.locator('.alert-success, [data-test="order-confirmation"], #order-confirmation')
    ).toBeVisible({ timeout: 10000 });

    const confirmationText = await page
      .locator('.alert-success, [data-test="order-confirmation"], #order-confirmation')
      .innerText();
    expect(confirmationText.toLowerCase()).toContain('payment was successful');
  });

  test('CHK-002: Authenticated customer completes order via Bank Transfer', async ({
    checkoutPage,
    productDetailPage,
    productApiService,
    authApiService,
    page
  }) => {
    const customer = CustomerFactory.createRegisterPayload();
    const regResp = await authApiService.register(customer);
    expect(regResp.status()).toBe(201);

    const product = await productApiService.getFirstInStockProduct();
    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    // Step 1 & Step 2
    await checkoutPage.open();
    await checkoutPage.proceedFromCart();
    await checkoutPage.loginInStep2(customer.email, customer.password);

    // Step 3
    await checkoutPage.completeAddressStep(customer.address, '202');

    // Step 4: Bank Transfer with details
    await checkoutPage.selectPaymentMethod('bank-transfer', {
      bankName: 'Global Quality Reserve Bank',
      accountName: `${customer.first_name} ${customer.last_name}`,
      accountNumber: '1234567890'
    });
    await checkoutPage.finishOrder();

    // Verification
    await expect(
      page.locator('.alert-success, [data-test="order-confirmation"], #order-confirmation')
    ).toBeVisible({ timeout: 10000 });

    const confirmationText = await page
      .locator('.alert-success, [data-test="order-confirmation"], #order-confirmation')
      .innerText();
    expect(confirmationText.toLowerCase()).toContain('payment was successful');
  });

  test('CHK-003: Step validation gate prevents progression when required address fields are missing', async ({
    checkoutPage,
    productDetailPage,
    productApiService,
    authApiService,
    page
  }) => {
    const customer = CustomerFactory.createRegisterPayload();
    await authApiService.register(customer);

    const product = await productApiService.getFirstInStockProduct();
    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    await checkoutPage.open();
    await checkoutPage.proceedFromCart();
    await checkoutPage.loginInStep2(customer.email, customer.password);

    // Clear house number and street in Step 3
    if (await checkoutPage.addressForm.houseNumberInput.isVisible()) {
      await checkoutPage.addressForm.houseNumberInput.fill('');
    }
    await checkoutPage.addressForm.streetInput.fill('');

    // Verify proceed-3 button is disabled
    await expect(checkoutPage.proceed3Button).toBeDisabled();
  });

  test('CHK-004: Guest checkout customer advances successfully to billing address step', async ({
    checkoutPage,
    productDetailPage,
    productApiService,
    page
  }) => {
    const product = await productApiService.getFirstInStockProduct();
    await productDetailPage.open(product.id);
    await productDetailPage.addToCart();
    await expect(page.locator('[data-test="nav-cart"]')).toBeVisible();

    await checkoutPage.open();
    await checkoutPage.proceedFromCart();

    // Select guest checkout tab and submit
    const guestUser = {
      firstName: 'Alice',
      lastName: 'GuestQA',
      email: `alice_guest_${Date.now()}@toolshop-quality.test`
    };
    await checkoutPage.selectGuestCheckout(guestUser);

    // Verify Step 3 is reached
    await expect(checkoutPage.proceed3Button).toBeVisible();
    await expect(checkoutPage.addressForm.streetInput).toBeVisible();
  });
});
