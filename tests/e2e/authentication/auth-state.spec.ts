import { test, expect } from '@fixtures/auth.fixture';
import { CustomerFactory } from '@factories/CustomerFactory';
import { config } from '@config/environments';

test.describe('Phase 5 Test Data and Authentication State Management', () => {

  test('AUTH-001: Customer login via UI form @auth', async ({ authApiService, loginPage, page }) => {
    const payload = CustomerFactory.createRegisterPayload();
    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(201);

    await loginPage.open();
    await loginPage.login(payload.email, payload.password);

    // Verify successful redirection to account dashboard
    await expect(page).toHaveURL(/\/account/);
    await expect(page.locator('[data-test="page-title"]')).toHaveText(/My account/i);

    // Verify auth token stored in localStorage
    const token = await page.evaluate(() => localStorage.getItem('auth-token'));
    expect(token).toBeTruthy();
  });

  test('AUTH-002: Customer login with invalid password triggers error @auth', async ({ authApiService, loginPage, page }) => {
    const payload = CustomerFactory.createRegisterPayload();
    await authApiService.register(payload);

    await loginPage.open();
    await loginPage.login(payload.email, 'CompletelyWrongPass123!');

    // Verify error banner is visible and has correct message
    const errorMsg = await loginPage.getLoginErrorMessage();
    expect(errorMsg).toContain('Invalid email or password');

    // Verify no auth token in localStorage
    const token = await page.evaluate(() => localStorage.getItem('auth-token'));
    expect(token).toBeNull();
  });

  test('AUTH-005: Customer logout terminates session and clears storage @auth', async ({ authApiService, loginPage, page }) => {
    const payload = CustomerFactory.createRegisterPayload();
    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(201);

    // 1. Log in
    await loginPage.open();
    await loginPage.login(payload.email, payload.password);
    await expect(page).toHaveURL(/\/account/);

    // 2. Sign out via header menu
    await loginPage.header.signOut();

    // 3. Verify redirected to login page and token removed
    await expect(page).toHaveURL(/\/auth\/login/);
    const token = await page.evaluate(() => localStorage.getItem('auth-token'));
    expect(token).toBeNull();
  });

  test('Fast Authenticated Session via Fixture injection @auth', async ({ authenticatedPage: _auth, accountPage, page }) => {
    // Pre-authenticated via fixture - no UI login required!
    await accountPage.open();

    // Directly renders account dashboard without redirecting to /auth/login
    await expect(page).toHaveURL(/\/account/);
    await expect(accountPage.pageTitle).toBeVisible();
    await expect(accountPage.header.navUserMenu).toBeVisible();
  });

  test('AUTH-009: Session isolation across independent browser contexts @auth', async ({ browser, customerToken }) => {
    // Context A: Authenticated with customer token
    const contextA = await browser.newContext({ baseURL: config.baseUrl });
    const pageA = await contextA.newPage();
    await pageA.addInitScript((token: string) => {
      window.localStorage.setItem('auth-token', token);
    }, customerToken);
    await pageA.goto('/account');
    await expect(pageA.locator('[data-test="page-title"]')).toBeVisible();

    // Context B: Fresh incognito guest context
    const contextB = await browser.newContext({ baseURL: config.baseUrl });
    const pageB = await contextB.newPage();
    await pageB.goto('/account');

    // Context B must be redirected to /auth/login by UserAuthGuard
    await expect(pageB).toHaveURL(/\/auth\/login/);
    await expect(pageB.locator('[data-test="login-submit"]')).toBeVisible();

    await contextA.close();
    await contextB.close();
  });

  test('Data Factory: CustomerFactory generates leak-proof registration payloads @data', async ({ authApiService }) => {
    const payload = CustomerFactory.createRegisterPayload();

    // 1. Verify factory output complies with domain constraints
    expect(payload.dob).toBe('1992-06-15');
    expect(payload.password).toMatch(/^TS!/); // High entropy prefix

    // 2. Register new customer via API
    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(201);

    const created = await regResp.json();
    expect(created).toHaveProperty('id');
    expect(created.email).toBe(payload.email);

    // 3. Immediately verify login works with the newly registered credentials
    const loginResp = await authApiService.login({
      email: payload.email,
      password: payload.password
    });
    expect(loginResp.status()).toBe(200);
    const { access_token } = await loginResp.json();
    expect(access_token).toBeTruthy();
  });

  test('Data Factory: Compromised password is rejected by breach filter @data', async ({ authApiService }) => {
    const payload = CustomerFactory.createRegisterPayload({
      password: CustomerFactory.getCompromisedPassword()
    });

    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(422);

    const errorBody = await regResp.json();
    expect(JSON.stringify(errorBody)).toContain('data leak');
  });

  test('Isolated Cart Fixture and Lifecycle Cleanup @data', async ({ isolatedCartId, cartApiService, page }) => {
    expect(isolatedCartId).toBeTruthy();

    // Verify cart_id is injected into sessionStorage
    await page.goto('/');
    const injectedId = await page.evaluate(() => sessionStorage.getItem('cart_id'));
    expect(injectedId).toBe(isolatedCartId);

    // Verify cart exists in backend
    const getResp = await cartApiService.getCart(isolatedCartId);
    expect(getResp.status()).toBe(200);

    // Note: Teardown runs automatically at test exit via LifecycleManager!
  });
});
