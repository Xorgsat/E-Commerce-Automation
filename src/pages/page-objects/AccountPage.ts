import { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';

export class AccountPage {
  readonly header: HeaderComponent;
  readonly pageTitle: Locator;
  readonly invoiceRows: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.pageTitle = page.locator('[data-test="page-title"]');
    this.invoiceRows = page.locator('table tbody tr');
  }

  async open(): Promise<void> {
    await this.page.goto('/account');
  }

  async navigateToInvoices(): Promise<void> {
    await this.page.goto('/account/invoices');
  }

  async openInvoiceDetails(invoiceNumber: string): Promise<void> {
    const row = this.page.locator('table tbody tr', { hasText: invoiceNumber });
    const detailLink = row.locator('a, [data-test="invoice-details"]');
    await detailLink.first().click();
  }
}
