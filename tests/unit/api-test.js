import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';

module('API', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(function () {
    this.api = this.owner.lookup('service:api');
  });

  test('builds encoded queries and sends JSON and Bearer to the configured origin', async function (assert) {
    this.api.transport = (url, init) => {
      assert.strictEqual(url.origin, 'https://brasa.example.invalid');
      assert.deepEqual(url.searchParams.getAll('q'), ['a&b', 'c']);
      assert.strictEqual(init.method, 'PATCH');
      assert.strictEqual(init.headers.get('Authorization'), 'Bearer fictional');
      assert.strictEqual(init.headers.get('Content-Type'), 'application/json');
      assert.deepEqual(JSON.parse(init.body), { activo: true });
      assert.strictEqual(init.redirect, 'error');
      return Response.json({ activo: true });
    };
    assert.deepEqual(
      await this.api.request('/admin/productos/1', {
        method: 'PATCH',
        query: { q: ['a&b', 'c'] },
        body: { activo: true },
        token: 'fictional',
      }),
      { activo: true },
    );
  });

  test('isolated build uses fixtures and skips fetch', async function (assert) {
    const original = window.fetch;
    window.fetch = () => {
      assert.step('network');
      throw Error('Unexpected network');
    };
    try {
      assert.deepEqual(await this.api.request('/health'), { ok: true });
      assert.verifySteps([]);
    } finally {
      window.fetch = original;
    }
  });

  test('does not attach an explicitly supplied Bearer to a public endpoint', async function (assert) {
    this.api.transport = (_url, init) => {
      assert.false(init.headers.has('Authorization'));
      return Response.json({ ok: true });
    };
    assert.deepEqual(
      await this.api.request('/health', { token: 'fictional' }),
      { ok: true },
    );
  });

  test('rejects absolute URLs and traversal before invoking transport', async function (assert) {
    this.api.transport = () => assert.step('transport');
    for (const path of [
      'https://outside.invalid/a',
      '//outside.invalid/a',
      '/../health',
      '/%2F%2Foutside.invalid/a',
      '/x\\y',
    ]) {
      await assert.rejects(
        this.api.request(path, { token: 'fictional' }),
        (error) => error.kind === 'configuration',
      );
    }
    assert.verifySteps([]);
  });

  test('explicit real transport stays read-only', async function (assert) {
    this.api.configuration = () => ({
      base: 'http://127.0.0.1:3000/api/',
      fixtures: false,
    });
    this.api.transport = () => assert.step('transport');
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      await assert.rejects(
        this.api.request('/auth/login', { method }),
        (error) => error.kind === 'configuration',
      );
    }
    assert.verifySteps([]);
  });

  test('returns null for 204 and avoids JSON headers without a body', async function (assert) {
    this.api.transport = (_url, init) => {
      assert.false(init.headers.has('Content-Type'));
      assert.false(init.headers.has('Authorization'));
      return new Response(null, { status: 204 });
    };
    assert.strictEqual(
      await this.api.request('/auth/logout', { method: 'POST' }),
      null,
    );
  });

  test('allows explicit text and blob and preserves non-JSON errors', async function (assert) {
    this.api.transport = () => new Response('documento');
    assert.strictEqual(
      await this.api.request('/example', { responseType: 'text' }),
      'documento',
    );
    assert.strictEqual(
      await (
        await this.api.request('/example', { responseType: 'blob' })
      ).text(),
      'documento',
    );
    this.api.transport = () =>
      new Response('Límite', { status: 429, headers: { 'Retry-After': '12' } });
    await assert.rejects(
      this.api.request('/example'),
      (error) =>
        error.kind === 'http' &&
        error.status === 429 &&
        error.payload === 'Límite' &&
        error.retryAfter === '12',
    );
  });

  test('preserves status and validation details and does not retry', async function (assert) {
    for (const status of [400, 401, 403, 404, 409, 422, 429, 500]) {
      const details = [{ path: 'email', msg: 'Revisa este campo' }];
      this.api.transport = () => {
        assert.step(String(status));
        return Response.json(
          { error: 'Respuesta de prueba', details },
          { status },
        );
      };
      await assert.rejects(
        this.api.request('/example', { method: 'POST' }),
        (error) =>
          error.status === status &&
          JSON.stringify(error.details) === JSON.stringify(details) &&
          error.message === 'Respuesta de prueba',
      );
    }
    assert.verifySteps([
      '400',
      '401',
      '403',
      '404',
      '409',
      '422',
      '429',
      '500',
    ]);
  });

  test('handles network errors, timeout and cancellation', async function (assert) {
    this.api.transport = () => Promise.reject(new TypeError('offline'));
    await assert.rejects(
      this.api.request('/health'),
      (error) => error.kind === 'network',
    );
    this.api.transport = (_url, { signal }) =>
      new Promise((_, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        }),
      );
    await assert.rejects(
      this.api.request('/health', { timeout: 5 }),
      (error) => error.kind === 'timeout',
    );
    const controller = new AbortController();
    const request = this.api.request('/health', { signal: controller.signal });
    controller.abort();
    await assert.rejects(request, (error) => error.kind === 'cancelled');
  });
});
