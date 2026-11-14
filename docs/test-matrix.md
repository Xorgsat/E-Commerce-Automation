# Toolshop — Comprehensive Test Traceability Matrix

**Document Status:** Approved Matrix  
**Version:** 1.0.0  
**Target Application:** Practice Software Testing (Toolshop v5.0)  
**Execution Layers:** UI (Playwright E2E), API (Playwright RequestContext), Integration (Cross-Layer), Python (PDF Verification)  

---

## 1. Matrix Overview & Priority Definitions

This matrix defines the end-to-end testing scope for Toolshop v5.0. Every scenario is assigned a unique identifier, business priority, execution layer, explicit preconditions, test data requirements, and deterministic expected outcomes.

### Priority Classifications
- **P0 (Critical / Blocker):** Core customer purchasing paths, authentication, cart checkout, and primary API contracts. Failure directly blocks customer transactions.
- **P1 (High / Major):** Search, filtering, secondary validations, sorting, account management, invoices, and error reporting. Failure degrades customer experience or reporting.
- **P2 (Medium / Normal):** Edge cases, pagination boundaries, optional filters, multi-page comparisons.

---

## 2. Product Discovery & Catalog (PRD)

| Scenario ID | Priority | Layer | Title | Preconditions | Test Data & Interactions | Expected Deterministic Outcome |
|---|:---:|:---:|---|---|---|---|
| **PRD-001** | P0 | UI | Load product catalogue | Application accessible | Navigate to `/` | Catalog grid renders 9 product cards. Each card displays title (`data-test="product-name"`), valid price (`data-test="product-price"`), and image. |
| **PRD-002** | P0 | UI | Open product details | In-stock product exists | Click product card with ID `01M7CDPY8W9X8S9CT20HTTF09W` | URL updates to `/product/:id`. Product title, price, description, quantity selector (`data-test="quantity"`), and Add to Cart button are visible and enabled. |
| **PRD-003** | P1 | UI | Search for existing product | Products seeded | Fill `data-test="search-query"` with `pliers`, click `data-test="search-submit"` | Catalog displays 4 search results matching `pliers` in name/description. Total count badge matches result count. |
| **PRD-004** | P1 | UI | Search for non-existent product | Catalog loaded | Fill `data-test="search-query"` with `xyznonexistentterm999`, submit | Catalog displays zero product cards and shows `data-test="no-results"` container with friendly user message. |
| **PRD-005** | P1 | UI | Filter by category | Categories active | Click checkbox for category `Hand Tools` (`data-test="category-..."`) | Product list updates asynchronously to display only products belonging to selected category. Page does not perform full browser reload. |
| **PRD-006** | P1 | UI | Filter by brand | Brands active | Check `ForgeFlex Tools` brand checkbox (`data-test="brand-..."`) | Product cards reflect only products manufactured by ForgeFlex Tools. |
| **PRD-007** | P1 | UI | Sort products by Name and Price | Catalog loaded | Select `Name (A - Z)`, then `Price (High - Low)` from `data-test="sort"` | Products rearrange in strict alphabetical ascending order (`Adjustable Wrench` first), then descending numerical price (`Workbench` first). |
| **PRD-008** | P2 | UI | Validate pagination | >9 products exist | Scroll to bottom pagination bar, click page `2` | Active page indicator highlights page 2. Products 10–18 are rendered. Scroll position is maintained cleanly. |
| **PRD-009** | P1 | Cross | Validate product info between UI and API | Target product ID known | Fetch `GET /products/{id}` via API; navigate to `/product/{id}` in UI | UI title, price, stock status, and specifications match API payload down to cent precision. |

---

## 3. Customer Authentication & Session Management (AUTH)

| Scenario ID | Priority | Layer | Title | Preconditions | Test Data & Interactions | Expected Deterministic Outcome |
|---|:---:|:---:|---|---|---|---|
| **AUTH-001** | P0 | UI | Valid customer login | Seeded account exists | Navigate to `/auth/login`, enter `customer@practicesoftwaretesting.com` / `welcome01`, submit | Redirects to `/account`. Header displays `data-test="nav-menu"` with customer name. `localStorage` contains valid `auth-token`. |
| **AUTH-002** | P0 | UI | Login with invalid password | Valid email known | Enter `customer@practicesoftwaretesting.com` with `InvalidPass999!`, submit | Form remains on `/auth/login`. Alert `data-test="login-error"` displays: `"Invalid email or password"`. No token in `localStorage`. |
| **AUTH-003** | P1 | UI | Login with malformed email | None | Enter `notanemail`, blur input | Input triggers `is-invalid` class. Inline error `data-test="email-error"` indicates invalid email format. Submit button is disabled or blocked. |
| **AUTH-004** | P1 | UI | Login with missing credentials | None | Leave email and password empty, click `data-test="login-submit"` | Client-side validation triggers. `data-test="email-error"` and `data-test="password-error"` display required field warnings. |
| **AUTH-005** | P0 | UI | Customer logout | Customer logged in | Click `data-test="nav-menu"` dropdown, click `data-test="nav-sign-out"` | Session is terminated. User redirected to `/auth/login` or `/`. `localStorage['auth-token']` is cleared. Header reverts to `data-test="nav-sign-in"`. |
| **AUTH-006** | P0 | API | Access protected API without token | Protected endpoint | Send `GET /users/me` with no `Authorization` header | API immediately returns HTTP 401 Unauthorized with `{"message":"Unauthorized"}`. |
| **AUTH-007** | P0 | API | Access protected API with valid token | Valid credentials | Authenticate via `POST /users/login`, send `GET /users/me` with Bearer token | API returns HTTP 200 OK with authenticated user profile (`id`, `first_name`, `last_name`, `email`). |
| **AUTH-008** | P1 | Cross | Validate current user info consistency | Auth customer session | Fetch `GET /users/me` via API; inspect `/account/profile` in UI | First name, last name, email, and address in UI match API response exactly. |
| **AUTH-009** | P1 | UI | Validate session isolation across browser contexts | Context A & Context B | Login as Customer in Context A; open Context B (incognito) | Context A remains authenticated. Context B remains unauthenticated guest. Actions in Context A do not leak into Context B. |
| **AUTH-010** | P2 | API | Validate token refresh endpoint | Active JWT token | Send `GET /users/refresh` with existing valid token | API returns HTTP 200 OK with new JWT `access_token` and resets `expires_in: 300`. |

---

## 4. Shopping Cart Operations (CART)

| Scenario ID | Priority | Layer | Title | Preconditions | Test Data & Interactions | Expected Deterministic Outcome |
|---|:---:|:---:|---|---|---|---|
| **CART-001** | P0 | UI | Add a single product to cart | In-stock product | Open product detail page, click `data-test="add-to-cart"` | Toast notification confirms item added. Header badge `data-test="cart-quantity"` increments to `1`. `sessionStorage['cart_id']` is populated. |
| **CART-002** | P0 | UI | Add multiple distinct products | Multiple products | Add Product A (qty 1), navigate to Product B, add (qty 2) | Header badge updates to `3`. Navigating to `/checkout` displays both items with accurate individual line totals. |
| **CART-003** | P0 | UI | Update line item quantity in cart | Cart contains item | Navigate to cart, change quantity input from `1` to `3` | Cart subtotal and total recalculate automatically. Header quantity badge updates to `3`. |
| **CART-004** | P1 | UI | Remove product from cart | Cart contains items | Click delete/remove icon on line item in cart | Line item is removed from table. Cart totals recalculate. If last item, empty cart message is displayed. |
| **CART-005** | P0 | UI | Validate cart subtotal calculations | Cart with 2 items | Add Item 1 ($14.15) and Item 2 ($10.00 x 2) | Subtotal equals exactly $34.15 (`data-test="cart-subtotal"`). Line totals match `price * quantity`. |
| **CART-006** | P0 | UI | Validate cart grand total with discounts | Cart populated | Review cart summary | Grand total (`data-test="cart-total"`) reflects `subtotal - discount - eco_discount`. Cent rounding is exact. |
| **CART-007** | P1 | UI | Validate empty cart state | Fresh session | Navigate directly to `/checkout` without items | Checkout wizard renders empty cart notification (`There are no products in your cart`). Proceed button is disabled. |
| **CART-008** | P0 | Cross | Validate cart data through API | Cart created via UI | Read `sessionStorage['cart_id']`, execute `GET /carts/{cart_id}` via API | API cart lines, quantities, and product IDs match DOM table contents perfectly. |
| **CART-009** | P1 | UI | Validate cart persistence across navigation | Cart with items | Add items, navigate Home, browse Categories, return to `/checkout` | Cart contents and quantities remain intact in `sessionStorage`. |
| **CART-010** | P1 | UI | Validate cart isolation between sessions | Context A & Context B | Add items to cart in Context A; open Context B | Context A has items and `cart-quantity` badge > 0. Context B has 0 items and empty cart. Carts do not cross-contaminate. |

---

## 5. Checkout Wizard & Order Placement (CHK)

| Scenario ID | Priority | Layer | Title | Preconditions | Test Data & Interactions | Expected Deterministic Outcome |
|---|:---:|:---:|---|---|---|---|
| **CHK-001** | P0 | UI | Navigate through checkout wizard | Cart has items | Click `data-test="proceed-1"` from cart review | Wizard advances from Step 1 (Cart) to Step 2 (Sign in / Guest). Navigation bar highlights Step 2. |
| **CHK-002** | P0 | UI | Validate required checkout fields | In Step 3 (Address) | Clear address fields, attempt to proceed | Form blocks advancement (`canExitStep3 = false`). Red validation borders and required alerts appear. |
| **CHK-003** | P1 | API | Validate address mismatch rejection | Active cart | Submit `POST /invoices/guest` with country `NL` and mismatched city `London` | Backend validator `AddressMatchesCountry` rejects request with HTTP 422 Unprocessable Entity and descriptive error message. |
| **CHK-004** | P0 | UI | Complete authorized guest checkout | Cart populated | Complete Step 2 via Guest tab (name, email), Step 3 with valid address (`NL` / `1011AB` / `Stroe`), Step 4 with `cash-on-delivery`, click Finish | Order confirmation page renders with message: `"Thanks for your order! Your invoice number is INV-..."`. Cart is emptied. |
| **CHK-005** | P0 | UI | Complete authenticated customer checkout | Customer logged in | Complete checkout wizard using pre-filled customer profile details, select `cash-on-delivery`, finish order | Order confirmed with generated invoice number. Cart is emptied. Order is linked to customer account. |
| **CHK-006** | P0 | UI | Verify checkout summary totals match cart | Step 1 through Step 4 | Inspect order review during wizard | Subtotal, discounts, and total remain identical across all 4 steps without unexpected price drift. |
| **CHK-007** | P0 | Cross | Verify invoice creation in backend | Checkout completed | Capture `invoice_number` from UI confirmation; query `GET /invoices` via API | Newly created invoice exists in backend database with matching total, billing address, and line items. |
| **CHK-008** | P1 | UI | Prevent duplicate order submission | Payment step | Click submit button repeatedly in rapid succession | Button is disabled or debounced upon first click. Only one invoice is created in backend. |

---

## 6. Invoices, Account & PDF Verification (INV / ACC)

| Scenario ID | Priority | Layer | Title | Preconditions | Test Data & Interactions | Expected Deterministic Outcome |
|---|:---:|:---:|---|---|---|---|
| **INV-001** | P1 | UI | Retrieve customer invoices | Customer with orders | Navigate to `/account/invoices` | Table lists all customer orders with invoice number, date, status, and formatted total. |
| **INV-002** | P1 | UI | View invoice details | Customer invoices exist | Click invoice row link (e.g. `INV-20260000038`) | Navigates to `/account/invoices/:id`. Detailed view displays billing address, payment method, line item table, and totals. |
| **INV-003** | P1 | Cross | Validate invoice UI data against API | Invoice details open | Fetch `GET /invoices/{id}` via API; compare with UI elements | UI invoice fields match API JSON attributes exactly (invoice number, subtotal, discount, total, address). |
| **INV-004** | P1 | UI | Download invoice PDF | Settled invoice open | Click `data-test="download-invoice"` | Browser initiates file download. Downloaded file matches filename `invoice_INV-....pdf`, `Content-Type: application/pdf`, size > 5KB. |
| **INV-005** | P1 | Python | Validate downloaded PDF structure & content | PDF downloaded | Pass downloaded PDF path and expected metadata to Python validator CLI | Python script exits with code `0`. Confirms `%PDF-1.7` stream, valid header, presence of invoice number, line items, and correct math. |
| **ACC-001** | P1 | UI | Retrieve and update customer profile | Logged in | Navigate to `/account/profile`, update phone number, save | Success notification appears. Re-navigating to profile displays updated phone number. |
| **ACC-002** | P0 | UI | Validate unauthorized account access | Unauthenticated | Attempt direct navigation to `/account` or `/account/invoices` | `UserAuthGuard` intercepts navigation and redirects to `/auth/login`. Protected page content is not rendered. |
| **ACC-003** | P1 | Cross | Account data consistency check | Customer logged in | Update address via UI; verify `GET /users/me` via API | Backend user record reflects updated address fields accurately. |

---

## 7. API Contract & Edge Case Scenarios (API)

| Scenario ID | Priority | Layer | Title | Method & Endpoint | Payload / Parameters | Expected Deterministic Outcome |
|---|:---:|:---:|---|---|---|---|
| **API-001** | P0 | API | Health check response contract | `GET /status` | None | HTTP 200 OK; response schema matches `{version, environment, app_name}`. |
| **API-002** | P0 | API | Catalog pagination contract | `GET /products?page=1` | Query: `page=1` | HTTP 200 OK; paginated schema with `current_page: 1`, `per_page: 9`, `total: 50`, `data` array of 9 products. |
| **API-003** | P1 | API | Catalog price sorting contract | `GET /products?sort=price,asc` | Query: `sort=price,asc` | HTTP 200 OK; first product has lowest price ($1.80 Washers); subsequent items have `price >= prev_price`. |
| **API-004** | P0 | API | Public cart creation contract | `POST /carts` | Body: `{}` | HTTP 201 Created; response contains `{id: string}` (26-char ULID). |
| **API-005** | P0 | API | Public cart teardown contract | `DELETE /carts/{id}` | Path: `id` | HTTP 204 No Content; subsequent `GET /carts/{id}` returns HTTP 404 Not Found. |
| **API-006** | P1 | API | Thor Hammer business constraint | `POST /carts/{id}` | Product: Thor Hammer, Qty: 2 | HTTP 500 / 422; error message: `"You can only have one Thor Hammer in the cart."` |
| **API-007** | P0 | API | Password breach filter validation | `POST /users/register` | Body with compromised password `Password123!` | HTTP 422 Unprocessable Entity; error: `"The given password has appeared in a data leak."` |
| **API-008** | P0 | API | Valid user registration contract | `POST /users/register` | Unique high-entropy user payload | HTTP 201 Created; response contains registered user profile (without password field). |
| **API-009** | P0 | API | Privileged endpoint protection | `DELETE /users/{userId}` | Bearer token of standard customer | HTTP 403 Forbidden (`{"message":"Forbidden"}`); standard user cannot execute admin deletions. |
| **API-010** | P0 | API | Payment check validation contract | `POST /payment/check` | Method: `cash-on-delivery`, Details: `{}` | HTTP 200 OK; response matches `{"message":"Payment was successful"}`. |
| **API-011** | P1 | API | Postcode lookup resolution contract | `GET /postcode-lookup` | Query: `country=NL&postcode=1011AB` | HTTP 200 OK; returns `{street, house_number, city: "Stroe", state: "Groningen", country: "NL", postcode: "1011AB"}`. |
| **API-012** | P1 | API | Async PDF generation status poll | `GET /invoices/{num}/download-pdf-status` | Path: valid invoice number | HTTP 200 OK; status property is either `INITIATED`, `IN_PROGRESS`, or `COMPLETED`. |

---

## 8. Cross-Layer Integration Scenarios (INT)

| Scenario ID | Priority | Layer | Title | Flow Architecture | Expected Verification |
|---|:---:|:---:|---|---|---|
| **INT-001** | P0 | Cross | API Seed -> UI Detail Verification | Query `GET /products` to find first in-stock product; navigate to `/product/{id}` in browser | UI product title, price, brand name, and stock status correspond 100% with API entity attributes. |
| **INT-002** | P0 | Cross | UI Cart Action -> API State Verification | Add 2 items via UI; retrieve `sessionStorage['cart_id']`; fetch `GET /carts/{id}` via API | API cart response contains exactly 2 cart items with matching product ULIDs and quantities. |
| **INT-003** | P0 | Cross | API Cart Setup -> UI Checkout Flow | Create cart via `POST /carts` and seed items via API; inject `cart_id` into browser; open `/checkout` | UI checkout wizard loads immediately at Step 1 with items pre-populated, bypassing UI catalog navigation. |
| **INT-004** | P0 | Cross | UI Checkout -> Backend Invoice & PDF Status | Complete guest checkout via UI; capture `invoice_number`; poll `GET /invoices/{num}/download-pdf-status` | Backend registers invoice; PDF status transitions to `COMPLETED`; totals match UI receipt to the cent. |
| **INT-005** | P1 | Cross | UI Cart Teardown via API Fixture | UI test adds items to cart; fixture teardown executes `DELETE /carts/{cartId}` via API | Cart is deleted from backend; subsequent browser refresh on `/checkout` displays empty cart notice. |
| **INT-006** | P1 | Cross | Auth Invalidation Cross-Layer Check | User logs out via UI (`data-test="nav-sign-out"`); attempt to use previous token against `GET /users/me` | UI redirects to login; using invalidated token against API or verifying storage ensures session termination. |

---

## 9. Traceability Summary

| Functional Area | Total Scenarios | P0 (Blocker) | P1 (High) | P2 (Medium) | UI Layer | API Layer | Cross Layer | Python Layer |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Product Discovery (PRD)** | 9 | 2 | 6 | 1 | 8 | 0 | 1 | 0 |
| **Authentication (AUTH)** | 10 | 5 | 4 | 1 | 6 | 3 | 1 | 0 |
| **Shopping Cart (CART)** | 10 | 6 | 4 | 0 | 8 | 0 | 2 | 0 |
| **Checkout Wizard (CHK)** | 8 | 6 | 2 | 0 | 6 | 1 | 1 | 0 |
| **Invoices & Account (INV/ACC)**| 8 | 1 | 7 | 0 | 5 | 0 | 2 | 1 |
| **API Contracts (API)** | 12 | 7 | 5 | 0 | 0 | 12 | 0 | 0 |
| **Cross-Layer Integration (INT)**| 6 | 4 | 2 | 0 | 0 | 0 | 6 | 0 |
| **TOTAL** | **63** | **31** | **30** | **2** | **33** | **16** | **13** | **1** |
