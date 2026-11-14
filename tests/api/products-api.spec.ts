import { test, expect } from '@fixtures/test.fixture';

test.describe('Products API Contract Suite @api', () => {

  test('API-001: GET /products returns paginated schema conforming to OpenAPI contract', async ({
    productApiService
  }) => {
    const response = await productApiService.getProducts({ page: 1 });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('current_page');
    expect(body).toHaveProperty('data');
    expect(body).toHaveProperty('total');
    expect(body).toHaveProperty('per_page');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    // Validate individual product schema contract
    const sampleProduct = body.data[0];
    expect(sampleProduct).toHaveProperty('id');
    expect(sampleProduct).toHaveProperty('name');
    expect(sampleProduct).toHaveProperty('price');
    expect(typeof sampleProduct.price).toBe('number');
    expect(sampleProduct).toHaveProperty('in_stock');
    expect(typeof sampleProduct.in_stock).toBe('boolean');
  });

  test('API-002: GET /products/search returns query-filtered products', async ({
    productApiService
  }) => {
    const query = 'Pliers';
    const response = await productApiService.searchProducts(query);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    for (const item of body.data) {
      expect(item.name.toLowerCase()).toContain(query.toLowerCase());
    }
  });

  test('API-003: GET /products/{id} returns single product or 404 for invalid ID', async ({
    productApiService
  }) => {
    // 1. Fetch valid product
    const knownProduct = await productApiService.getFirstInStockProduct();
    const successResp = await productApiService.getProductById(knownProduct.id);
    expect(successResp.status()).toBe(200);

    const productData = await successResp.json();
    expect(productData.id).toBe(knownProduct.id);
    expect(productData.name).toBe(knownProduct.name);
    expect(productData.price).toBe(knownProduct.price);

    // 2. Fetch invalid product ID
    const notFoundResp = await productApiService.getProductById('01NONEXISTENTID999999999999');
    expect(notFoundResp.status()).toBe(404);
  });

  test('API-004: GET /categories and GET /brands return valid taxonomy lists', async ({
    productApiService
  }) => {
    const catResp = await productApiService.getCategories();
    expect(catResp.status()).toBe(200);
    const categories = await catResp.json();
    expect(Array.isArray(categories)).toBe(true);
    expect(categories.length).toBeGreaterThan(0);
    expect(categories[0]).toHaveProperty('id');
    expect(categories[0]).toHaveProperty('name');
    expect(categories[0]).toHaveProperty('slug');

    const brandResp = await productApiService.getBrands();
    expect(brandResp.status()).toBe(200);
    const brands = await brandResp.json();
    expect(Array.isArray(brands)).toBe(true);
    expect(brands.length).toBeGreaterThan(0);
    expect(brands[0]).toHaveProperty('id');
    expect(brands[0]).toHaveProperty('name');
    expect(brands[0]).toHaveProperty('slug');
  });
});
