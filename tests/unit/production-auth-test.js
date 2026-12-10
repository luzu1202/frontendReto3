import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';
import {
  PRODUCTION_BASE,
  resolveApiConfiguration,
} from 'frontend-reto3/utils/api-config';

const production = () => resolveApiConfiguration('production', PRODUCTION_BASE);

module('Production API offline', function (hooks) {
  setupTest(hooks);

  test('requires the exact HTTPS production destination', function (assert) {
    assert.strictEqual(
      resolveApiConfiguration('production', PRODUCTION_BASE.slice(0, -1)).base,
      PRODUCTION_BASE,
    );
    for (const value of [
      undefined,
      'http://127.0.0.1:3001/api',
      PRODUCTION_BASE.replace('https:', 'http:'),
      PRODUCTION_BASE.replace('.com/', '.com.invalid/'),
      PRODUCTION_BASE + '?other=1',
      PRODUCTION_BASE + 'other',
      PRODUCTION_BASE.replace('https://', 'https://fake@'),
    ]) {
      assert.throws(
        () => resolveApiConfiguration('production', value),
        /producción/,
      );
    }
  });

  test('limits bearer and operations at the transport boundary', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = production;
    api.transport = (url, options) => {
      assert.true(url.href.startsWith(PRODUCTION_BASE));
      assert.strictEqual(options.redirect, 'error');
      assert.strictEqual(options.credentials, 'omit');
      assert.step(
        url.pathname + ':' + (options.headers.get('Authorization') ?? 'public'),
      );
      return Response.json({});
    };
    await api.request('/catalogos');
    await api.request('/auth/me', { token: 'fixture-token' });
    await assert.rejects(api.request('/auth/me'), /deshabilitada/);
    await assert.rejects(
      api.request('/admin/seguridad/permisos', {
        method: 'POST',
        token: 'fixture-token',
        body: {},
      }),
      /deshabilitada/,
    );
    api.configuration = () => ({
      ...production(),
      base: 'https://other.example.invalid/api/',
    });
    await assert.rejects(
      api.request('/auth/me', { token: 'fixture-token' }),
      /deshabilitada/,
    );
    assert.verifySteps([
      '/api/catalogos:public',
      '/api/auth/me:Bearer fixture-token',
    ]);
  });

  test('allows anonymous checkout while protecting account and staff endpoints', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = production;
    api.transport = (url, options) => {
      assert.step(
        url.pathname +
          ':' +
          (options.headers.get('Authorization') ?? 'anonymous'),
      );
      return Response.json({});
    };
    await api.request('/pedidos/cotizar', { method: 'POST', body: {} });
    await api.request('/pedidos', { method: 'POST', body: {} });
    await api.request('/pedidos', {
      method: 'POST',
      body: {},
      token: 'fixture-token',
    });
    await api.request('/pedidos/seguimiento', {
      method: 'POST',
      body: { seguimiento: 'a'.repeat(64) },
    });
    await assert.rejects(api.request('/mi-perfil'), /deshabilitada/);
    await assert.rejects(api.request('/admin/ventas/pedidos'), /deshabilitada/);
    await assert.rejects(
      api.request('/pedidos/seguimiento', {
        method: 'POST',
        token: 'fixture-token',
        body: {},
      }),
      /deshabilitada/,
    );
    assert.verifySteps([
      '/api/pedidos/cotizar:anonymous',
      '/api/pedidos:anonymous',
      '/api/pedidos:Bearer fixture-token',
      '/api/pedidos/seguimiento:anonymous',
    ]);
  });
  test('isolates the JWT and distinguishes 403 from 401', async function (assert) {
    const api = this.owner.lookup('service:api');
    const session = this.owner.lookup('service:session');
    api.configuration = production;
    const token =
      'fixture.' +
      btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 300 })) +
      '.fixture';
    sessionStorage.setItem('brasa_dev_token_v1', 'local-fixture');
    sessionStorage.setItem('brasa_prod_token_v1', token);
    api.transport = (_url, options) => {
      assert.strictEqual(
        options.headers.get('Authorization'),
        'Bearer ' + token,
      );
      return Response.json({ rol: 'CLIENTE', rutas_restringidas: [] });
    };
    try {
      await session.restore();
      assert.true(session.active);
      api.transport = () => new Response(null, { status: 403 });
      await assert.rejects(
        session.request('/auth/me'),
        (error) => error.status === 403,
      );
      assert.true(session.active);
      api.transport = () => new Response(null, { status: 401 });
      await assert.rejects(
        session.request('/auth/me'),
        (error) => error.status === 401,
      );
      assert.false(session.active);
      assert.strictEqual(sessionStorage.getItem('brasa_prod_token_v1'), null);
      assert.strictEqual(
        sessionStorage.getItem('brasa_dev_token_v1'),
        'local-fixture',
      );
    } finally {
      session.clear();
      sessionStorage.removeItem('brasa_dev_token_v1');
    }
  });
});
