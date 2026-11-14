import { APIRequestContext, APIResponse } from '@playwright/test';
import { ApiClient } from '../clients/ApiClient';
import { AuthTokenResponse, LoginPayload, RegisterPayload } from '@models/auth.types';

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
   */
  async getAccessToken(email?: string, password?: string): Promise<string> {
    const creds: LoginPayload = {
      email: email || 'customer@practicesoftwaretesting.com',
      password: password || 'welcome01'
    };
    const response = await this.login(creds);
    if (!response.ok()) {
      throw new Error(`Failed to acquire auth token: ${response.status()} ${await response.text()}`);
    }
    const data = (await response.json()) as AuthTokenResponse;
    return data.access_token;
  }
}
