import { module, test } from 'qunit';
import {
  commercialAccess,
  commercialForms,
  commercialPayload,
} from 'frontend-reto3/utils/commercial-operations';

module('Commercial operations', function () {
  test('only recognizes scoped methods and numeric record paths', function (assert) {
    assert.strictEqual(commercialAccess('GET', '/pedidos/metodos'), 'public');
    assert.strictEqual(commercialAccess('POST', '/pedidos'), 'private');
    assert.strictEqual(
      commercialAccess('PATCH', '/admin/ventas/turnos/1/cerrar'),
      'private',
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/ventas/pedidos/1/factura'),
      null,
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/ventas/pedidos/../pagos'),
      null,
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/nomina/novedades'),
      null,
    );
  });

  test('creates a receiving payload without losing a BigInt identity', function (assert) {
    const form = commercialForms.ADMIN_COMPRAS[3];
    const values = new Map(
      Object.entries({
        id: '999999999999999999',
        orden_detalle_id: '999999999999999998',
        cantidad: '0.250',
        codigo_lote: 'QA-TEST',
        fecha_caducidad: '2026-12-20',
      }),
    );
    assert.deepEqual(commercialPayload(form, values), {
      path: '/admin/compras/ordenes/999999999999999999/recepcion',
      method: 'POST',
      body: {
        items: [
          {
            orden_detalle_id: '999999999999999998',
            cantidad: '0.250',
            codigo_lote: 'QA-TEST',
            fecha_caducidad: '2026-12-20',
          },
        ],
      },
    });
    values.set('cantidad', '-1');
    assert.throws(() => commercialPayload(form, values), /Decimal inválido/);
  });

  test('encodes POS modifiers as numeric option IDs', function (assert) {
    const values = new Map(
      Object.entries({
        tipo_servicio: 'RETIRO',
        producto_id: '2',
        cantidad: '1',
        opciones: '4, 8',
      }),
    );
    assert.deepEqual(
      commercialPayload(commercialForms.caja[1], values).body.items,
      [{ producto_id: 2, cantidad: 1, opciones: [4, 8] }],
    );
  });
});
