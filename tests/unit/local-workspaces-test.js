import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';
import {
  workspaceRows,
  workspaces,
} from 'frontend-reto3/utils/local-workspaces';

module('Local workspace reads', function (hooks) {
  setupTest(hooks);

  test('requires local JWT and allows only documented GET filters', async function (assert) {
    const api = this.owner.lookup('service:api');
    api.configuration = () => ({
      base: 'http://127.0.0.1:3001/api/',
      development: true,
    });
    api.transport = (url, options) => {
      assert.step(url.pathname + url.search);
      assert.strictEqual(
        options.headers.get('Authorization'),
        'Bearer fixture',
      );
      return Response.json({ rows: [], total: 0, page: 2 });
    };
    await api.request('/admin/ventas/pedidos', {
      token: 'fixture',
      query: { page: 2, canal: 'LOCAL' },
    });
    for (const [path, options] of [
      ['/mi-perfil', {}],
      ['/mi-perfil', { token: 'fixture', method: 'DELETE' }],
      ['/admin/compras/ordenes', { token: 'fixture', query: { exportar: 1 } }],
      ['/admin/seguridad/sesiones', { token: 'fixture' }],
    ])
      await assert.rejects(
        api.request(path, options),
        (error) => error.kind === 'configuration',
      );
    assert.verifySteps(['/api/admin/ventas/pedidos?page=2&canal=LOCAL']);
  });

  test('projects wrapped rows and omits confidential or extra fields', function (assert) {
    const [profile, addresses] = workspaces.cuenta;
    assert.deepEqual(
      workspaceRows(profile, {
        nombres: 'Ana',
        apellidos: 'QA',
        email: 'demo@example.invalid',
        password_hash: 'omit',
      }),
      [['Ana', 'QA', 'demo@example.invalid', '—']],
    );
    assert.deepEqual(workspaceRows(addresses, { direccion_cliente: [] }), []);
    assert.throws(() => workspaceRows(addresses, {}), /Formato de respuesta/);
  });
});
