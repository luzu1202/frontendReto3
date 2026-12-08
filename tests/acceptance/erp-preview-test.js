import { module, test } from 'qunit';
import { setupApplicationTest } from 'frontend-reto3/tests/helpers';
import { visit, fillIn, click, currentURL } from '@ember/test-helpers';

module('ERP fixture administration', function (hooks) {
  setupApplicationTest(hooks);
  hooks.beforeEach(() => sessionStorage.removeItem('brasa_token'));
  hooks.afterEach(() => sessionStorage.removeItem('brasa_token'));

  test('admin browses each fixture domain and can filter and inspect records', async function (assert) {
    await visit('/login');
    await fillIn('[name=email]', 'admin@brasa.example.invalid');
    await fillIn('[name=password]', 'BrasaDemo2026');
    await click('form button[type=submit]');
    assert.strictEqual(currentURL(), '/administracion');
    for (const [dataset, reference] of [
      ['proveedores', 'PROV-DEMO-01'],
      ['kardex', 'MOV-DEMO-01'],
      ['nomina', 'NOM-DEMO-01'],
      ['libro', 'ASI-CONT-DEMO-01'],
      ['sesiones', 'SES-DEMO-01'],
    ]) {
      await fillIn('[data-test-erp-dataset]', dataset);
      assert.dom('[data-test-erp-row]').includesText(reference);
    }
    await click('[data-test-erp-row] summary');
    assert.dom('[data-test-erp-row] details').hasAttribute('open');
    await fillIn('[data-test-erp-search]', 'sin coincidencias');
    assert.dom('[role=status]').includesText('No hay registros');
    await fillIn('[data-test-erp-search]', 'operador');
    assert.dom('[data-test-erp-row]').exists({ count: 1 });
  });
});
