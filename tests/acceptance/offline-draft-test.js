import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { click, fillIn, visit } from '@ember/test-helpers';

module('Offline draft preview', function (hooks) {
  setupApplicationTest(hooks);

  test('previews a permission and clears the preview when edited without writing', async function (assert) {
    const api = this.owner.lookup('service:api');
    const original = api.transport.bind(api);
    api.transport = (url, options, fixtures) => {
      assert.false(url.pathname.includes('/seguridad/permisos'));
      return original(url, options, fixtures);
    };
    try {
      await visit('/login');
      await fillIn('[name=email]', 'admin@brasa.example.invalid');
      await fillIn('[name=password]', 'BrasaDemo2026');
      await click('form button[type=submit]');
      for (const [key, value] of Object.entries({
        modulo_id: '1',
        metodo: 'GET',
        ruta: '/admin/compras/ordenes',
        nombre: 'Permiso QA',
        roles: '2',
      }))
        await fillIn('[name=' + key + ']', value);
      await click('[data-test-draft-submit]');
      assert
        .dom('[data-test-draft-preview]')
        .includesText('/admin/compras/ordenes');
      await fillIn('[name=nombre]', 'Permiso editado');
      assert.dom('[data-test-draft-preview]').doesNotExist();
    } finally {
      sessionStorage.removeItem('brasa_token');
    }
  });
});
