import { module, test } from 'qunit';
import { setupRenderingTest } from 'frontend-reto3/tests/helpers';
import { click, fillIn, render, waitUntil } from '@ember/test-helpers';
import Service from '@ember/service';
import ProductCrud from 'frontend-reto3/components/product-crud';

class PermissionsStub extends Service {
  canVisit() {
    return true;
  }
  restricted() {
    return false;
  }
}

class ApiStub extends Service {
  products = [];
  async request(path) {
    return path === '/catalogos'
      ? {
          categorias: [{ categoria_id: 1, nombre: 'QA' }],
          impuestos: [{ impuesto_id: 1, nombre: 'QA' }],
        }
      : this.products;
  }
}

class SessionStub extends Service {
  operational = true;
  user = { rol: 'ADMIN_INVENTARIO' };
  requests = [];
  async request(path, options) {
    this.requests.push([options.method, path, options.body]);
    const api = this.ownerApi;
    api.products =
      options.method === 'DELETE' ? [] : [{ ...options.body, producto_id: 42 }];
    return api.products[0];
  }
}

module('Product CRUD interface', function (hooks) {
  setupRenderingTest(hooks);

  test('creates, lists, edits and deactivates a product through the form', async function (assert) {
    this.owner.register('service:permissions', PermissionsStub);
    this.owner.register('service:api', ApiStub);
    this.owner.register('service:session', SessionStub);
    const session = this.owner.lookup('service:session');
    session.ownerApi = this.owner.lookup('service:api');

    const confirm = window.confirm;
    window.confirm = () => true;
    try {
      await render(<template><ProductCrud /></template>);
      await click('[data-test-product-crud] > button');
      await fillIn('[name=nombre]', 'Producto QA');
      await fillIn('[name=precio]', '2.5');
      await fillIn('[name=sku]', 'QA-AUD-DEMO');
      await fillIn('[name=slug]', 'qa-aud-demo');
      await click('button[type=submit]');
      await waitUntil(() =>
        document
          .querySelector('[data-test-product-crud] li')
          ?.textContent.includes('2.5'),
      );
      assert.dom('[data-test-product-crud] li').includesText('Producto QA');

      await click('[data-test-product-crud] li button');
      await fillIn('[name=precio]', '3.5');
      await click('button[type=submit]');
      await waitUntil(() =>
        document
          .querySelector('[data-test-product-crud] li')
          ?.textContent.includes('3.5'),
      );
      assert.dom('[data-test-product-crud] li').includesText('3.5');

      await click('[data-test-product-crud] li button');
      await click('fieldset button:last-child');
      await waitUntil(() =>
        document
          .querySelector('[role=status]')
          ?.textContent.includes('desactivado'),
      );
      assert
        .dom('[data-test-product-crud] li')
        .hasText('No se encontraron productos.');
      assert.deepEqual(
        session.requests.map(([method, path]) => [method, path]),
        [
          ['POST', '/productos'],
          ['PUT', '/productos/42'],
          ['DELETE', '/productos/42'],
        ],
      );
    } finally {
      window.confirm = confirm;
    }
  });
});
