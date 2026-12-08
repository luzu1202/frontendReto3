import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { visit, fillIn, click, currentURL } from '@ember/test-helpers';

module('Fixture workspaces', function (hooks) {
  setupApplicationTest(hooks);
  hooks.beforeEach(() => sessionStorage.removeItem('brasa_token'));
  hooks.afterEach(() => sessionStorage.removeItem('brasa_token'));

  async function signIn(alias) {
    await visit('/login');
    await fillIn('[name=email]', alias + '@brasa.example.invalid');
    await fillIn('[name=password]', 'BrasaDemo2026');
    await click('form button[type=submit]');
  }

  test('filters the mock customer history without requesting order endpoints', async function (assert) {
    await signIn('cliente');
    assert.strictEqual(currentURL(), '/cuenta');
    await fillIn('.workspace-section select', 'CONFIRMADO');
    assert.dom('.workspace-list').includesText('DEMO-802');
    assert.dom('.workspace-list li').exists({ count: 1 });
    await fillIn('.workspace-section select', '');
    assert.dom('.workspace-list li').exists({ count: 2 });
    await click('[data-test-invoices] summary');
    assert.dom('[data-test-invoices] details').hasAttribute('open');
  });

  test('validates quantity and calculates the cashier preview', async function (assert) {
    await signIn('caja');
    assert.strictEqual(currentURL(), '/caja');
    await fillIn('.workspace-section select', '1');
    await fillIn('.workspace-section input[type=number]', '2');
    assert.dom('.workspace-section strong').includesText('15,00');
    await click('[data-test-pos-add]');
    assert.dom('[data-test-pos-total]').includesText('15,00');
    await fillIn('.workspace-section input[type=number]', '3');
    await click('[data-test-pos-add]');
    assert.dom('[data-test-pos-total]').includesText('22,50');
    await click('[data-test-pos-remove]');
    assert.dom('[data-test-pos-total]').doesNotExist();
    await fillIn('.workspace-section input[type=number]', '100');
    assert.dom('.workspace-section [role=status]').includesText('1 a 99');
  });
});
