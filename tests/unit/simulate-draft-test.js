import { module, test } from 'qunit';
import { simulateDraft } from 'frontend-reto3/utils/simulate-draft';
module('ERP offline drafts', function () {
  test('validates positive payroll amounts and keeps the original input', function (assert) {
    const draft = { monto: '10.50', empleado_id: 2 };
    assert.deepEqual(simulateDraft('ADMIN_TALENTO_HUMANO', draft), draft);
    assert.throws(
      () => simulateDraft('ADMIN_TALENTO_HUMANO', { monto: '0' }),
      /positivo/,
    );
  });
  test('builds balanced accounting lines with exact decimals', function (assert) {
    const body = {
      glosa: 'Prueba',
      cuenta_debe_id: 1,
      cuenta_haber_id: 2,
      monto: '12.35',
    };
    assert.deepEqual(simulateDraft('ADMIN_CONTABILIDAD', body), {
      glosa: 'Prueba',
      lineas: [
        { cuenta_id: 1, debe: '12.35' },
        { cuenta_id: 2, haber: '12.35' },
      ],
    });
    assert.throws(
      () =>
        simulateDraft('ADMIN_CONTABILIDAD', { ...body, cuenta_haber_id: 1 }),
      /distintas/,
    );
  });
  test('validates ACL drafts while excluding the security management routes', function (assert) {
    const body = { ruta: '/admin/compras/ordenes/:id', roles: [2] };
    assert.deepEqual(simulateDraft('SUPER_ADMIN', body), body);
    assert.throws(
      () =>
        simulateDraft('SUPER_ADMIN', {
          ...body,
          ruta: '/admin/seguridad/permisos',
        }),
      /no son válidos/,
    );
  });
});
