const dataset = (name, path, fields, options = {}) => ({
  name,
  path,
  fields,
  ...options,
});
const page = { pageSize: 25 };
const orders = [
  'numero_pedido',
  'estado_pedido.nombre',
  'canal',
  'tipo_servicio',
  'total',
  'creado_en',
];
export const workspaces = {
  cuenta: [
    dataset(
      'Perfil',
      '/mi-perfil',
      ['nombres', 'apellidos', 'email', 'telefono'],
      { shape: 'object' },
    ),
    dataset(
      'Direcciones',
      '/mi-perfil',
      ['alias', 'calle_principal', 'calle_secundaria', 'numeracion', 'sector'],
      { key: 'direccion_cliente' },
    ),
    dataset('Mis pedidos', '/pedidos/mis-pedidos', orders),
    dataset('Mis comprobantes internos', '/mis-facturas', [
      'establecimiento',
      'punto_emision',
      'secuencial',
      'pedido.numero_pedido',
      'total',
    ]),
  ],
  caja: [
    dataset('Turnos', '/admin/ventas/turnos', [
      'turno_caja_id',
      'caja.nombre',
      'estado',
      'monto_apertura',
    ]),
    dataset('Pedidos', '/admin/ventas/pedidos', orders, {
      ...page,
      search: true,
      channel: true,
      details: ['cobrado', 'saldo'],
    }),
    dataset(
      'Productos para caja',
      '/admin/ventas/opciones',
      ['producto_id', 'nombre', 'precio'],
      { key: 'productos' },
    ),
  ],
  ADMIN_COMPRAS: [
    dataset(
      'Órdenes',
      '/admin/compras/ordenes',
      ['numero', 'proveedor.razon_social', 'estado', 'total'],
      {
        ...page,
        details: ['fecha_emision', 'fecha_entrega_esperada', 'subtotal', 'iva'],
      },
    ),
    dataset(
      'Proveedores',
      '/admin/compras/opciones',
      ['proveedor_id', 'razon_social'],
      { key: 'proveedores' },
    ),
    dataset(
      'Insumos de compra',
      '/admin/compras/opciones',
      ['insumo_id', 'nombre', 'unidad_medida.codigo'],
      { key: 'insumos' },
    ),
  ],
  ADMIN_INVENTARIO: [
    dataset(
      'Kardex',
      '/admin/inventario/kardex',
      ['kardex_id', 'insumo.nombre', 'bodega.nombre', 'tipo', 'cantidad'],
      page,
    ),
    dataset(
      'Existencias',
      '/admin/inventario/resumen',
      ['insumo.nombre', 'bodega.nombre', 'cantidad'],
      { key: 'stock' },
    ),
    dataset(
      'Lotes de insumos',
      '/admin/inventario/resumen',
      ['lote_id', 'insumo.nombre', 'cantidad_actual', 'fecha_caducidad'],
      { key: 'lotes' },
    ),
    dataset('Presentaciones', '/admin/inventario/presentaciones', [
      'presentacion_id',
      'insumo.nombre',
      'nombre',
      'factor',
    ]),
    dataset(
      'Productos terminados',
      '/admin/inventario/terminados',
      ['producto_id', 'nombre', 'almacenable'],
      { key: 'productos' },
    ),
    dataset(
      'Lotes de producción',
      '/admin/inventario/terminados',
      [
        'lote_producto_id',
        'producto.nombre',
        'bodega.nombre',
        'cantidad_actual',
        'fecha_caducidad',
      ],
      { key: 'lotes' },
    ),
  ],
  ADMIN_TALENTO_HUMANO: [
    dataset(
      'Personal',
      '/admin/talento/empleado',
      ['empleado_id', 'nombres', 'apellidos', 'estado'],
      { ...page, search: true },
    ),
    dataset(
      'Asistencia',
      '/admin/talento/asistencia',
      ['asistencia_id', 'fecha', 'estado', 'horas_trabajadas'],
      page,
    ),
    dataset(
      'Cargos',
      '/admin/talento/cargo',
      ['cargo_id', 'nombre', 'area', 'activo'],
      page,
    ),
    dataset(
      'Contratos',
      '/admin/talento/contrato',
      [
        'contrato_id',
        'empleado_id',
        'tipo',
        'fecha_inicio',
        'fecha_fin',
        'horas_semana',
      ],
      page,
    ),
    dataset(
      'Turnos de personal',
      '/admin/talento/turno',
      ['turno_id', 'nombre', 'hora_inicio', 'hora_fin'],
      page,
    ),
    dataset('Períodos de nómina', '/admin/nomina/periodos', [
      'periodo_id',
      'anio',
      'mes',
      'estado',
    ]),
    dataset(
      'Roles de pago',
      '/admin/nomina/roles',
      [
        'rol_pago_id',
        'empleado.nombres',
        'empleado.apellidos',
        'estado',
        'neto_pagar',
      ],
      page,
    ),
  ],
  ADMIN_CONTABILIDAD: [
    dataset('Plan de cuentas', '/admin/contabilidad/cuentas', [
      'codigo',
      'nombre',
      'tipo',
      'acepta_movimiento',
    ]),
    dataset('Períodos contables', '/admin/contabilidad/periodos', [
      'mes',
      'cerrado',
      'actualizado_en',
    ]),
  ],
  SUPER_ADMIN: [
    dataset(
      'Módulos de seguridad',
      '/admin/seguridad/opciones',
      ['modulo_id', 'codigo', 'nombre'],
      { key: 'modules' },
    ),
    dataset(
      'Actividad',
      '/admin/seguridad/actividad',
      ['evento_id', 'tipo', 'fecha', 'usuario_id'],
      { pageSize: 50 },
    ),
    dataset(
      'Usuarios',
      '/admin/seguridad/usuarios',
      ['usuario_id', 'nombres', 'apellidos', 'rol.nombre', 'activo'],
      { pageSize: 50, search: true },
    ),
    dataset('Permisos', '/admin/seguridad/permisos', [
      'permiso_id',
      'codigo',
      'nombre',
      'modulo_id',
    ]),
  ],
};
workspaces.ADMIN_VENTAS = workspaces.caja;
export const workspaceReads = new Map(
  Object.values(workspaces)
    .flat()
    .map(({ path, pageSize, search, channel }) => [
      'GET ' + path,
      [
        ...(pageSize ? ['page'] : []),
        ...(search ? ['q'] : []),
        ...(channel ? ['canal'] : []),
      ],
    ]),
);
export function workspaceRows(dataset, payload) {
  const rows =
    dataset.shape === 'object'
      ? [payload]
      : dataset.key
        ? payload?.[dataset.key]
        : dataset.pageSize
          ? payload?.rows
          : payload;
  if (
    !Array.isArray(rows) ||
    rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))
  ) {
    throw new Error('Formato de respuesta inesperado');
  }
  return rows.map((row) =>
    dataset.fields.map((field) => {
      const value = field.split('.').reduce((data, key) => data?.[key], row);
      if (typeof value === 'boolean') return value ? 'Sí' : 'No';
      return typeof value === 'string' || typeof value === 'number'
        ? String(value)
        : '—';
    }),
  );
}
