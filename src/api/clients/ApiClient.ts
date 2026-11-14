import { APIRequestContext, APIResponse } from '@playwright/test';
import { config } from '@config/environments';

export interface RequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  data?: unknown;
  token?: string;
}

/**
 * Base typed API client wrapping Playwright's APIRequestContext.
 * Centralizes base URL, headers, and authentication while preserving
 * full visibility into HTTP responses for assertions.
 */
export class ApiClient {
  constructor(
    protected readonly request: APIRequestContext,
    protected readonly baseUrl: string = config.apiBaseUrl
  ) {}

  protected buildHeaders(options?: RequestOptions): Record<string, string> {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(options?.headers || {})
    };

    if (options?.token) {
      headers['Authorization'] = `Bearer ${options.token}`;
    }

    return headers;
  }

  protected resolveUrl(path: string): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${cleanPath}`;
  }

  async get(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.get(this.resolveUrl(path), {
      headers: this.buildHeaders(options),
      params: options?.params
    });
  }

  async post(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.post(this.resolveUrl(path), {
      headers: this.buildHeaders(options),
      data: options?.data,
      params: options?.params
    });
  }

  async put(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.put(this.resolveUrl(path), {
      headers: this.buildHeaders(options),
      data: options?.data,
      params: options?.params
    });
  }

  async patch(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.patch(this.resolveUrl(path), {
      headers: this.buildHeaders(options),
      data: options?.data,
      params: options?.params
    });
  }

  async delete(path: string, options?: RequestOptions): Promise<APIResponse> {
    return this.request.delete(this.resolveUrl(path), {
      headers: this.buildHeaders(options),
      params: options?.params
    });
  }
}
