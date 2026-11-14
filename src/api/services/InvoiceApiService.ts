import { APIRequestContext, APIResponse } from '@playwright/test';
import { ApiClient } from '../clients/ApiClient';
import { AuthInvoicePayload, GuestInvoicePayload } from '@models/invoice.types';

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
}
