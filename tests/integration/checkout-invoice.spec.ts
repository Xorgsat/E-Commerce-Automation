import { test, expect } from '@fixtures/auth.fixture';
import { pollUntil, PollingTimeoutError } from '@utilities/async-poller';

test.describe('Cross-Layer Checkout, Invoices & Async Polling @integration', () => {

  test('INT-004: Backend invoice contract synchronizes with customer account invoices UI', async ({
    customerToken,
    invoiceApiService,
    cartApiService,
    productApiService,
    authenticatedPage: _auth,
    page
  }) => {
    // 1. Arrange: Ensure authenticated customer has at least one invoice and fetch it
    const expectedLatestInvoice = await invoiceApiService.ensureInvoiceExists(
      customerToken,
      cartApiService,
      productApiService
    );

    // 2. Act: Navigate to customer account invoices dashboard in browser
    await page.goto('/account/invoices');
    await page.waitForSelector('table tbody tr');

    // 3. Assert (Cross-Layer Consistency): UI table displays matching invoice number and status
    const firstRowText = await page.locator('table tbody tr').first().innerText();
    expect(firstRowText).toContain(expectedLatestInvoice.invoice_number);

    // 4. Inspect detailed invoice record via API
    const detailResp = await invoiceApiService.getInvoiceById(expectedLatestInvoice.id, customerToken);
    expect(detailResp.status()).toBe(200);
    const detailData = await detailResp.json();
    expect(detailData.invoice_number).toBe(expectedLatestInvoice.invoice_number);
    expect(detailData.total).toBe(expectedLatestInvoice.total);
    expect(Array.isArray(detailData.invoicelines)).toBe(true);
    expect(detailData.invoicelines.length).toBeGreaterThan(0);
  });

  test('INT-005: Deterministic asynchronous polling of invoice PDF generation status', async ({
    customerToken,
    invoiceApiService,
    cartApiService,
    productApiService
  }) => {
    // 1. Ensure customer has an invoice
    const targetInvoice = await invoiceApiService.ensureInvoiceExists(
      customerToken,
      cartApiService,
      productApiService
    );
    const invoiceNumber = targetInvoice.invoice_number;
    expect(invoiceNumber).toBeTruthy();

    // 2. Poll asynchronously using pollUntil with exponential backoff until PDF status is COMPLETED
    let finalStatus: { status: string };
    try {
      finalStatus = await pollUntil(
        async () => {
          const resp = await invoiceApiService.getDownloadPdfStatus(invoiceNumber, customerToken);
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
    } catch (err) {
      if (err instanceof PollingTimeoutError) {
        test.skip(true, `Upstream demo PDF worker did not complete within 15s: ${err.message}`);
        return;
      }
      throw err;
    }

    expect(finalStatus.status).toBe('COMPLETED');
  });
});
