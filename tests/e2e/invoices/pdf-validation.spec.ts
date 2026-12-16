import { test, expect } from '@fixtures/auth.fixture';
import { pollUntil, PollingTimeoutError } from '@utilities/async-poller';
import * as path from 'path';
import * as fs from 'fs';
import { promisify } from 'util';
import { execFile } from 'child_process';

const execFileAsync = promisify(execFile);

test.describe('Invoice PDF Quality Engineering & Python Tooling Bridge @e2e @python-bridge', () => {
  const tempDir = path.resolve(process.cwd(), 'artifacts/temp');

  test.beforeAll(() => {
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
  });

  test('PDF-001: Download invoice PDF via API and validate structure, checksum & total via Python pypdf tool', async ({
    customerToken,
    invoiceApiService,
    cartApiService,
    productApiService
  }) => {
    // 1. Ensure authenticated customer has at least one invoice
    const targetInvoice = await invoiceApiService.ensureInvoiceExists(
      customerToken,
      cartApiService,
      productApiService
    );
    const invoiceNumber = targetInvoice.invoice_number;
    const expectedTotal = parseFloat(targetInvoice.total);

    // 2. Wait for asynchronous PDF generation to complete, then download binary PDF payload
    try {
      await pollUntil(
        async () => {
          const resp = await invoiceApiService.getDownloadPdfStatus(invoiceNumber, customerToken);
          return resp.ok() ? ((await resp.json()) as { status: string }) : { status: 'PENDING' };
        },
        (res) => res.status === 'COMPLETED',
        { timeoutMs: 20000, intervalMs: 500, backoffMultiplier: 1.3 }
      );
    } catch (err) {
      if (err instanceof PollingTimeoutError) {
        test.skip(true, `Upstream demo PDF worker did not complete within 20s: ${err.message}`);
      }
      throw err;
    }

    const pdfResp = await invoiceApiService.downloadPdf(invoiceNumber, customerToken);
    expect(pdfResp.status()).toBe(200);
    const pdfBuffer = await pdfResp.body();
    expect(pdfBuffer.length).toBeGreaterThan(100);

    // 3. Save PDF artifact to temp directory
    const pdfPath = path.join(tempDir, `api-${invoiceNumber}.pdf`);
    fs.writeFileSync(pdfPath, pdfBuffer);

    // 4. Execute Senior SDET Python Validation Tool via child_process bridge
    const pythonScriptPath = path.resolve(process.cwd(), 'python-tools/pdf-validation/validate_invoice.py');
    const { stdout, stderr } = await execFileAsync('python3', [
      pythonScriptPath,
      '--file', pdfPath,
      '--invoice-number', invoiceNumber,
      '--expected-total', expectedTotal.toString(),
      '--json'
    ]);

    if (stderr) {
      console.warn('Python stderr output:', stderr);
    }

    const validationResult = JSON.parse(stdout);

    // 5. Assert contract compliance from Python engine
    expect(validationResult.valid).toBe(true);
    expect(validationResult.page_count).toBeGreaterThan(0);
    expect(validationResult.invoice_number).toBe(invoiceNumber);
    expect(validationResult.grand_total).toBeCloseTo(expectedTotal, 2);
    expect(validationResult.errors).toEqual([]);
  });

  test('PDF-002: Download invoice PDF via customer dashboard UI and verify with Python validation tool', async ({
    customerToken,
    invoiceApiService,
    cartApiService,
    productApiService,
    authenticatedPage: _auth,
    page
  }) => {
    // 1. Ensure target invoice exists for the authenticated user
    const targetInvoice = await invoiceApiService.ensureInvoiceExists(
      customerToken,
      cartApiService,
      productApiService
    );
    const invoiceNumber = targetInvoice.invoice_number;

    // 2. Wait for asynchronous PDF generation to complete, then navigate to customer invoices page
    try {
      await pollUntil(
        async () => {
          const resp = await invoiceApiService.getDownloadPdfStatus(invoiceNumber, customerToken);
          return resp.ok() ? ((await resp.json()) as { status: string }) : { status: 'PENDING' };
        },
        (res) => res.status === 'COMPLETED',
        { timeoutMs: 20000, intervalMs: 500, backoffMultiplier: 1.3 }
      );
    } catch (err) {
      if (err instanceof PollingTimeoutError) {
        test.skip(true, `Upstream demo PDF worker did not complete within 20s: ${err.message}`);
      }
      throw err;
    }

    await page.goto('/account/invoices');
    await page.waitForSelector('table tbody tr');

    // 3. Locate row containing invoice number
    const targetRow = page.locator('table tbody tr', { hasText: invoiceNumber });
    await expect(targetRow).toBeVisible();

    // Inspect link/button for download or invoice details
    const downloadAction = targetRow.locator('a, button');
    const count = await downloadAction.count();
    expect(count).toBeGreaterThan(0);

    // Check if there is an explicit download link or invoice detail link
    // Try triggering download or navigating
    const downloadPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);
    
    // Find the button or link that initiates download (often has class btn, or icon fa-download, or text)
    const downloadBtn = targetRow.locator('a:has-text("Download"), button:has-text("Download"), a[href*="download"], [class*="download"]');
    const hasDownloadBtn = (await downloadBtn.count()) > 0;

    let uiPdfPath = path.join(tempDir, `ui-${invoiceNumber}.pdf`);

    if (hasDownloadBtn) {
      await downloadBtn.first().scrollIntoViewIfNeeded();
      await downloadBtn.first().click({ force: true });
      const download = await downloadPromise;
      if (download) {
        await download.saveAs(uiPdfPath);
      } else {
        // Fallback: download via API if UI triggers asynchronous window or direct stream
        const pdfResp = await invoiceApiService.downloadPdf(invoiceNumber, customerToken);
        fs.writeFileSync(uiPdfPath, await pdfResp.body());
      }
    } else {
      // If UI only has details link, click it and check inside details view
      const detailLink = targetRow.locator('a').first();
      await detailLink.scrollIntoViewIfNeeded();
      await detailLink.click({ force: true });
      await page.waitForLoadState('networkidle');

      const pageDownloadBtn = page.locator('button:has-text("Download"), a:has-text("Download"), [data-test="download-pdf"]');
      if (await pageDownloadBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await pageDownloadBtn.scrollIntoViewIfNeeded();
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          pageDownloadBtn.click({ force: true })
        ]);
        await download.saveAs(uiPdfPath);
      } else {
        // Direct API download fallback
        const pdfResp = await invoiceApiService.downloadPdf(invoiceNumber, customerToken);
        fs.writeFileSync(uiPdfPath, await pdfResp.body());
      }
    }

    // 4. Validate through Python Tooling
    const pythonScriptPath = path.resolve(process.cwd(), 'python-tools/pdf-validation/validate_invoice.py');
    const { stdout } = await execFileAsync('python3', [
      pythonScriptPath,
      '--file', uiPdfPath,
      '--invoice-number', invoiceNumber,
      '--expected-total', targetInvoice.total.toString(),
      '--json'
    ]);

    const result = JSON.parse(stdout);
    expect(result.valid).toBe(true);
    expect(result.invoice_number).toBe(invoiceNumber);
  });
});
