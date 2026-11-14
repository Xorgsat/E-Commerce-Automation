import { Download, Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

export class InvoiceDetailPage {
  readonly header: HeaderComponent;
  readonly downloadInvoiceBtn: Locator;
  readonly invoiceNumberText: Locator;
  readonly invoiceDateText: Locator;
  readonly totalText: Locator;
  readonly paymentMethodText: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.downloadInvoiceBtn = page.locator('[data-test="download-invoice"]');
    this.invoiceNumberText = page.locator('[data-test="invoice-number"]');
    this.invoiceDateText = page.locator('[data-test="invoice-date"]');
    this.totalText = page.locator('[data-test="total"]');
    this.paymentMethodText = page.locator('[data-test="payment-method"]');
  }

  async open(invoiceId: string): Promise<void> {
    await this.page.goto(`/account/invoices/${invoiceId}`);
  }

  async triggerPdfDownload(): Promise<Download> {
    const downloadPromise = this.page.waitForEvent('download');
    await this.downloadInvoiceBtn.click();
    return downloadPromise;
  }

  async getInvoiceNumber(): Promise<string> {
    return (await this.invoiceNumberText.textContent())?.trim() || '';
  }

  async getTotal(): Promise<number> {
    const text = (await this.totalText.textContent())?.trim() || '$0';
    return parseFloat(text.replace('$', ''));
  }
}
