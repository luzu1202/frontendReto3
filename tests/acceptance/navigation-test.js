import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { click, currentURL, fillIn, visit } from '@ember/test-helpers';

module('Protected navigation', function (hooks) {
  setupApplicationTest(hooks);
  hooks.beforeEach(() => window.sessionStorage.removeItem('brasa_token'));
  hooks.afterEach(() => window.sessionStorage.removeItem('brasa_token'));

  test('redirects guest to login and returns to allowed route', async function (assert) {
    await visit('/cuenta');
    assert.strictEqual(currentURL(), '/login');
    await fillIn('[name=email]', 'cliente@brasa.example.invalid');
    await fillIn('[name=password]', 'BrasaDemo2026');
    await click('button[type=submit]');
    assert.strictEqual(currentURL(), '/cuenta');
    assert.dom('h1').hasText('Mi cuenta');
  });

  test('denies access to an authenticated client entering administration', async function (assert) {
    await visit('/login');
    await this.owner.lookup('service:session').login({
      email: 'cliente@brasa.example.invalid',
      password: 'BrasaDemo2026',
    });
    await visit('/administracion');
    assert.strictEqual(currentURL(), '/acceso-denegado');
    assert.dom('h1').hasText('Acceso denegado');
  });

  test('shows a page-not-found view', async function (assert) {
    await visit('/pagina-inexistente');
    assert.dom('h1').hasText('Página no encontrada');
  });
});
