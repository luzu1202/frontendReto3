import { module, test } from 'qunit';
import {
  aclQaBodies,
  simulatedAttendanceAccess,
} from 'frontend-reto3/utils/acl-qa';
import { commercialAccess } from 'frontend-reto3/utils/commercial-operations';

module('Attendance ACL QA scenario', function () {
  test('models baseline, restriction, exempt admin and restored role without writes', function (assert) {
    const { create, update } = aclQaBodies();
    const hr = 'ADMIN_TALENTO_HUMANO';
    assert.strictEqual(simulatedAttendanceAccess(hr), 200);
    assert.strictEqual(simulatedAttendanceAccess(hr, create.roles), 403);
    assert.strictEqual(
      simulatedAttendanceAccess('SUPER_ADMIN', create.roles),
      200,
    );
    assert.strictEqual(simulatedAttendanceAccess(hr, update.roles), 200);
    assert.strictEqual(
      simulatedAttendanceAccess('ADMIN_CONTABILIDAD', update.roles),
      403,
    );
    assert.strictEqual(
      commercialAccess('POST', '/admin/seguridad/permisos'),
      null,
    );
    assert.strictEqual(
      commercialAccess('PUT', '/admin/seguridad/permisos/151'),
      null,
    );
    assert.strictEqual(
      commercialAccess('GET', '/admin/talento/asistencia/23/historial'),
      'private',
    );
    assert.strictEqual(
      commercialAccess('GET', '/admin/talento/asistencia/0/historial'),
      null,
    );
  });
});
