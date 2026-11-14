import { test, expect } from '@fixtures/auth.fixture';
import { pollUntil } from '@utilities/async-poller';
import { config } from '@config/environments';

test.describe('Cross-Layer Checkout, Invoices & Async Polling @integration', () => {

  test('INT-004: Backend invoice contract synchronizes with customer account invoices UI', async ({
    authApiService,
    invoiceApiService,
    authenticatedPage: _auth,
    page
  }) => {
    // 1. Arrange: Acquire authenticated customer token and fetch invoice list from backend API
    const token = await authApiService.getAccessToken(config.testUserEmail, config.testUserPassword);
    const apiInvoicesResp = await invoiceApiService.getInvoices(token);
    expect(apiInvoicesResp.status()).toBe(200);

    const apiData = await apiInvoicesResp.json();
    expect(apiData.data.length).toBeGreaterThan(0);
    const expectedLatestInvoice = apiData.data[0];

    // 2. Act: Navigate to customer account invoices dashboard in browser
    await page.goto('/account/invoices');
    await page.waitForSelector('table tbody tr');

    // 3. Assert (Cross-Layer Consistency): UI table displays matching invoice number and status
    const firstRowText = await page.locator('table tbody tr').first().innerText();
    expect(firstRowText).toContain(expectedLatestInvoice.invoice_number);

    // 4. Inspect detailed invoice record via API
    const detailResp = await invoiceApiService.getInvoiceById(expectedLatestInvoice.id, token);
    expect(detailResp.status()).toBe(200);
    const detailData = await detailResp.json();
    expect(detailData.invoice_number).toBe(expectedLatestInvoice.invoice_number);
    expect(detailData.total).toBe(expectedLatestInvoice.total);
    expect(Array.isArray(detailData.invoicelines)).toBe(true);
    expect(detailData.invoicelines.length).toBeGreaterThan(0);
  });

  test('INT-005: Deterministic asynchronous polling of invoice PDF generation status', async ({
    authApiService,
    invoiceApiService
  }) => {
    // 1. Obtain authenticated token for customer
    const token = await authApiService.getAccessToken(
      config.testUserEmail,
      config.testUserPassword
    );

    // 2. Retrieve customer's latest invoice
    const invoicesResp = await invoiceApiService.getInvoices(token);
    const invoicesData = await invoicesResp.json();
    expect(invoicesData.data.length).toBeGreaterThan(0);

    const targetInvoice = invoicesData.data[0];
    const invoiceNumber = targetInvoice.invoice_number;
    expect(invoiceNumber).toBeTruthy();

    // 3. Poll asynchronously using pollUntil with exponential backoff until PDF status is COMPLETED
    const finalStatus = await pollUntil(
      async () => {
        const resp = await invoiceApiService.getDownloadPdfStatus(invoiceNumber, token);
        if (!resp.ok()) {
          return { status: 'PENDING' };
        }
        return (await resp.json()) as { status: string };
      },
      (res) => res.status === 'COMPLETED',
      {
        timeoutMs: 15000,
        intervalMs: 500,
        backoffMultiplier: 1.3,
        description: `Invoice PDF generation for ${invoiceNumber}`
      }
    );

    expect(finalStatus.status).toBe('COMPLETED');
  });
});
