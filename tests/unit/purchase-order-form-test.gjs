import { module, test } from 'qunit';
import { setupRenderingTest } from 'frontend-reto3/tests/helpers';
import { click, fillIn, render, waitFor } from '@ember/test-helpers';
import Service from '@ember/service';
import PurchaseOrderForm from 'frontend-reto3/components/purchase-order-form';

class PermissionsStub extends Service {
  restricted() {
    return false;
  }
}
class SessionStub extends Service {
  requests = [];
  async request(path, options) {
    this.requests.push({ path, options });
    if (!options)
      return {
        proveedores: [{ proveedor_id: 1, razon_social: 'Proveedor QA' }],
        insumos: [
          {
            insumo_id: 7,
            nombre: 'Insumo QA',
            unidad_medida: { codigo: 'g' },
            proveedor_insumo: [{ proveedor_id: 1, activo: true }],
            insumo_presentacion: [
              { presentacion_id: 3, nombre: 'Kilogramo', factor: '1000' },
            ],
          },
        ],
      };
    return { orden_id: '42', total: '80' };
  }
}
module('Purchase order form', function (hooks) {
  setupRenderingTest(hooks);
  test('keeps the required presentation selected and sends the unconverted price', async function (assert) {
    this.owner.register('service:session', SessionStub);
    this.owner.register('service:permissions', PermissionsStub);
    await render(<template><PurchaseOrderForm @method="POST" /></template>);
    await click('button');
    await waitFor('[data-test-purchase-provider]');
    await fillIn('[data-test-purchase-provider]', '1');
    await fillIn('[data-test-purchase-item]', '7');
    assert.dom('[data-test-purchase-price]').doesNotExist();
    await fillIn('[data-test-purchase-unit]', '3');
    await fillIn('[data-test-purchase-quantity]', '10');
    await fillIn('[data-test-purchase-price]', '8');
    assert.dom('[data-test-purchase-unit]').hasValue('3');
    assert.dom('[data-test-purchase-totals]').includesText('$80.00');
    await click('input[type=checkbox]');
    await click('button[type=submit]');
    await waitFor('[data-test-purchase-saved]');
    assert.deepEqual(this.owner.lookup('service:session').requests[1], {
      path: '/admin/compras/ordenes',
      options: {
        method: 'POST',
        body: {
          proveedor_id: 1,
          tasa_iva: '0',
          items: [
            {
              insumo_id: 7,
              cantidad: '10',
              costo_unitario: '8',
              presentacion_id: 3,
            },
          ],
        },
      },
    });
  });
});
