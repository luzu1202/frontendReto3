import Service, { service } from '@ember/service';

const administrators = [
  'SUPER_ADMIN',
  'ADMIN_COMPRAS',
  'ADMIN_INVENTARIO',
  'ADMIN_VENTAS',
  'ADMIN_TALENTO_HUMANO',
  'ADMIN_CONTABILIDAD',
];
const areas = {
  cuenta: {
    roles: ['CLIENTE'],
    endpoint: '/pedidos/mis-pedidos',
    label: 'Mi cuenta',
  },
  caja: {
    roles: ['EMPLEADO_VENTAS'],
    endpoint: '/admin/ventas/opciones',
    label: 'Caja',
  },
  administracion: {
    roles: administrators,
    endpoint: '/admin/tablas',
    label: 'Administración',
  },
  empleado: {
    roles: ['EMPLEADO_TALENTO_HUMANO'],
    endpoint: '/talento/mi-asistencia',
    label: 'Mi asistencia',
  },
};
const actions = {
  'pedidos:consultar': ['cuenta', 'GET', '/pedidos/mis-pedidos'],
  'perfil:consultar': ['cuenta', 'GET', '/mi-perfil'],
  'facturas:consultar': ['cuenta', 'GET', '/mis-facturas'],
  'caja:consultar': ['caja', 'GET', '/admin/ventas/opciones'],
  'erp:consultar': ['administracion', 'GET', '/admin/tablas'],
  'asistencia:consultar': ['empleado', 'GET', '/talento/mi-asistencia'],
};

export default class PermissionsService extends Service {
  @service session;

  redirectFor(route) {
    if (!this.session.active) return 'login';
    if (this.session.passwordChangeRequired) return 'cambiar-clave';
    if (!this.canVisit(route)) return 'acceso-denegado';
    return null;
  }

  canVisit(route) {
    if (
      !Object.hasOwn(areas, route) ||
      !this.session.active ||
      this.session.passwordChangeRequired
    )
      return false;
    const { roles, endpoint } = areas[route];
    return (
      roles.includes(this.session.user.rol) && !this.restricted('GET', endpoint)
    );
  }

  restricted(method, path) {
    const canonical = path
      .split('?')[0]
      .split('/')
      .map((segment) =>
        /^(?:\d+|[\da-f-]{36})$/i.test(segment) ? ':id' : segment.toLowerCase(),
      )
      .join('/');
    return this.session.restrictions.includes(
      'ACL:' + method + ':' + canonical,
    );
  }

  canPerform(action) {
    if (!Object.hasOwn(actions, action)) return false;
    const [route, method, path] = actions[action];
    return this.canVisit(route) && !this.restricted(method, path);
  }

  get links() {
    return Object.entries(areas)
      .filter(([route]) => this.canVisit(route))
      .map(([route, { label }]) => ({ route, label }));
  }

  landing(requested) {
    if (this.session.passwordChangeRequired) return 'cambiar-clave';
    if (requested === 'checkout') return requested;
    if (this.canVisit(requested)) return requested;
    if (this.links.length) return this.links[0].route;
    return this.session.active ? 'acceso-denegado' : 'index';
  }
}
