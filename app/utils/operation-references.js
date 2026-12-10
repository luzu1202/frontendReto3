import { deliverySectors } from './delivery-sectors';
const sales = '/admin/ventas/opciones';
const inventory = '/admin/inventario/resumen';
const orders = '/admin/compras/ordenes';
const payroll = '/admin/nomina/';
const staff = '/admin/talento/';

const source = (label, path, list, id, text, options = {}) => ({
  label,
  path,
  list,
  id,
  text,
  ...options,
});
const person = (row) => [row.nombres, row.apellidos].filter(Boolean).join(' ');
const number = (row) => row.numero ?? row.numero_pedido;
const references = {
  usuario: source(
    'Usuario',
    '/admin/seguridad/usuarios',
    'rows',
    'usuario_id',
    person,
    { query: { page: 1 } },
  ),
  caja_id: source('Caja', sales, 'cajas', 'caja_id', (row) => row.nombre, {
    automatic: true,
  }),
  empleado_id: source(
    'Empleado',
    staff + 'empleado',
    'rows',
    'empleado_id',
    person,
    { query: { page: 1 } },
  ),
  empleados: source(
    'Empleado',
    staff + 'empleado',
    'rows',
    'empleado_id',
    person,
    { query: { page: 1 }, multiple: true },
  ),
  turno_caja_id: source(
    'Turno abierto',
    sales,
    'turnos',
    'turno_caja_id',
    (row) => [row.caja?.nombre, row.apertura].filter(Boolean).join(' · '),
    { automatic: true },
  ),
  mesa_id: source(
    'Mesa',
    sales,
    'mesas',
    'mesa_id',
    (row) => row.nombre ?? row.numero,
  ),
  metodo_id: source(
    'Método de pago',
    sales,
    'metodos',
    'metodo_id',
    (row) => row.nombre,
    { filter: (row) => row.tipo === 'EFECTIVO' },
  ),
  producto_id: source(
    'Producto',
    sales,
    'productos',
    'producto_id',
    (row) => row.nombre,
  ),
  promocion_id: source(
    'Promoción',
    '/promociones/vigentes',
    null,
    'promocion_id',
    (row) => row.nombre,
    { public: true },
  ),
  zona_id: source(
    'Zona',
    '/catalogos',
    'zonas',
    'zona_id',
    (row) => row.nombre,
    { public: true },
  ),
  lote_id: source('Lote de insumo', inventory, 'lotes', 'lote_id', (row) =>
    [
      row.insumo?.nombre,
      row.codigo_lote,
      row.bodega?.nombre,
      row.fecha_caducidad,
    ]
      .filter(Boolean)
      .join(' · '),
  ),
  lote_producto_id: source(
    'Lote terminado',
    '/admin/inventario/terminados',
    'lotes',
    'lote_producto_id',
    (row) =>
      [
        row.producto?.nombre,
        row.codigo,
        row.bodega?.nombre,
        row.fecha_caducidad,
      ]
        .filter(Boolean)
        .join(' · '),
  ),
  periodo_id: source(
    'Período de nómina',
    payroll + 'periodos',
    null,
    'periodo_id',
    (row) => [row.mes + '/' + row.anio, row.estado].join(' · '),
  ),
  roles: source(
    'Roles de pago',
    payroll + 'roles',
    'rows',
    'rol_pago_id',
    (row) =>
      [person(row.empleado ?? {}), row.estado, row.neto_pagar]
        .filter(Boolean)
        .join(' · '),
    { query: { page: 1 }, multiple: true },
  ),
  cuenta_debe_id: source(
    'Cuenta del debe',
    '/admin/contabilidad/cuentas',
    null,
    'cuenta_id',
    (row) => row.codigo + ' · ' + row.nombre,
    { filter: (row) => row.acepta_movimiento && row.activa !== false },
  ),
  cuenta_haber_id: source(
    'Cuenta del haber',
    '/admin/contabilidad/cuentas',
    null,
    'cuenta_id',
    (row) => row.codigo + ' · ' + row.nombre,
    { filter: (row) => row.acepta_movimiento && row.activa !== false },
  ),
};

export function referenceFor(operation, field, values) {
  const path = operation.path;
  if (field === 'sector' && path.startsWith('/mi-perfil/direcciones'))
    return source(
      'Sector de entrega',
      '/catalogos',
      'zonas',
      'key',
      (row) => row.name + ' · ' + row.zoneName,
      { public: true, project: deliverySectors },
    );
  if (field === 'id') {
    if (path.startsWith('/mi-perfil/direcciones'))
      return source(
        'Dirección propia',
        '/mi-perfil',
        'direccion_cliente',
        'direccion_id',
        (row) => [row.alias, row.calle_principal].filter(Boolean).join(' · '),
      );
    if (path.startsWith(orders))
      return source('Orden de compra', orders, 'rows', 'orden_id', number, {
        query: { page: 1 },
      });
    if (path.startsWith('/admin/ventas/pedidos'))
      return source(
        'Pedido',
        '/admin/ventas/pedidos',
        'rows',
        'pedido_id',
        number,
        { query: { page: 1 } },
      );
    if (path.startsWith('/admin/ventas/turnos'))
      return references.turno_caja_id;
    if (path.startsWith(staff))
      return source(
        'Registro de asistencia',
        staff + 'asistencia',
        'rows',
        'asistencia_id',
        (row) =>
          [person(row.empleado ?? {}), row.fecha, row.estado]
            .filter(Boolean)
            .join(' · '),
        { query: { page: 1 } },
      );
    if (path.startsWith('/admin/seguridad/sesiones'))
      return source(
        'Sesión activa',
        values.usuario ? '/admin/seguridad/sesiones' : null,
        'rows',
        'sesion_id',
        (row) => row.inicio,
        {
          query: { usuario: values.usuario },
          filter: (row) => row.resultado === 'EXITO' && !row.fin,
        },
      );
    if (path.startsWith('/admin/contabilidad/asientos')) {
      const year = new Date().getFullYear();
      return source(
        'Asiento contable',
        '/admin/contabilidad/libros/diario',
        'rows',
        'asiento_id',
        (row) =>
          [row.numero, row.glosa, row.estado].filter(Boolean).join(' · '),
        { query: { desde: year + '-01-01', hasta: year + '-12-31' } },
      );
    }
  }
  if (field === 'orden_detalle_id')
    return source(
      'Renglón de la orden',
      values.id ? orders : null,
      'rows',
      'orden_detalle_id',
      (row) => row.insumo?.nombre,
      {
        query: { page: 1 },
        project: (rows) =>
          rows.find((row) => String(row.orden_id) === values.id)
            ?.orden_compra_detalle ?? [],
      },
    );
  if (field === 'opciones')
    return source(
      'Modificadores del producto',
      values.producto_id ? sales : null,
      'productos',
      'opcion_id',
      (row) => row.nombre,
      {
        multiple: true,
        project: (rows) =>
          rows
            .find((row) => String(row.producto_id) === values.producto_id)
            ?.producto_grupo_modificador?.flatMap(
              ({ grupo_modificador }) => grupo_modificador.opcion_modificador,
            ) ?? [],
      },
    );
  if (field === 'empleado_id' && path.startsWith('/admin/ventas'))
    return source(
      'Empleado asignado',
      sales,
      'empleados',
      'empleado_id',
      person,
      { automatic: true },
    );
  if (field === 'producto_id' && path.startsWith('/admin/inventario'))
    return source(
      'Producto almacenable',
      '/admin/inventario/terminados',
      'productos',
      'producto_id',
      (row) => row.nombre,
      { filter: (row) => row.almacenable },
    );
  return Object.hasOwn(references, field) ? references[field] : null;
}
