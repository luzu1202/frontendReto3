import { module, test } from 'qunit';
import {
  commercialAccess,
  commercialForms,
  commercialPayload,
} from 'frontend-reto3/utils/commercial-operations';
module('Authorized administrative operations', function () {
  test('restricts security writes to UUID revocation and rejects ACL changes', function (assert) {
    for (const path of [
      '/admin/seguridad/permisos',
      '/admin/seguridad/sesiones/1/revocar',
    ]) {
      assert.strictEqual(commercialAccess('POST', path), null);
    }
    assert.strictEqual(
      commercialAccess(
        'POST',
        '/admin/seguridad/sesiones/00000000-0000-4000-8000-000000000001/revocar',
      ),
      'private',
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/nomina/pagar'),
      'private',
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/contabilidad/asientos/20/mayorizar'),
      'private',
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/contabilidad/asientos/20/anular'),
      null,
    );
  });
  test('constructs the two monthly benefits and the scoped annual projection', function (assert) {
    const form = commercialForms.ADMIN_TALENTO_HUMANO.find((entry) =>
      entry.path.endsWith('/revision'),
    );
    const payload = commercialPayload(
      form,
      new Map(
        Object.entries({
          periodo_id: 1,
          empleados: 3,
          referencia: 'QA nómina',
          decimo_13: 'MENSUAL',
          decimo_14: 'MENSUAL',
          base_imponible_anual: '7220.00',
        }),
      ),
    );
    assert.true(payload.body.beneficios.guardar_configuracion);
    assert.strictEqual(
      payload.body.proyeccion_tributaria_por_empleado[3].base_imponible_anual,
      '7220.00',
    );
  });
});
