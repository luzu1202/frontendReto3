import {
  administrativePayload,
  payrollReviewFields,
} from './administrative-payload';
const publicReads = new Set(['/pedidos/opciones', '/pedidos/metodos']);
const privateWrites = {
  POST: /^\/(?:mi-perfil\/direcciones|pedidos|admin\/ventas\/(?:cotizar|turnos|pedidos(?:\/[1-9]\d{0,17}\/pagos)?)|admin\/compras\/ordenes(?:\/[1-9]\d{0,17}\/recepcion)?|admin\/inventario\/(?:ajustes|mermas|terminados\/(?:producir|merma)))$/,
  PUT: /^\/(?:mi-perfil(?:\/direcciones\/[1-9]\d{0,17})?|admin\/compras\/ordenes\/[1-9]\d{0,17})$/,
  PATCH:
    /^\/admin\/(?:ventas\/(?:turnos\/[1-9]\d{0,17}\/cerrar|pedidos\/[1-9]\d{0,17}\/estado)|compras\/ordenes\/[1-9]\d{0,17}\/estado)$/,
};
export function commercialAccess(method, path) {
  if (method === 'GET' && publicReads.has(path)) return 'public';
  if (
    method === 'GET' &&
    /^\/admin\/talento\/asistencia\/[1-9]\d{0,17}\/historial$/.test(path)
  )
    return 'private';
  if (method === 'GET' && path === '/admin/seguridad/sesiones')
    return 'private';
  if (
    method === 'POST' &&
    /^\/admin\/seguridad\/sesiones\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\/revocar$/i.test(
      path,
    )
  )
    return 'private';
  if (method === 'POST' && ['/pedidos', '/pedidos/cotizar'].includes(path))
    return 'optional';
  if (method === 'POST' && path === '/pedidos/seguimiento') return 'public';
  if (
    method === 'POST' &&
    /^\/admin\/(?:nomina\/(?:novedades|borradores|revision|liquidacion|aprobar|pagar|cerrar)|contabilidad\/asientos(?:\/[1-9]\d{0,17}\/(?:aprobar|mayorizar))?)$/.test(
      path,
    )
  )
    return 'private';
  if (
    method === 'GET' &&
    /^\/admin\/contabilidad\/(?:asientos\/[1-9]\d{0,17}|libros\/diario)$/.test(
      path,
    )
  )
    return 'private';
  return Object.hasOwn(privateWrites, method) &&
    privateWrites[method].test(path)
    ? 'private'
    : null;
}
const op = (title, method, path, fields, shape) => ({
  title,
  method,
  path,
  fields: fields.split(' '),
  shape,
});
const sale =
  'tipo_servicio:RETIRO,MESA,DOMICILIO turno_caja_id:#? mesa_id:#? producto_id:# cantidad:# opciones:list? promocion_id:#? zona_id:#? direccion_entrega:text? notas:text?';
const order =
  'proveedor_id:# insumo_id:# cantidad:decimal costo_unitario:decimal presentacion_id:#? tasa_iva:decimal?';
const address =
  'alias:text calle_principal:text calle_secundaria:text? numeracion:text? sector:text referencia:text?';
export const commercialForms = {
  SUPER_ADMIN: [
    op(
      'Consultar sesiones por usuario',
      'GET',
      '/admin/seguridad/sesiones',
      'usuario:#',
    ),
    op(
      'Revocar sesión de prueba',
      'POST',
      '/admin/seguridad/sesiones/:id/revocar',
      'id:uuid usuario:# motivo:text',
    ),
  ],
  ADMIN_TALENTO_HUMANO: [
    op(
      'Consultar historial de asistencia',
      'GET',
      '/admin/talento/asistencia/:id/historial',
      'id:id',
    ),
    op(
      'Pagar obligación simulada',
      'POST',
      '/admin/nomina/pagar',
      'roles:list obligacion:salary,iess,provisions referencia:text',
    ),
    op(
      'Cerrar período de nómina',
      'POST',
      '/admin/nomina/cerrar',
      'periodo_id:# referencia:text',
    ),
    op(
      'Registrar novedad',
      'POST',
      '/admin/nomina/novedades',
      'periodo_id:# empleado_id:# codigo:BONIFICACION,COMISION,ANTICIPO,DESCUENTO_AUT monto:decimal referencia:text motivo:text',
    ),
    op(
      'Generar borrador de nómina',
      'POST',
      '/admin/nomina/borradores',
      'periodo_id:# empleados:list',
    ),
    op(
      'Revisar nómina y beneficios',
      'POST',
      '/admin/nomina/revision',
      payrollReviewFields,
      'payrollReview',
    ),
    op(
      'Liquidar nómina',
      'POST',
      '/admin/nomina/liquidacion',
      payrollReviewFields,
      'payrollFinalize',
    ),
    op(
      'Aprobar rol de pago',
      'POST',
      '/admin/nomina/aprobar',
      'roles:list referencia:text',
    ),
  ],
  ADMIN_CONTABILIDAD: [
    op(
      'Crear asiento manual',
      'POST',
      '/admin/contabilidad/asientos',
      'fecha:date glosa:text cuenta_debe_id:# cuenta_haber_id:# monto:decimal',
      'journal',
    ),
    op(
      'Aprobar asiento manual',
      'POST',
      '/admin/contabilidad/asientos/:id/aprobar',
      'id:id',
    ),
    op(
      'Mayorizar asiento manual',
      'POST',
      '/admin/contabilidad/asientos/:id/mayorizar',
      'id:id',
    ),
    op('Consultar asiento', 'GET', '/admin/contabilidad/asientos/:id', 'id:id'),
    op(
      'Consultar libro diario',
      'GET',
      '/admin/contabilidad/libros/diario',
      'desde:date hasta:date',
    ),
  ],
  cuenta: [
    op(
      'Actualizar perfil de prueba',
      'PUT',
      '/mi-perfil',
      'nombres:text apellidos:text telefono:text? tipo_identificacion:CEDULA,RUC,PASAPORTE? identificacion:text?',
    ),
    op('Agregar dirección', 'POST', '/mi-perfil/direcciones', address),
    op(
      'Editar dirección propia',
      'PUT',
      '/mi-perfil/direcciones/:id',
      'id:id ' + address,
    ),
  ],
  caja: [
    op(
      'Abrir turno',
      'POST',
      '/admin/ventas/turnos',
      'caja_id:# empleado_id:# monto_apertura:decimal',
    ),
    op('Cotizar venta', 'POST', '/admin/ventas/cotizar', sale, 'sale'),
    op('Crear venta', 'POST', '/admin/ventas/pedidos', sale, 'sale'),
    op(
      'Cambiar estado',
      'PATCH',
      '/admin/ventas/pedidos/:id/estado',
      'id:id estado:CONFIRMADO,EN_PREPARACION,LISTO,ENTREGADO,EN_CAMINO,CANCELADO',
    ),
    op(
      'Registrar efectivo de prueba',
      'POST',
      '/admin/ventas/pedidos/:id/pagos',
      'id:id metodo_id:# monto:decimal turno_caja_id:# referencia:text',
    ),
    op(
      'Cerrar turno',
      'PATCH',
      '/admin/ventas/turnos/:id/cerrar',
      'id:id monto_cierre_declarado:decimal',
    ),
  ],
  ADMIN_COMPRAS: [
    op('Crear orden', 'POST', '/admin/compras/ordenes', order, 'purchase'),
    op(
      'Editar orden borrador',
      'PUT',
      '/admin/compras/ordenes/:id',
      'id:id ' + order,
      'purchase',
    ),
    op(
      'Enviar orden',
      'PATCH',
      '/admin/compras/ordenes/:id/estado',
      'id:id estado:ENVIADA,CANCELADA',
    ),
    op(
      'Recibir orden',
      'POST',
      '/admin/compras/ordenes/:id/recepcion',
      'id:id orden_detalle_id:idValue cantidad:decimal codigo_lote:text fecha_caducidad:date',
      'receipt',
    ),
  ],
  ADMIN_INVENTARIO: [
    op(
      'Ajustar lote',
      'POST',
      '/admin/inventario/ajustes',
      'lote_id:idValue tipo:POSITIVO,NEGATIVO cantidad:decimal motivo:text',
    ),
    op(
      'Registrar merma de insumo',
      'POST',
      '/admin/inventario/mermas',
      'lote_id:idValue cantidad:decimal motivo:CADUCIDAD,DANO,ERROR_PREPARACION,DEVOLUCION_CLIENTE,OTRO observacion:text?',
    ),
    op(
      'Producir lote terminado',
      'POST',
      '/admin/inventario/terminados/producir',
      'producto_id:# porciones:# fecha_caducidad:date',
    ),
    op(
      'Registrar merma de producto',
      'POST',
      '/admin/inventario/terminados/merma',
      'lote_producto_id:idValue cantidad:# motivo:text',
    ),
  ],
};
commercialForms.ADMIN_VENTAS = commercialForms.caja;
export function fieldSpec(field) {
  const [name, rule] = field.split(':');
  const optional = rule.endsWith('?');
  const kind = optional ? rule.slice(0, -1) : rule;
  return {
    name,
    kind,
    optional,
    choices: kind.includes(',') ? kind.split(',') : null,
  };
}
export function commercialPayload(operation, values) {
  let path = operation.path;
  const body = {};
  let routeId;
  for (const field of operation.fields) {
    const { name, kind, optional, choices } = fieldSpec(field);
    const selected =
      kind === 'list' && values.getAll
        ? values.getAll(name).join(',')
        : values.get(name);
    const value = String(selected ?? '').trim();
    if (!value && optional) continue;
    if (!value) throw new Error('Completa ' + name);
    const id = /^[1-9]\d{0,17}$/;
    if (kind === 'uuid') {
      if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value))
        throw new Error('UUID inválido');
      routeId = value;
      continue;
    }
    if (kind === 'id') {
      if (!id.test(value)) throw new Error('ID inválido');
      routeId = value;
      continue;
    }
    if (
      (kind === '#' || kind === 'idValue') &&
      (!id.test(value) ||
        (kind === '#' && !Number.isSafeInteger(Number(value))))
    )
      throw new Error('Identificador o cantidad inválida en ' + name);
    if (kind === 'decimal' && !/^\d{1,8}(\.\d{1,4})?$/.test(value))
      throw new Error('Decimal inválido en ' + name);
    if (kind === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value))
      throw new Error('Fecha inválida');
    if (choices && !choices.includes(value))
      throw new Error('Opción inválida en ' + name);
    if (
      kind === 'list' &&
      !value
        .split(',')
        .every((x) => id.test(x.trim()) && Number.isSafeInteger(Number(x)))
    )
      throw new Error('Opciones inválidas');
    body[name] =
      kind === '#'
        ? Number(value)
        : kind === 'list'
          ? value.split(',').map(Number)
          : value;
  }
  if (
    operation.path.startsWith('/mi-perfil/direcciones') &&
    body.sector?.includes(':')
  ) {
    const [zone, ...parts] = body.sector.split(':');
    body.zona_id = Number(zone);
    body.sector = parts.join(':');
  }
  if (routeId) path = path.replace(':id', routeId);
  const groups = {
    sale: ['producto_id', 'cantidad', 'opciones'],
    purchase: ['insumo_id', 'cantidad', 'costo_unitario', 'presentacion_id'],
    receipt: ['orden_detalle_id', 'cantidad', 'codigo_lote', 'fecha_caducidad'],
  };
  const keys = groups[operation.shape];
  if (keys) {
    const item = {};
    for (const key of keys)
      if (Object.hasOwn(body, key)) {
        item[key] = body[key];
        delete body[key];
      }
    if (operation.shape === 'sale') item.opciones ??= [];
    body.items = [item];
  }
  return {
    path,
    body: administrativePayload(operation.shape, body),
    method: operation.method,
  };
}
