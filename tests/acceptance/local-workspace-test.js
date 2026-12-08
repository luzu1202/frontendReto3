import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { click, currentURL, visit } from '@ember/test-helpers';

module('Local workspace interface', function (hooks) {
  setupApplicationTest(hooks);

  test('restores an authorized session, retries a failed read and paginates', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = () => ({
      base: 'http://127.0.0.1:3001/api/',
      development: true,
    });
    let calls = 0;
    api.transport = (url) => {
      if (url.pathname === '/api/auth/me') {
        return Response.json({ rol: 'ADMIN_COMPRAS', rutas_restringidas: [] });
      }
      if (!url.pathname.startsWith('/api/admin/')) return Response.json([]);
      assert.step(url.pathname + url.search);
      if (++calls === 1) return new Response(null, { status: 500 });
      return Response.json({
        rows: [{ numero: calls === 2 ? 'ORD-PRIMERA' : 'ORD-SEGUNDA' }],
        total: 26,
      });
    };
    const exp = Math.floor(Date.now() / 1000) + 300;
    sessionStorage.setItem(
      'brasa_dev_token_v1',
      'fixture.' + btoa(JSON.stringify({ exp })) + '.fixture',
    );
    try {
      await visit('/administracion');
      assert.strictEqual(currentURL(), '/administracion');
      assert.dom('[role=alert]').includesText('No se pudo completar');
      await click('[data-test-workspace-retry]');
      assert.dom('.erp-table').includesText('ORD-PRIMERA');
      await click('[data-test-workspace-next]');
      assert.dom('.erp-table').includesText('ORD-SEGUNDA');
      assert.verifySteps([
        '/api/admin/compras/ordenes?page=1',
        '/api/admin/compras/ordenes?page=1',
        '/api/admin/compras/ordenes?page=2',
      ]);
    } finally {
      sessionStorage.removeItem('brasa_dev_token_v1');
    }
  });
});
