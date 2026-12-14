import { APIRequestContext, APIResponse } from '@playwright/test';
import { ApiClient } from '../clients/ApiClient';
import { AuthInvoicePayload, GuestInvoicePayload } from '@models/invoice.types';
import { CartApiService } from './CartApiService';
import { ProductApiService } from './ProductApiService';

export class InvoiceApiService extends ApiClient {
  constructor(request: APIRequestContext, baseUrl?: string) {
    super(request, baseUrl);
  }

  async getInvoices(token: string, page: number = 1): Promise<APIResponse> {
    return this.get('/invoices', {
      token,
      params: { page }
    });
  }

  async getInvoiceById(invoiceId: string, token: string): Promise<APIResponse> {
    return this.get(`/invoices/${invoiceId}`, { token });
  }

  async createGuestInvoice(payload: GuestInvoicePayload): Promise<APIResponse> {
    return this.post('/invoices/guest', { data: payload });
  }

  async createAuthInvoice(payload: AuthInvoicePayload, token: string): Promise<APIResponse> {
    return this.post('/invoices', { data: payload, token });
  }

  async getDownloadPdfStatus(invoiceNumber: string, token?: string): Promise<APIResponse> {
    return this.get(`/invoices/${invoiceNumber}/download-pdf-status`, { token });
  }

  async downloadPdf(invoiceNumber: string, token?: string): Promise<APIResponse> {
    return this.get(`/invoices/${invoiceNumber}/download-pdf`, { token });
  }

  async checkPayment(paymentMethod: string, paymentDetails: Record<string, unknown> = {}): Promise<APIResponse> {
    return this.post('/payment/check', {
      data: {
        payment_method: paymentMethod,
        payment_details: paymentDetails
      }
    });
  }

  async lookupPostcode(country: string, postcode: string, houseNumber?: string): Promise<APIResponse> {
    return this.get('/postcode-lookup', {
      params: {
        country,
        postcode,
        ...(houseNumber ? { house_number: houseNumber } : {})
      }
    });
  }

  /**
   * Ensures the authenticated user has at least one invoice; if none exist (e.g., freshly registered fallback user),
   * creates a cart, seeds an in-stock product, and places a Cash-on-Delivery order via API.
   */
  async ensureInvoiceExists(
    token: string,
    cartApiService: CartApiService,
    productApiService: ProductApiService
  ): Promise<{ id: string; invoice_number: string; total: string }> {
    const resp = await this.getInvoices(token);
    if (resp.ok()) {
      const data = await resp.json();
      if (Array.isArray(data.data) && data.data.length > 0) {
        return data.data[0];
      }
    }

    const product = await productApiService.getFirstInStockProduct();
    const { cartId } = await cartApiService.createCartWithItem(product.id, 1);
    const invResp = await this.createAuthInvoice(
      {
        billing_street: 'Keizersgracht 100',
        billing_city: 'Amsterdam',
        billing_state: 'NH',
        billing_country: 'NL',
        billing_postal_code: '1015AA',
        payment_method: 'cash-on-delivery',
        payment_details: {},
        cart_id: cartId
      },
      token
    );
    if (!invResp.ok()) {
      throw new Error(`Failed to seed invoice for user: ${invResp.status()} ${await invResp.text()}`);
    }
    return await invResp.json();
  }
}
