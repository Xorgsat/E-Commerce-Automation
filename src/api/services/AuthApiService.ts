import { APIRequestContext, APIResponse } from '@playwright/test';
import { ApiClient } from '../clients/ApiClient';
import { AuthTokenResponse, LoginPayload, RegisterPayload } from '@models/auth.types';
import { CustomerFactory } from '@factories/CustomerFactory';

export class AuthApiService extends ApiClient {
  constructor(request: APIRequestContext, baseUrl?: string) {
    super(request, baseUrl);
  }

  async login(payload: LoginPayload): Promise<APIResponse> {
    return this.post('/users/login', { data: payload });
  }

  async register(payload: RegisterPayload): Promise<APIResponse> {
    return this.post('/users/register', { data: payload });
  }

  async getMe(token: string): Promise<APIResponse> {
    return this.get('/users/me', { token });
  }

  async refreshToken(token: string): Promise<APIResponse> {
    return this.get('/users/refresh', { token });
  }

  async logout(token: string): Promise<APIResponse> {
    return this.get('/users/logout', { token });
  }

  async deleteUser(userId: string, token: string): Promise<APIResponse> {
    return this.delete(`/users/${userId}`, { token });
  }

  /**
   * Helper to quickly obtain a raw JWT access token for test preconditions.
   * Falls back to registering an isolated user if the shared demo account is locked (HTTP 423).
   */
  async getAccessToken(email?: string, password?: string): Promise<string> {
    const creds: LoginPayload = {
      email: email || 'customer@practicesoftwaretesting.com',
      password: password || 'welcome01'
    };
    const response = await this.login(creds);
    const isDefaultDemo = !email || email === 'customer@practicesoftwaretesting.com';
    if (response.status() === 423 || (isDefaultDemo && response.status() === 401)) {
      // Try secondary seeded demo account before registering a fresh isolated user
      const secondaryLogin = await this.login({
        email: 'customer2@practicesoftwaretesting.com',
        password: password || 'welcome01'
      });
      if (secondaryLogin.ok()) {
        const secondaryData = (await secondaryLogin.json()) as AuthTokenResponse;
        return secondaryData.access_token;
      }

      const regPayload = CustomerFactory.createRegisterPayload();
      const regResp = await this.register(regPayload);
      if (!regResp.ok()) {
        throw new Error(`Fallback user registration failed: ${regResp.status()} ${await regResp.text()}`);
      }
      const fallbackLogin = await this.login({
        email: regPayload.email,
        password: regPayload.password
      });
      if (!fallbackLogin.ok()) {
        throw new Error(`Fallback login failed: ${fallbackLogin.status()} ${await fallbackLogin.text()}`);
      }
      const fallbackData = (await fallbackLogin.json()) as AuthTokenResponse;
      return fallbackData.access_token;
    }
    if (!response.ok()) {
      throw new Error(`Failed to acquire auth token: ${response.status()} ${await response.text()}`);
    }
    const data = (await response.json()) as AuthTokenResponse;
    return data.access_token;
  }
}
