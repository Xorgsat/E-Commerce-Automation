import { test, expect } from '@fixtures/test.fixture';
import { CustomerFactory } from '@factories/CustomerFactory';

test.describe('Authentication and User Profile API Suite @api', () => {

  test('API-008: POST /users/login returns JWT bearer token with 300s expiry', async ({
    authApiService
  }) => {
    const payload = CustomerFactory.createRegisterPayload();
    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(201);

    const response = await authApiService.login({
      email: payload.email,
      password: payload.password
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toHaveProperty('access_token');
    expect(body.token_type).toBe('bearer');
    expect(body.expires_in).toBe(300);
  });

  test('API-009: POST /users/login with invalid credentials returns 401 Unauthorized', async ({
    authApiService
  }) => {
    const payload = CustomerFactory.createRegisterPayload();
    await authApiService.register(payload);

    const response = await authApiService.login({
      email: payload.email,
      password: 'DefinitivelyIncorrectPassword!999'
    });

    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body).toHaveProperty('error');
    expect(body.error).toContain('Unauthorized');
  });

  test('API-010: POST /users/register creates user and rejects duplicate email with 422', async ({
    authApiService
  }) => {
    const payload = CustomerFactory.createRegisterPayload();

    // 1. Initial valid registration
    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(201);
    const user = await regResp.json();
    expect(user.email).toBe(payload.email);

    // 2. Duplicate registration attempt with same email
    const duplicateResp = await authApiService.register(payload);
    expect([409, 422]).toContain(duplicateResp.status());

    const errorBody = await duplicateResp.json();
    expect(JSON.stringify(errorBody)).toMatch(/already exists|already been taken/i);
  });

  test('API-011: GET /users/me validates user profile with valid Bearer token', async ({
    authApiService
  }) => {
    // 1. Register isolated user and acquire token
    const payload = CustomerFactory.createRegisterPayload();
    const regResp = await authApiService.register(payload);
    expect(regResp.status()).toBe(201);
    const token = await authApiService.getAccessToken(payload.email, payload.password);

    // 2. Fetch authenticated profile
    const profileResp = await authApiService.getMe(token);
    expect(profileResp.status()).toBe(200);

    const profile = await profileResp.json();
    expect(profile.email).toBe(payload.email);
    expect(profile).toHaveProperty('first_name');
    expect(profile).toHaveProperty('last_name');

    // 3. Request without token returns 401
    const unauthResp = await authApiService.getMe('invalid-garbage-token');
    expect(unauthResp.status()).toBe(401);
  });
});
