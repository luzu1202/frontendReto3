import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { click, fillIn, visit, waitFor } from '@ember/test-helpers';

module('Public shop', function (hooks) {
  setupApplicationTest(hooks);
  function clean() {
    window.localStorage.removeItem('brasa_cart_v1');
    window.sessionStorage.removeItem('brasa_catalog_category');
  }
  hooks.beforeEach(clean);
  hooks.afterEach(clean);

  test('searches the menu and manages the cart with provisional pricing', async function (assert) {
    await visit('/');
    await waitFor('.menu-card');
    assert.dom('.promotion-card').includesText('PANAS10');
    await click('.menu-filters button[value="4"]');
    await fillIn('input[type="search"]', 'te frio');
    assert.dom('.menu-card').exists({ count: 1 });
    assert.dom('.menu-card h3').hasText('Té frío');
    await click('.menu-card button');
    assert.dom('.cart-count').hasText('1');
    await click('.cart-link');
    await waitFor('.cart-line');
    await click('.cart-controls button[data-delta="1"]');
    assert.dom('.cart-count').hasText('2');
    assert.dom('.cart-total').includesText('Total provisional');
    await click('.cart-remove');
    assert.dom('.cart-page .empty h2').hasText('Tu carrito está vacío');
  });

  test('reports an empty search and restores the menu when the query is cleared', async function (assert) {
    await visit('/');
    await waitFor('.menu-card');
    await fillIn('input[type="search"]', 'xyz-nunca');
    assert.dom('#catalogo .empty').includesText('No hay productos');
    await fillIn('input[type="search"]', '');
    assert.dom('.menu-card').exists();
  });
});
