import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { click, visit } from '@ember/test-helpers';

module('Administrative module navigation', function (hooks) {
  setupApplicationTest(hooks);

  for (const [role, count] of [
    ['SUPER_ADMIN', 6],
    ['ADMIN_COMPRAS', 1],
  ]) {
    test(role + ' sees only its permitted modules', async function (assert) {
      const api = this.owner.lookup('service:api');
      api.configuration = () => ({
        base: 'http://127.0.0.1:3001/api/',
        development: true,
      });
      api.transport = (url) => {
        if (url.pathname === '/api/auth/me')
          return Response.json({
            rol: role,
            rutas_restringidas: ['ACL:GET:/admin/compras/opciones'],
          });
        if (url.pathname === '/api/admin/compras/ordenes')
          return Response.json({ rows: [{ numero: 'ORD-QA' }], total: 1 });
        if (url.pathname === '/api/admin/seguridad/opciones')
          return Response.json({ modules: [{ nombre: 'Seguridad' }] });
        return Response.json([{ estado: 'ABIERTO' }]);
      };
      const exp = Math.floor(Date.now() / 1000) + 300;
      sessionStorage.setItem(
        'brasa_dev_token_v1',
        'fixture.' + btoa(JSON.stringify({ exp })) + '.fixture',
      );
      try {
        await visit('/administracion');
        assert.dom('[data-test-admin-module]').exists({ count });
        await click('[data-test-admin-module="ADMIN_COMPRAS"]');
        assert.dom('.erp-table').includesText('ORD-QA');
        assert
          .dom('.admin-content nav[aria-label="Consultas del módulo"]')
          .doesNotIncludeText('Proveedores');
        if (role === 'SUPER_ADMIN') {
          await click('[data-test-admin-module="SUPER_ADMIN"]');
          assert.dom('.admin-content').includesText('Sesiones de usuario');
          assert
            .dom('.admin-content')
            .doesNotIncludeText('Operaciones locales');
        } else {
          assert.dom('[data-test-admin-module="SUPER_ADMIN"]').doesNotExist();
        }
      } finally {
        sessionStorage.removeItem('brasa_dev_token_v1');
      }
    });
  }
});
