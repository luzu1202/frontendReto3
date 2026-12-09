import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';
import {
  filterProducts,
  normalizeProduct,
} from 'frontend-reto3/utils/catalog-product';

const key = 'brasa_cart_v1';

module('Catalog and cart', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(function () {
    window.localStorage.removeItem(key);
    this.catalog = this.owner.lookup('service:catalog');
  });
  hooks.afterEach(() => window.localStorage.removeItem(key));

  test('loads public contracts with fixtures and never invokes fetch', async function (assert) {
    const initialFetch = window.fetch;
    window.fetch = () => {
      assert.step('network');
      throw new Error('Unexpected network');
    };
    try {
      await this.catalog.load();
      assert.strictEqual(this.catalog.state, 'ready');
      assert.true(
        this.catalog.categories.some((category) => category.slug === 'bebidas'),
      );
      assert.true(this.catalog.products.some((product) => product.isCombo));
      const offer = this.catalog.promotions[0];
      assert.deepEqual(Object.keys(offer).sort(), [
        'categoria_id',
        'codigo',
        'monto_minimo',
        'nombre',
        'producto_id',
        'promocion_id',
        'tipo',
        'valor',
      ]);
      assert.strictEqual(offer.tipo, 'PORCENTAJE');
      assert.verifySteps([]);
    } finally {
      window.fetch = initialFetch;
    }
  });

  test('filters categories and treats search case and accents consistently', async function (assert) {
    await this.catalog.load();
    const drinks = this.catalog.categories.find(
      (category) => category.slug === 'bebidas',
    );
    const hits = filterProducts(
      this.catalog.products,
      String(drinks.categoria_id),
      'TE FRIO',
    );
    assert.deepEqual(
      hits.map((product) => product.name),
      ['Té frío'],
    );
    assert.deepEqual(
      filterProducts(
        this.catalog.products,
        String(drinks.categoria_id),
        'La Urbana',
      ),
      [],
    );
  });

  test('accepts an empty menu and reports errors without inventing rows', async function (assert) {
    this.catalog.api.transport = (url) =>
      Response.json(
        url.pathname.endsWith('/catalogos')
          ? { categorias: [], impuestos: [], zonas: [] }
          : [],
      );
    await this.catalog.load();
    assert.strictEqual(this.catalog.state, 'ready');
    assert.deepEqual(this.catalog.products, []);
    this.catalog.api.transport = () =>
      Response.json({ error: 'Fuera de servicio' }, { status: 500 });
    await this.catalog.load();
    assert.strictEqual(this.catalog.state, 'error');
    assert.strictEqual(this.catalog.error.status, 500);
  });

  test('uses cents, updates and removes lines, and caps quantities at 99', async function (assert) {
    await this.catalog.load();
    const cart = this.owner.lookup('service:cart');
    const [first, second] = this.catalog.products;
    assert.true(cart.add(first.id));
    assert.true(cart.add(first.id));
    assert.true(cart.add(second.id));
    assert.strictEqual(cart.count, 3);
    assert.strictEqual(cart.subtotal, 2 * first.cents + second.cents);
    assert.false(cart.setQuantity(first.id, 1.25));
    assert.true(cart.setQuantity(first.id, 102));
    assert.strictEqual(cart.lines[0].quantity, 99);
    assert.true(cart.setQuantity(first.id, 0));
    assert.strictEqual(cart.count, 1);
    assert.true(cart.remove(second.id));
    assert.strictEqual(cart.subtotal, 0);
  });

  test('restores IDs and quantities, ignores stored price and replaces it with the catalog price', async function (assert) {
    await this.catalog.load();
    const [product] = this.catalog.products;
    window.localStorage.setItem(
      key,
      JSON.stringify([{ id: product.id, quantity: 2, cents: 1 }]),
    );
    const cart = this.owner.lookup('service:cart');
    assert.strictEqual(cart.subtotal, product.cents * 2);
    assert.true(cart.add(product.id));
    assert.deepEqual(JSON.parse(window.localStorage.getItem(key)), [
      { id: product.id, quantity: 3 },
    ]);
    cart.clear();
    assert.deepEqual(JSON.parse(window.localStorage.getItem(key)), []);
  });

  test('rejects corrupted local data and filters malformed cart entries', function (assert) {
    const factory = this.owner.factoryFor('service:cart');
    window.localStorage.setItem(key, '{corrupt');
    const corrupt = factory.create();
    assert.strictEqual(corrupt.count, 0);
    corrupt.destroy();
    window.localStorage.setItem(
      key,
      JSON.stringify([
        null,
        { id: '1', quantity: 1 },
        { id: 5, quantity: -1 },
        { id: 9, quantity: 1.5 },
        { id: 10, quantity: 130 },
      ]),
    );
    const restored = factory.create();
    assert.deepEqual(restored.entries, [{ id: 10, quantity: 99 }]);
    restored.destroy();
  });

  test('keeps vanished or sold-out rows removable and omits them from the provisional total', async function (assert) {
    await this.catalog.load();
    const cart = this.owner.lookup('service:cart');
    const [product] = this.catalog.products;
    const soldOut = this.catalog.products.find((item) => !item.available);
    assert.false(cart.add(soldOut.id));
    assert.true(cart.add(product.id));
    this.catalog.products = this.catalog.products.filter(
      (item) => item.id !== product.id,
    );
    assert.false(cart.lines[0].available);
    assert.strictEqual(cart.subtotal, 0);
    assert.false(cart.setQuantity(product.id, 2));
    assert.true(cart.remove(product.id));
    assert.strictEqual(cart.count, 0);
  });

  test('treats non-stored items separately and rejects unapproved image origins', function (assert) {
    const product = {
      producto_id: 42,
      nombre: 'Demo',
      precio: '1.50',
      activo: true,
      disponible_web: true,
      stock: 0,
      imagen_url: 'https://example.invalid/image.jpg',
    };
    assert.true(normalizeProduct(product).available);
    assert.false(normalizeProduct({ ...product, almacenable: true }).available);
    assert.strictEqual(normalizeProduct(product).image, null);
    assert.strictEqual(
      normalizeProduct({ ...product, disponible_web: false }),
      null,
    );
  });
  test('maps approved legacy product photos and rejects unsafe paths', function (assert) {
    const product = {
      producto_id: 42,
      nombre: 'Demo',
      precio: '1.50',
      activo: true,
      disponible_web: true,
    };
    for (const file of [
      'pie.jpg',
      'galleta.jpg',
      'agua.jpg',
      'te.jpg',
      'limonada.webp',
    ]) {
      for (const suffix of ['', '?v=2']) {
        assert.strictEqual(
          normalizeProduct({
            ...product,
            imagen_url: 'assets/img/productos/' + file + suffix,
          }).image,
          '/images/' + file,
        );
      }
    }
    for (const value of [
      null,
      'assets/img/productos/../pie.jpg',
      'assets/img/productos/unknown.jpg',
      'assets/img/productos/pie.jpg?redirect=https://example.invalid',
      '//example.invalid/pie.jpg',
    ]) {
      assert.strictEqual(
        normalizeProduct({ ...product, imagen_url: value }).image,
        null,
      );
    }
  });
});
