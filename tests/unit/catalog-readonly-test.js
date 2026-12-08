import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';
import { normalizeProduct } from 'frontend-reto3/utils/catalog-product';

const real = { base: 'http://127.0.0.1:3000/api/', fixtures: false };

module('Phase 4A read-only catalog', function (hooks) {
  setupTest(hooks);

  test('real mode allows precisely four anonymous local GET routes', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = () => real;
    api.transport = (url, options) => {
      assert.strictEqual(options.method, 'GET');
      assert.false(options.headers.has('Authorization'));
      assert.strictEqual(options.credentials, 'omit');
      assert.step(url.pathname);
      return Response.json({ ok: true });
    };
    const routes = [
      '/health',
      '/catalogos',
      '/productos',
      '/promociones/vigentes',
    ];
    for (const path of routes) await api.request(path);
    for (const [path, options] of [
      ['/auth/me'],
      ['/productos/1'],
      ['/productos', { token: 'fake' }],
      ['/productos', { query: { page: 1 } }],
      ['/productos', { method: 'POST' }],
    ]) {
      await assert.rejects(
        api.request(path, options),
        (error) => error.kind === 'configuration',
      );
    }
    api.configuration = () => ({
      ...real,
      base: 'https://untrusted.example.invalid/api/',
    });
    await assert.rejects(
      api.request('/health'),
      (error) => error.kind === 'configuration',
    );
    assert.verifySteps(routes.map((path) => '/api' + path));
  });

  test('real mode ignores an existing fixture session without erasing it', async function (assert) {
    const api = this.owner.lookup('service:api');
    const session = this.owner.lookup('service:session');
    api.configuration = () => real;
    api.transport = () => assert.step('network');
    window.sessionStorage.setItem('brasa_token', 'fixture-stale');
    try {
      assert.strictEqual(await session.restore(), null);
      assert.false(session.active);
      assert.strictEqual(
        window.sessionStorage.getItem('brasa_token'),
        'fixture-stale',
      );
      assert.verifySteps([]);
    } finally {
      window.sessionStorage.removeItem('brasa_token');
    }
  });

  test('orders real categories and recovers after an isolated failure', async function (assert) {
    const catalog = this.owner.lookup('service:catalog');
    catalog.api.transport = () => Promise.reject(new Error('offline'));
    await catalog.load();
    assert.strictEqual(catalog.state, 'error');
    catalog.api.transport = (url) => {
      if (url.pathname.endsWith('/catalogos'))
        return Response.json({
          categorias: [
            { activa: true, categoria_id: 1, nombre: 'Segunda', orden: 20 },
            { activa: true, categoria_id: 3, nombre: 'Primera', orden: 10 },
          ],
          impuestos: [],
          zonas: [],
        });
      return Response.json([]);
    };
    await catalog.load();
    assert.strictEqual(catalog.state, 'ready');
    assert.strictEqual(catalog.error, null);
    assert.deepEqual(
      catalog.categories.map((category) => category.categoria_id),
      [3, 1],
    );
  });

  test('maps verified product photos and preserves nulls and the availability rule', function (assert) {
    const row = {
      producto_id: 9,
      nombre: 'La Urbana',
      slug: 'la-urbana',
      precio: '7.50',
      activo: true,
      disponible_web: true,
      stock: 0,
      almacenable: false,
    };
    assert.strictEqual(normalizeProduct(row).image, null);
    assert.true(normalizeProduct(row).available);
    assert.strictEqual(
      normalizeProduct({
        ...row,
        imagen_url: 'https://images.unsplash.com/photo',
      }).image,
      '/images/la-urbana.jpg',
    );
    assert.false(normalizeProduct({ ...row, almacenable: true }).available);
    assert.strictEqual(normalizeProduct(row).cents, 750);
  });
});
