import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { click, fillIn, visit, waitUntil } from '@ember/test-helpers';

module('Private guest tracking', function (hooks) {
  setupApplicationTest(hooks);

  test('shows the order using a private code and sends no JWT', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = () => ({
      base: 'http://127.0.0.1:3001/api/',
      development: true,
    });
    const code = 'a'.repeat(64);
    api.transport = (url, options) => {
      assert.strictEqual(url.pathname, '/api/pedidos/seguimiento');
      assert.strictEqual(options.method, 'POST');
      assert.strictEqual(options.headers.get('Authorization'), null);
      assert.deepEqual(JSON.parse(options.body), { seguimiento: code });
      return Response.json({
        numero_pedido: '000014',
        estado: 'PENDIENTE',
        total: '16.50',
      });
    };
    try {
      await visit('/seguimiento');
      await fillIn('[name=codigo]', code);
      await click('form button');
      await waitUntil(() =>
        document.querySelector('[role=status]')?.textContent.includes('000014'),
      );
      assert.dom('[role=status]').includesText('PENDIENTE');
      assert.dom('[role=status]').doesNotIncludeText(code);
    } finally {
      sessionStorage.removeItem('brasa:last-guest-order');
    }
  });
});
