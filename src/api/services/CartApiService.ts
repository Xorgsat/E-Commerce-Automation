import { APIRequestContext, APIResponse } from '@playwright/test';
import { ApiClient } from '../clients/ApiClient';
import { AddItemToCartPayload, Cart } from '@models/cart.types';

export class CartApiService extends ApiClient {
  constructor(request: APIRequestContext, baseUrl?: string) {
    super(request, baseUrl);
  }

  async createCart(geo?: { lat?: number; lng?: number }): Promise<APIResponse> {
    return this.post('/carts', { data: geo || {} });
  }

  async getCart(cartId: string): Promise<APIResponse> {
    return this.get(`/carts/${cartId}`);
  }

  async addItem(cartId: string, payload: AddItemToCartPayload): Promise<APIResponse> {
    return this.post(`/carts/${cartId}`, { data: payload });
  }

  async updateQuantity(cartId: string, productId: string, quantity: number): Promise<APIResponse> {
    return this.put(`/carts/${cartId}/product/quantity`, {
      data: { product_id: productId, quantity }
    });
  }

  async removeItem(cartId: string, productId: string): Promise<APIResponse> {
    return this.delete(`/carts/${cartId}/product/${productId}`);
  }

  async deleteCart(cartId: string): Promise<APIResponse> {
    return this.delete(`/carts/${cartId}`);
  }

  /**
   * Fast helper to create a populated cart with a specific product for preconditions.
   */
  async createCartWithItem(productId: string, quantity: number = 1): Promise<{ cartId: string; cart: Cart }> {
    const createResp = await this.createCart();
    if (!createResp.ok()) {
      throw new Error(`Failed to create cart: ${createResp.status()}`);
    }
    const { id: cartId } = (await createResp.json()) as { id: string };

    const addResp = await this.addItem(cartId, { product_id: productId, quantity });
    if (!addResp.ok()) {
      throw new Error(`Failed to add item to cart: ${addResp.status()}`);
    }

    const getResp = await this.getCart(cartId);
    const cart = (await getResp.json()) as Cart;

    return { cartId, cart };
  }
}
