import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';
import { jwtExpiresAt } from 'frontend-reto3/services/session';

const development = {
  base: 'http://127.0.0.1:3001/api/',
  fixtures: false,
  development: true,
};
function fakeJwt(exp) {
  return (
    'fixture.' + btoa(JSON.stringify({ exp })).replace(/=+$/, '') + '.fixture'
  );
}
const future = () => Math.floor(Date.now() / 1000) + 240;
const profile = {
  id: 42,
  nombres: 'Prueba',
  rol: 'CLIENTE',
  cambio_clave: false,
  rutas_restringidas: [],
};

module('Phase 4B local development', function (hooks) {
  setupTest(hooks);

  test('restricts the development transport to the exact nine authorized operations', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = () => development;
    api.transport = (url, options) => {
      assert.strictEqual(url.origin, 'http://127.0.0.1:3001');
      assert.strictEqual(options.credentials, 'omit');
      assert.strictEqual(options.redirect, 'error');
      assert.step(
        options.method +
          ' ' +
          url.pathname +
          (options.headers.has('Authorization') ? ' auth' : ' anonymous'),
      );
      return Response.json({});
    };
    for (const path of [
      '/health',
      '/catalogos',
      '/productos',
      '/promociones/vigentes',
    ])
      await api.request(path);
    await api.request('/auth/register', { method: 'POST' });
    await api.request('/auth/login', { method: 'POST' });
    await api.request('/auth/me', { token: 'fake' });
    await api.request('/auth/logout', { method: 'POST', token: 'fake' });
    await api.request('/auth/cambiar-clave', { method: 'POST', token: 'fake' });
    for (const [path, opts] of [
      ['/auth/me', {}],
      ['/auth/login', { method: 'GET' }],
      ['/auth/register', { method: 'POST', token: 'fake' }],
      ['/admin/ventas/pedidos/1/factura', { method: 'POST', token: 'fake' }],
      ['/admin/ventas/opciones', {}],
      ['/productos', { query: { page: 1 } }],
      ['/auth/me', { method: 'DELETE', token: 'fake' }],
    ])
      await assert.rejects(
        api.request(path, opts),
        (error) => error.kind === 'configuration',
      );
    api.configuration = () => ({
      ...development,
      base: 'https://remote.example.invalid/api/',
    });
    await assert.rejects(
      api.request('/health'),
      (error) => error.kind === 'configuration',
    );
    assert.verifySteps([
      'GET /api/health anonymous',
      'GET /api/catalogos anonymous',
      'GET /api/productos anonymous',
      'GET /api/promociones/vigentes anonymous',
      'POST /api/auth/register anonymous',
      'POST /api/auth/login anonymous',
      'GET /api/auth/me auth',
      'POST /api/auth/logout auth',
      'POST /api/auth/cambiar-clave auth',
    ]);
  });

  test('restores only the development JWT, distinguishes 403 and invalidates on server 401', async function (assert) {
    const api = this.owner.lookup('service:api');
    const session = this.owner.lookup('service:session');
    api.configuration = () => development;
    api.transport = () => Response.json(profile);
    const token = fakeJwt(future());
    window.sessionStorage.setItem('brasa_token', 'fixture-demo');
    window.sessionStorage.setItem('brasa_dev_token_v1', token);
    try {
      await session.restore();
      assert.true(session.active);
      assert.strictEqual(session.user.rol, 'CLIENTE');
      api.transport = () =>
        Response.json({ error: 'Forbidden' }, { status: 403 });
      await assert.rejects(
        session.request('/auth/me'),
        (e) => e.status === 403,
      );
      assert.true(session.active);
      api.transport = () =>
        Response.json({ error: 'Revoked' }, { status: 401 });
      await assert.rejects(
        session.request('/auth/me'),
        (e) => e.status === 401,
      );
      assert.false(session.active);
      assert.strictEqual(
        window.sessionStorage.getItem('brasa_dev_token_v1'),
        null,
      );
      assert.strictEqual(
        window.sessionStorage.getItem('brasa_token'),
        'fixture-demo',
      );
    } finally {
      session.clear();
      window.sessionStorage.removeItem('brasa_token');
    }
  });

  test('rejects expired or malformed development JWTs without a fetch', async function (assert) {
    const session = this.owner.lookup('service:session');
    session.api.configuration = () => development;
    session.api.transport = () => assert.step('network');
    const exp = Math.floor(Date.now() / 1000) - 20;
    assert.strictEqual(jwtExpiresAt(fakeJwt(exp)), exp * 1000);
    assert.strictEqual(jwtExpiresAt('invalid'), 0);
    window.sessionStorage.setItem('brasa_dev_token_v1', fakeJwt(exp));
    try {
      assert.strictEqual(await session.restore(), null);
      assert.false(session.active);
      assert.strictEqual(
        window.sessionStorage.getItem('brasa_dev_token_v1'),
        null,
      );
      assert.verifySteps([]);
    } finally {
      session.clear();
    }
  });

  test('preserves the token on transient restore failure and allows retry', async function (assert) {
    const session = this.owner.lookup('service:session');
    session.api.configuration = () => development;
    session.api.transport = () => Promise.reject(new Error('offline'));
    const token = fakeJwt(future());
    window.sessionStorage.setItem('brasa_dev_token_v1', token);
    try {
      await session.restore();
      assert.false(session.active);
      assert.strictEqual(
        window.sessionStorage.getItem('brasa_dev_token_v1'),
        token,
      );
      session.api.transport = () => Response.json(profile);
      await session.restore();
      assert.true(session.active);
    } finally {
      session.clear();
    }
  });

  test('only fixture mode exposes independent order and cashier previews', function (assert) {
    const session = this.owner.lookup('service:session');
    const preview = this.owner.lookup('service:preview-workspace');
    session.apply('fake', profile);
    try {
      assert.strictEqual(preview.orders.length, 2);
      assert.strictEqual(preview.pointOfSale, null);
      session.apply('fake', { ...profile, rol: 'EMPLEADO_VENTAS' });
      assert.strictEqual(preview.orders.length, 0);
      assert.strictEqual(preview.pointOfSale.shift.estado, 'ABIERTO');
      session.api.configuration = () => development;
      assert.strictEqual(preview.pointOfSale, null);
      assert.strictEqual(preview.orders.length, 0);
    } finally {
      window.sessionStorage.removeItem('brasa_token');
      session.clear();
    }
  });
});
