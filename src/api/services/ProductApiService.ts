import { APIRequestContext, APIResponse } from '@playwright/test';
import { ApiClient } from '../clients/ApiClient';
import { PaginatedResponse, Product } from '@models/product.types';

export interface ProductQueryParams {
  page?: number;
  sort?: string;
  by_category?: string;
  by_brand?: string;
  between?: string;
  is_rental?: string;
}

export class ProductApiService extends ApiClient {
  constructor(request: APIRequestContext, baseUrl?: string) {
    super(request, baseUrl);
  }

  async getProducts(params?: ProductQueryParams): Promise<APIResponse> {
    return this.get('/products', {
      params: params as Record<string, string | number | boolean>
    });
  }

  async searchProducts(query: string, page?: number): Promise<APIResponse> {
    return this.get('/products/search', {
      params: { q: query, ...(page ? { page } : {}) }
    });
  }

  async getProductById(productId: string): Promise<APIResponse> {
    return this.get(`/products/${productId}`);
  }

  async getCategories(): Promise<APIResponse> {
    return this.get('/categories');
  }

  async getBrands(): Promise<APIResponse> {
    return this.get('/brands');
  }

  /**
   * Helper to retrieve confirmed active in-stock products for dynamic test setups.
   */
  async getInStockProducts(count: number = 2): Promise<Product[]> {
    const response = await this.getProducts({ page: 1 });
    if (!response.ok()) {
      throw new Error(`Failed to fetch catalog: ${response.status()}`);
    }
    const paginated = (await response.json()) as PaginatedResponse<Product>;
    const candidates = paginated.data.filter(p => p.in_stock && !p.is_rental);

    const verified: Product[] = [];
    for (const candidate of candidates) {
      const detailResp = await this.getProductById(candidate.id);
      if (detailResp.ok()) {
        const detail = (await detailResp.json()) as Product;
        if (detail.in_stock && !detail.is_rental) {
          verified.push(detail);
          if (verified.length >= count) {
            return verified;
          }
        }
      }
    }

    if (verified.length >= count) {
      return verified;
    }
    throw new Error(`Found only ${verified.length} confirmed in-stock products, requested ${count}`);
  }

  /**
   * Helper to retrieve a known active in-stock product for dynamic test setups.
   */
  async getFirstInStockProduct(): Promise<Product> {
    const products = await this.getInStockProducts(1);
    return products[0]!;
  }
}
