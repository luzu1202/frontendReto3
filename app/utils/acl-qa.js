export const aclQaPath = '/admin/talento/asistencia/:id/historial';
export const aclQaCode = 'ACL:GET:' + aclQaPath;
export function aclQaBodies() {
  return {
    create: {
      modulo_id: 2,
      metodo: 'GET',
      ruta: aclQaPath,
      nombre: 'RETO3-QA Historial de asistencia',
      roles: [],
    },
    update: { roles: [2] },
  };
}
export function simulatedAttendanceAccess(role, roles = null) {
  if (role === 'SUPER_ADMIN') return 200;
  if (role !== 'ADMIN_TALENTO_HUMANO') return 403;
  return roles === null || roles.includes(2) ? 200 : 403;
}
