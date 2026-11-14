# Toolshop — Application Discovery and Feasibility Analysis

**Document Status:** Final  
**Date:** November 14, 2026  
**Application Under Test:** Toolshop (Practice Software Testing)  
**Target Environment:** https://practicesoftwaretesting.com/ (API: https://api.practicesoftwaretesting.com/)  
**Document Owner:** Principal SDET / Test Automation Architect  

---

## 1. Application Overview

The Toolshop application (developed by Testsmith) is a modern, full-featured e-commerce reference application designed specifically for quality engineering, end-to-end automation, and exploratory testing.

### 1.1 Technology Stack & Architectural Profile

| Layer | Technology | Details / Observable Evidence |
|---|---|---|
| **Frontend Framework** | Angular 20.0.5 | Single Page Application (SPA) with control flow syntax (`@if`, `@for`), Transloco i18n (`@jsverse/transloco` v7.6.1), Angular Archwizard (`@y3krulez/angular-archwizard` v8.0.0), FontAwesome icons, Bootstrap 5.3.7 CSS. |
| **Backend Framework** | Laravel 13 on PHP 8.3 | RESTful JSON API running on Apache/2.4.52 (Ubuntu), leveraging Eloquent ORM, Sanctum, Tymon JWT Auth (`tymon/jwt-auth` v2.2), and DomPDF (`barryvdh/laravel-dompdf` v3.1). |
| **Edge & CDN** | Cloudflare | DYNAMIC caching, Brotli/gzip compression, HTTP/2 and HTTP/3 support, CF-Ray tracking. |
| **Data Architecture** | Relational DB + ULID Keys | Entities (Products, Invoices, Users, Carts) utilize 26-character Crockford Base32 Universally Unique Lexicographically Sortable Identifiers (ULIDs). |
| **State Storage** | `sessionStorage` & `localStorage` | Cart session tracked via `sessionStorage.getItem('cart_id')`; Auth state tracked via `localStorage.getItem('auth-token')`. |
| **API Contract** | OpenAPI 3.2.0 | Swagger documentation accessible at `/api/documentation`, machine-readable spec at `/docs?api-docs.json`. |

---

## 2. Verified Functionality (Empirical UI Analysis)

All findings below were empirically validated against the live application and source code.

### 2.1 Navigation & Customer Pages
The application implements client-side HTML5 routing with the following active customer-facing pages:

| Route | Page / Component | Verified Observable Behavior | Built-in Test Attributes |
|---|---|---|---|
| `/` | `ProductOverviewComponent` | Hero banner, multi-facet sidebar (categories, brands, price slider, eco filter), search bar, sorting dropdown, 9-product responsive grid, pagination. | `data-test="sort"`, `data-test="search-query"`, `data-test="search-submit"`, `data-test="product-name"`, `data-test="product-price"` |
| `/product/:id` | `ProductDetailComponent` | Product images, pricing (unit/discounted), stock badge, quantity stepper (+/-), specifications table, related items, Add to Cart button, Add to Favorites, Add to Compare. | `data-test="product-name"`, `data-test="unit-price"`, `data-test="quantity"`, `data-test="add-to-cart"`, `data-test="specs-title"` |
| `/category/:name` | `ProductCategoryComponent` | Filtered product catalog by category slug (e.g. `hand-tools`, `power-tools`). | Reuses catalog selectors with pre-filtered state. |
| `/checkout` | `CheckoutComponent` | 4-step wizard: Step 1 (Cart Review) -> Step 2 (Sign-in / Guest Tab) -> Step 3 (Address Form with Postcode Lookup) -> Step 4 (Payment Method Selection). | `data-test="proceed-1"`, `data-test="proceed-2"`, `data-test="proceed-3"`, `data-test="finish"`, `data-test="payment-method"` |
| `/auth/login` | `LoginComponent` | Customer login form with email/password, TOTP 2FA input (conditional), links to registration and password reset. | `data-test="email"`, `data-test="password"`, `data-test="login-submit"`, `data-test="email-error"`, `data-test="password-error"` |
| `/auth/register` | `RegisterComponent` | Full customer registration form with name, DOB (18-75 yrs validation), address, phone, email, and password strength requirements. | `data-test="first-name"`, `data-test="last-name"`, `data-test="dob"`, `data-test="street"`, `data-test="register-submit"` |
| `/account` | `OverviewComponent` | Customer dashboard with quick navigation tiles to Profile, Invoices, Messages, and Favorites. (Guarded by `UserAuthGuard`). | `data-test="page-title"` |
| `/account/profile` | `ProfileComponent` | View and edit customer profile information, change password, and configure TOTP 2FA. | Form control selectors. |
| `/account/invoices` | `InvoicesComponent` | Table listing customer order history with invoice number, date, total, status, and detail view link. | `data-test="page-title"` |
| `/account/invoices/:id` | `InvoiceDetails` | Comprehensive breakdown of order lines, billing address, payment method, tax/discounts, and PDF download trigger. | `data-test="download-invoice"`, `data-test="invoice-number"`, `data-test="total"`, `data-test="payment-method"` |
| `/contact` | `ContactComponent` | Customer inquiry form with subject, message, and file attachment support. | Form input selectors. |

### 2.2 Product Discovery, Search & Filtering
- **Catalog Population:** The live database currently contains 50 active products across 19 categories and 2 major brands (`ForgeFlex Tools`, `MightyCraft Hardware`).
- **Pagination:** 9 products per page. Total pages: 6.
- **Search:** Query parameter `?q=pliers` returns 4 exact matches instantly. Searching for non-existent keywords displays `data-test="no-results"` message without crashing.
- **Sorting Options:** Supports sorting by Name (A-Z, Z-A) and Price (High-Low, Low-High). UI updates synchronously without full-page reloads.
- **Eco-Friendly Filter:** Filters items by CO2 rating (A/B rated items qualify for special eco-discounts when occupying >50% of a cart).

### 2.3 Shopping Cart Behavior
- **Storage Mechanism:** Cart ID is generated via `POST /carts` upon first item addition or session initiation and stored in `sessionStorage.getItem('cart_id')`.
- **Badge Synchronization:** Quantity badge on header (`data-test="cart-quantity"`) reacts dynamically across components via RxJS `Subject`.
- **Quantity Constraints:** Quantity stepper enforces minimum 1. Business constraint: "Thor Hammer" cannot exceed quantity 1 per cart (enforced by backend with error handling).
- **Cart Cleanup:** Cart can be emptied from UI or completely deleted via `DELETE /carts/{cartId}` (HTTP 204).

### 2.4 Checkout & Invoicing Workflow
- **Multi-Step Wizard:** Powered by `ArchwizardModule`. Navigating backwards preserves step state.
- **Guest Checkout:** Fully functional! Step 2 features a "Guest Checkout" tab allowing order completion by providing first name, last name, and email without account creation.
- **Authenticated Checkout:** When logged in, Step 2 automatically links the current session and pre-fills user address details.
- **Address Validation:** Address validation integrates with `POST /postcode-lookup` and validates consistency between country and postal code.
- **Payment Methods:**
  1. `bank-transfer`: Requires bank name, account name, account number.
  2. `cash-on-delivery`: Requires zero additional fields (fastest, most deterministic for E2E).
  3. `credit-card`: Requires card number, expiry, CVV, holder name.
  4. `buy-now-pay-later`: Requires monthly installments selection.
  5. `gift-card`: Requires gift card number and validation code.
- **Order Confirmation:** Submitting checkout triggers `POST /payment/check` followed by `POST /invoices` (or `POST /invoices/guest`). Returns confirmation with generated `invoice_number` (format: `INV-YYYYxxxxxxx`).

---

## 3. Verified API Capabilities & Endpoint Inventory

The Toolshop API exposes 57 unique paths and 81 valid HTTP operations. Authentication is managed via JWT (`Authorization: Bearer <token>`).

### 3.1 Complete Endpoint Inventory

| Endpoint | Method | Auth | Request Model | Response Model | Documented Status Codes | Business Purpose | Automation Value |
|---|---|---|---|---|---|---|---|
| `/status` | GET | Public | None | StatusObject | 200 | Health check & environment status | Smoke testing, health check gate |
| `/brands` | GET | Public | None | Array[BrandResponse] | 200, 404, 405 | Retrieve all brands | Filter validation, UI test setup |
| `/brands` | POST | Public | BrandRequest | BrandResponse | 201, 404, 405, 409, 422 | Create brand | Test data setup (admin) |
| `/brands/search` | GET | Public | None | Array[BrandResponse] | 200, 404, 405 | Search brands by query | Brand search validation |
| `/brands/{brandId}` | GET | Public | None | BrandResponse | 200, 404, 405 | Retrieve brand by ID | Brand detail verification |
| `/brands/{brandId}` | PUT | Public | BrandRequest | BrandResponse | 200, 404, 405, 409, 422 | Update brand | Update contract test |
| `/brands/{brandId}` | DELETE | Protected | None | Empty (204) | 204, 401, 404, 405, 409, 422 | Delete brand | Data teardown |
| `/brands/{brandId}` | PATCH | Public | BrandRequest | BrandResponse | 200, 404, 405, 409, 422 | Partial update brand | Patch contract test |
| `/categories` | GET | Public | None | Array[CategoryResponse] | 200, 404, 405 | Retrieve category list | Precondition setup, catalog testing |
| `/categories` | POST | Public | CategoryRequest | CategoryResponse | 201, 404, 405, 409, 422 | Create category | Custom category test |
| `/categories/search` | GET | Public | None | Array[CategoryResponse] | 200, 404, 405 | Search categories | Search contract validation |
| `/categories/tree` | GET | Public | None | Array[CategoryTree] | 200, 404, 405 | Hierarchical category tree | Navbar menu contract test |
| `/categories/tree/{id}` | GET | Public | None | CategoryTree | 200, 404, 405 | Subtree by category | Deep navigation testing |
| `/categories/{id}` | GET | Public | None | CategoryResponse | 200, 404, 405 | Get single category | Category detail test |
| `/categories/{id}` | PUT | Public | CategoryRequest | CategoryResponse | 200, 404, 405, 409, 422 | Update category | Modification contract test |
| `/categories/{id}` | DELETE | Protected | None | Empty (204) | 204, 401, 404, 405, 409, 422 | Delete category | Teardown operation |
| `/categories/{id}` | PATCH | Public | CategoryRequest | CategoryResponse | 200, 404, 405, 409, 422 | Partial update category | Contract validation |
| `/products` | GET | Public | None | PaginatedProductResponse | 200, 404, 405 | Browse products (sort, filter, page) | Core catalog validation & UI baseline |
| `/products` | POST | Public | ProductRequest | ProductResponse | 200, 404, 405, 422 | Create new product | Automated test data creation |
| `/products/search` | GET | Public | None | PaginatedProductResponse | 200, 404, 405 | Search products (`?q=...`) | Search contract test & UI comparison |
| `/products/{id}` | GET | Public | None | ProductResponse | 200, 404, 405 | Product details (specs, stock, price) | UI-API consistency validation |
| `/products/{id}` | PUT | Public | ProductRequest | ProductResponse | 200, 404, 405, 422 | Update product | Catalog update test |
| `/products/{id}` | DELETE | Protected | None | Empty (204) | 204, 401, 404, 405, 409, 422 | Delete product | Cleanup operation |
| `/products/{id}` | PATCH | Public | ProductRequest | ProductResponse | 200, 404, 405, 422 | Partial update product | State mutation test |
| `/products/{id}/related` | GET | Public | None | Array[ProductResponse] | 200, 404, 405 | Get related products | Cross-selling UI test |
| `/products/{id}/specs` | GET | Public | None | Array[SpecResponse] | 200 | Product specifications | Technical specs validation |
| `/products/{id}/specs` | POST | Protected | SpecRequest | SpecResponse | 201, 401, 422 | Add spec to product | Spec creation test |
| `/products/{id}/specs/{specId}` | GET | Public | None | SpecResponse | 200 | Get single spec | Spec contract test |
| `/products/{id}/specs/{specId}` | PUT | Protected | SpecRequest | SpecResponse | 200, 401 | Update spec | Spec modification test |
| `/products/{id}/specs/{specId}` | DELETE | Protected | None | Empty (204) | 204, 401 | Delete spec | Spec cleanup |
| `/product-specs/names` | GET | Public | None | Array[string] | 200 | All spec property names | Schema dictionary validation |
| `/carts` | POST | Public | GeoLocationRequest | CartCreatedResponse (`{id}`) | 201, 404, 405, 422 | Initialize fresh shopping cart | Isolated cart fixture setup |
| `/carts/{id}` | GET | Public | None | CartResponse | 200, 404, 405 | Get cart contents & calculations | Cart state & total assertions |
| `/carts/{id}` | DELETE | Public | None | Empty (204) | 204, 401, 404, 405, 409, 422 | Delete cart completely | Deterministic test teardown |
| `/carts/{id}` | POST | Public | CartItemRequest (`product_id`, `qty`) | MessageResponse | 200, 404, 405, 422 | Add item to cart | Fast API-assisted cart population |
| `/carts/{id}/product/quantity` | PUT | Public | CartItemQtyRequest | MessageResponse | 200, 404, 405, 422 | Update item quantity in cart | Quantity mutation testing |
| `/carts/{id}/product/{productId}` | DELETE | Public | None | Empty (204) | 204, 401, 404, 405, 409, 422 | Remove item from cart | Line item deletion test |
| `/users` | GET | Protected | None | PaginatedUserResponse | 200, 400, 401 | List all users (admin) | User inventory auditing |
| `/users/register` | POST | Public | UserRequest | UserResponse | 201, 400, 401, 403, 409 | Register new customer | Registration validation & auth tests |
| `/users/login` | POST | Public | LoginRequest (`email`, `password`) | TokenResponse (`access_token`, `300s`) | 200 | Authenticate customer or admin | Session fixture & token generation |
| `/users/logout` | GET | Protected | None | MessageResponse | 200, 400, 401 | Invalidate session | Logout validation |
| `/users/refresh` | GET | Protected | None | TokenResponse | 200, 400, 401 | Refresh JWT token | Token refresh & expiry testing |
| `/users/me` | GET | Protected | None | UserResponse | 200, 401 | Current authenticated user profile | Auth contract & profile validation |
| `/users/search` | GET | Protected | None | PaginatedUserResponse | 200, 401, 404 | Search users (admin) | Admin search validation |
| `/users/{id}` | GET | Protected | None | UserResponse | 200, 401, 404, 405 | Get user by ID | Profile retrieval test |
| `/users/{id}` | PUT | Protected | UserUpdateRequest | UserResponse | 200, 401, 403, 405, 409, 422 | Update user details | Profile update test |
| `/users/{id}` | PATCH | Protected | UserUpdateRequest | UserResponse | 200, 401, 403, 405, 409, 422 | Partial update user | Patch contract test |
| `/users/{id}` | DELETE | Protected | None | Empty (204) | 204, 401, 403, 404, 405, 409 | Delete user (admin only!) | Verified: 403 for standard users |
| `/users/change-password` | POST | Protected | PasswordChangeRequest | MessageResponse | 200, 401 | Update user password | Password management test |
| `/users/forgot-password` | POST | Public | EmailRequest | MessageResponse | 200, 400, 401, 403 | Request password reset token | Password recovery test |
| `/payment/check` | POST | Public | PaymentCheckRequest | MessageResponse | 200, 400, 422 | Validate payment method details | Checkout pre-validation step |
| `/invoices` | GET | Protected | None | PaginatedInvoiceResponse | 200, 401, 404, 405 | Get invoices for auth customer | Order history validation |
| `/invoices` | POST | Protected | InvoiceRequest | InvoiceResponse | 200, 401, 404, 405, 422 | Place order as auth customer | Complete checkout verification |
| `/invoices/guest` | POST | Public | GuestInvoiceRequest | InvoiceResponse | 201, 422 | Place order as guest | End-to-end guest checkout test |
| `/invoices/search` | GET | Protected | None | PaginatedInvoiceResponse | 200, 401, 404, 405 | Search invoices | Invoice query verification |
| `/invoices/{id}` | GET | Protected | None | InvoiceResponse | 200, 401, 404, 405 | Get specific invoice details | Order detail verification |
| `/invoices/{id}` | PUT | Protected | InvoiceRequest | InvoiceResponse | 200, 401, 404, 405, 422 | Update invoice (admin) | Admin order management |
| `/invoices/{id}` | PATCH | Protected | InvoiceRequest | InvoiceResponse | 200, 401, 404, 405, 422 | Partial update invoice | Admin patch test |
| `/invoices/{id}/status` | PUT | Protected | StatusUpdateRequest | InvoiceResponse | 200, 401, 404, 405, 422 | Update order fulfillment status | Status transition test |
| `/invoices/{num}/download-pdf` | GET | Protected | None | Binary (application/pdf) | 200, 401, 404, 405 | Download invoice PDF file | Python PDF verification utility |
| `/invoices/{num}/download-pdf-status` | GET | Protected | None | StatusResponse (`INITIATED`/`COMPLETED`) | 200, 400, 401, 404, 405 | Poll PDF generation readiness | Async synchronization gate |
| `/postcode-lookup` | GET | Public | None | PostcodeDetails | 200, 422, 502 | Auto-resolve address from postcode | Checkout address auto-fill test |
| `/favorites` | GET | Protected | None | Array[FavoriteResponse] | 200, 401, 404, 405 | Get user wishlist/favorites | Favorites validation |
| `/favorites` | POST | Protected | FavoriteRequest (`product_id`) | FavoriteResponse | 200, 401, 404, 405, 409, 422 | Add item to favorites | Wishlist addition test |
| `/favorites/{id}` | GET | Protected | None | FavoriteResponse | 200, 401, 404, 405 | Get single favorite | Wishlist contract test |
| `/favorites/{id}` | DELETE | Protected | None | Empty (204) | 204, 401, 404, 405, 409, 422 | Remove item from favorites | Wishlist removal test |
| `/reports/average-sales-per-month` | GET | Protected | None | ReportData | 200, 401, 404 | Monthly sales analytics (admin) | Reporting contract test |
| `/reports/average-sales-per-week` | GET | Protected | None | ReportData | 200, 401, 404 | Weekly sales analytics (admin) | Reporting contract test |
| `/reports/customers-by-country` | GET | Protected | None | ReportData | 200, 401, 404 | Geographic user metrics | Reporting contract test |
| `/reports/top10-best-selling-categories` | GET | Protected | None | ReportData | 200, 401, 404 | Top categories report | Reporting contract test |
| `/reports/top10-purchased-products` | GET | Protected | None | ReportData | 200, 401, 404 | Best-selling products report | Reporting contract test |
| `/reports/total-sales-of-years` | GET | Protected | None | ReportData | 200, 401, 404 | Multi-year revenue metrics | Reporting contract test |
| `/reports/total-sales-per-country` | GET | Protected | None | ReportData | 200, 401, 404 | Country revenue metrics | Reporting contract test |
| `/messages` | GET | Protected | None | PaginatedMessages | 200, 401, 404, 405 | Get user messages/inquiries | Contact messaging test |
| `/messages` | POST | Public | MessageRequest | MessageResponse | 200, 404, 405, 422 | Submit contact form inquiry | Contact form submission |
| `/messages/{id}` | GET | Protected | None | MessageResponse | 200, 401, 404, 405 | View inquiry conversation | Message detail test |
| `/messages/{id}/reply` | POST | Protected | ReplyRequest | MessageResponse | 200, 401, 404, 405, 422 | Reply to inquiry | Two-way messaging test |
| `/messages/{id}/status` | PUT | Protected | StatusRequest | MessageResponse | 200, 401, 404, 405, 422 | Update inquiry status | Inquiry workflow test |
| `/totp/setup` | POST | Protected | None | TotpSecretResponse | 200, 400 | Generate 2FA secret & QR code | 2FA security contract test |
| `/totp/verify` | POST | Protected | TotpVerifyRequest | MessageResponse | 200, 400 | Verify and enable 2FA | 2FA verification test |
| `/sales-stream` | GET | Public | None | Server-Sent Events | 200 | Live order event stream | SSE streaming test |
| `/images` | GET | Public | None | Array[ImageResponse] | 200, 404, 405 | Retrieve media asset catalog | Asset integrity test |

---

## 4. Application Limitations & Architectural Quirks

Our empirical probing revealed key operational characteristics that must directly shape our test automation architecture:

1. **Short-Lived JWT Tokens (`expires_in: 300` seconds):**
   - The token returned by `POST /users/login` expires in exactly **5 minutes**.
   - *Impact on Automation:* Long-running test runs or shared static tokens across multiple tests will fail due to expiration. Authentication fixtures must acquire fresh tokens per test or manage automatic renewal via `GET /users/refresh`.

2. **HTTP Cache-Control Headers on Catalog Endpoints:**
   - `GET /products` returns `cache-control: max-age=120, public`.
   - *Impact on Automation:* Tests that alter product state or inventory must not expect instant changes reflected in default cached GET responses without cache-busting query params or direct resource lookup.

3. **Strict Address Verification Rule (`AddressMatchesCountry`):**
   - Checkout requires street, city, country, and postal code. If `billing_postal_code` is provided, backend executes `AddressMatchesCountry` validation against the country. If city or postal format mismatches, the request is rejected with HTTP 422.
   - *Impact on Automation:* Test data factories must use authentic address pairs (e.g., Country `NL`, Postal Code `1011AB`, City `Stroe`, State `Groningen` verified via `GET /postcode-lookup`).

4. **Compromised Password Filter on User Registration:**
   - Registration enforces Laravel's `Uncompromised` password rule. Common passwords like `TestPassword123!` or dictionary words trigger HTTP 422: `"The given password has appeared in a data leak. Please choose a different password."`
   - *Impact on Automation:* Password generation in test factories must produce cryptographically random, high-entropy passwords (e.g., `Tr00lSh0p!9xQ#2026kLm`).

5. **Asynchronous PDF Generation Lifecycle:**
   - Freshly generated invoices start with PDF status `INITIATED`. Calling `GET /invoices/{invoice_number}/download-pdf` immediately returns `404 {"message":"Document not created. Try again later."}`.
   - Calling `GET /invoices/{invoice_number}/download-pdf-status` returns `{"status":"INITIATED"}` or `{"status":"COMPLETED"}`.
   - *Impact on Automation:* Tests validating PDF downloads must poll `download-pdf-status` deterministically until `COMPLETED` before attempting binary download, or test against settled seeded invoices (`INV-20260000038`).

6. **Single Item Constraint for "Thor Hammer":**
   - Attempting to add more than 1 Thor Hammer to a cart triggers an intentional business constraint error.

---

## 5. Environment Constraints & Permissions Assessment

### 5.1 Shared Hosted Environment
- The primary target (`https://practicesoftwaretesting.com`) is a publicly hosted multi-tenant demonstration environment shared with global automation learners and engineers.
- It is periodically reset, but data modifications made during test runs immediately impact the shared database.

### 5.2 Permission Boundaries

| Operation Type | Status | Evidence / Analysis | Automation Policy |
|---|---|---|---|
| **Browsing & Discovery** | Fully Permitted | Read-only operations on products, brands, categories. | Unlimited safe execution. |
| **Cart Operations** | Fully Permitted | Isolated cart creation (`POST /carts`) and deletion (`DELETE /carts/{id}`). | Create unique carts; delete in teardown (`204 No Content`). |
| **Guest Checkout** | Fully Permitted | Creates guest invoice without altering shared user accounts. | Safe for end-to-end checkout validation. |
| **User Registration** | Permitted with Caution | `POST /users/register` creates permanent user records. Regular users cannot delete themselves (`DELETE /users/{userId}` returns `403 Forbidden`). | Keep volume strictly conservative; generate uniquely timestamped emails. |
| **Shared Demo Logins** | Permitted for Read-Only Flows | Pre-seeded accounts (`customer@practicesoftwaretesting.com`, `admin@practicesoftwaretesting.com`). | Safe for non-destructive session testing. **Never change shared account passwords in CI.** |
| **Destructive Admin Deletions** | **Prohibited** | `DELETE /products/{id}`, `DELETE /categories/{id}`, `DELETE /brands/{id}`. | **Excluded from automated execution.** |
| **Stress / Load Testing** | **Prohibited** | Shared public cloud infrastructure (Cloudflare protected). | Strictly excluded. Keep concurrency <= 4 workers. |

### 5.3 Licensing Assessment
The upstream source code (`testsmith-io/practice-software-testing`) is licensed under proprietary non-commercial terms:
> *"Permission is granted to view, copy, and run this software for private, internal, and non-commercial purposes only... You may not use this software for any commercial purpose, host or publish public copies, or provide services to third parties."*

**Implication:** Our test automation engineering framework will test against the authorized hosted instance via clean black-box HTTP and browser interactions, without redistributing or illegally rehosting the proprietary backend.

---

## 6. Automation Feasibility Assessment

| Area | Feasibility Score | Key Rationale & Supporting Evidence |
|---|:---:|---|
| **UI Automation (Playwright)** | **100%** | Exceptional testability. The application is built with explicit `data-test` attributes across navigation, catalog grids, filter accordions, form controls, error alerts, and checkout buttons. Web-first assertions can reliably synchronize with Angular state. |
| **API Contract Automation** | **100%** | Comprehensive OpenAPI 3.2.0 spec covering 81 operations. Deterministic status codes (200, 201, 204, 401, 403, 404, 422). Request/response bodies match documented JSON schemas. |
| **API-Assisted Test Setup** | **100%** | Playwright `request` context can rapidly initialize carts, seed cart items, obtain JWT auth tokens, and bypass lengthy UI flows when setting up preconditions. |
| **Cross-Layer UI/API Consistency** | **100%** | Shopping cart totals, customer profile updates, and checkout invoices can be cross-verified between the DOM state and underlying REST payload. |
| **Python PDF Validation** | **100%** | Verified `GET /invoices/{num}/download-pdf` delivers genuine `%PDF-1.7` binary documents with readable text tables, extractable invoice numbers, and line items. |
| **Parallel Execution Safety** | **95%** | Highly feasible when tests create dedicated carts and unique customer identities. Shared pre-seeded customer accounts must not mutate global state concurrently. |

---

## 7. Risks and Assumptions

### Risks
1. **Shared Environment Flakiness:** Because the database is public, third-party users might exhaust stock of popular items (e.g., Thor Hammer or Pliers).
   *Mitigation:* Test data factories should dynamically query `GET /products` to select in-stock products rather than hardcoding static product IDs.
2. **5-Minute JWT Token Expiration:** Long test runs could encounter unexpected 401 Unauthorized errors if tokens are cached statically across multiple tests.
   *Mitigation:* Use test-scoped auth fixtures that obtain fresh tokens per test, with explicit session isolation.
3. **Async PDF Generation Latency:** Polling `download-pdf-status` might take several seconds depending on server load.
   *Mitigation:* Implement deterministic polling with backoff in the PDF retrieval helper; fallback to testing settled pre-seeded invoices for smoke runs.
4. **Cloudflare Rate Limiting:** High-frequency parallel test bursts could trigger 429 Too Many Requests or Cloudflare bot challenges.
   *Mitigation:* Limit CI concurrency to 2-4 workers; include appropriate `User-Agent` headers.

### Assumptions
- The hosted demonstration environment remains online and accessible at `https://practicesoftwaretesting.com/`.
- Seeded customer accounts (`customer@practicesoftwaretesting.com` / `welcome01`) remain active and reset periodically by the maintainer.
- Cash-on-delivery (`cash-on-delivery`) remains available as a non-credit card payment method requiring zero third-party gateway interactions.

---

## 8. Features Excluded from Automation

To maintain senior-level engineering ethics and respect shared environment boundaries, the following are deliberately excluded from continuous automation:
1. **Destructive Administrative Deletions:** Deleting seeded products, categories, or brands via API (`DELETE /products/{id}`, `DELETE /categories/{id}`).
2. **Modifying Shared User Passwords:** Changing the password of `customer@practicesoftwaretesting.com` or `admin@practicesoftwaretesting.com`.
3. **Volumetric/Load Testing:** Sending thousands of concurrent API requests.
4. **Live Credit Card Processing:** Fake card transactions through third-party gateways (in-app validation only).
5. **Admin User Bulk Deletions:** Attempting to purge the user table.

---

## 9. Recommended Testing Scope

We propose a robust, risk-based testing suite structured across three execution layers:

```
┌────────────────────────────────────────────────────────┐
│               End-to-End Customer Journeys             │
│   (UI: Search -> Add to Cart -> Checkout -> Invoice)   │
├────────────────────────────────────────────────────────┤
│          Cross-Layer UI/API Consistency Tests          │
│   (API Setup -> UI Action -> API Assertion & Teardown) │
├────────────────────────────────────────────────────────┤
│        Focused UI Tests       │    API Contract Tests  │
│   - Product Discovery         │    - Auth Contracts    │
│   - Cart Management           │    - Cart Lifecycle    │
│   - Authentication Flows      │    - Invoice Search    │
│   - Checkout Wizard           │    - Error Validation  │
└───────────────────────────────┴────────────────────────┘
```

### Proposed Test Modules:
1. **Smoke Suite (P0):**
   - Application health check (`GET /status`).
   - Catalog loading and product card rendering.
   - Authentication flow (valid login and invalid password).
   - Fast cart addition and checkout navigation.
2. **Product Discovery & Search (P1):**
   - Keyword search (`q=pliers`) matching results.
   - Non-existent search producing empty state.
   - Price and Name sorting verification.
   - Category filtering navigation.
3. **Cart Operations & Isolation (P0/P1):**
   - Add single and multiple items to cart.
   - Update quantity and verify recalculation.
   - Remove item from cart.
   - Verify cart isolation across distinct browser contexts.
   - Automated cart teardown via API (`DELETE /carts/{id}`).
4. **Checkout & Order Placement (P0):**
   - Guest checkout with cash-on-delivery.
   - Authenticated customer checkout.
   - Field validation for required billing inputs.
   - Order confirmation and invoice number verification.
5. **Invoices & Account Management (P1):**
   - Customer invoice history list retrieval.
   - Invoice detail inspection.
   - Asynchronous PDF status check and binary download.
   - Profile information consistency.
6. **API Contract & Edge Cases (P0/P1):**
   - Unauthorized access to protected endpoints (`GET /invoices`, `GET /users/me`).
   - Invalid payload rejection (HTTP 422) with validation error schemas.
   - Thor Hammer single-item constraint enforcement.
7. **Python PDF Validation Tool:**
   - Independent verification of downloaded invoice PDF text, metadata, invoice number, and byte integrity.

---

## 10. Phase 0 Exit Criteria Verification

- [x] Live application accessibility confirmed (HTTP 200, Angular 20 SPA).
- [x] Live API status endpoint confirmed (`5.0 production`).
- [x] OpenAPI 3.2.0 specification fully inspected (57 paths, 81 operations cataloged).
- [x] Authentication mechanism validated (JWT Bearer, 300s expiry).
- [x] Guest checkout flow validated via live API probe (HTTP 201 Created).
- [x] Cart creation and public deletion validated (`POST /carts` 201, `DELETE /carts` 204).
- [x] Invoice PDF retrieval validated (`application/pdf` binary stream verified).
- [x] Address validation rules (`AddressMatchesCountry`) analyzed and documented.
- [x] Password leak prevention filter identified and accounted for.
- [x] Legal permissions and shared environment constraints documented.
- [x] Automation feasibility confirmed across UI, API, and Python layers.

**Phase 0 Status: COMPLETE.** Ready for Phase 1 (Test Strategy and Architecture Proposal).
