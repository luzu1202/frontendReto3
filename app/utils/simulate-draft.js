const positiveMoney = (value) =>
  /^\d{1,8}(?:\.\d{1,2})?$/.test(value) && Number(value) > 0;
export function simulateDraft(role, body) {
  if (role === 'ADMIN_TALENTO_HUMANO' && !positiveMoney(body.monto)) {
    throw new Error('Indica un monto positivo con máximo dos decimales.');
  }
  if (
    role === 'SUPER_ADMIN' &&
    (!Array.isArray(body.roles) ||
      body.roles.length > 60 ||
      !/^\/(admin|talento)(?:\/(?:[a-z][a-z\d_-]*|:id))+$/.test(body.ruta) ||
      body.ruta.startsWith('/admin/seguridad'))
  )
    throw new Error('La ruta o los roles no son válidos.');
  if (role !== 'ADMIN_CONTABILIDAD') return { ...body };
  const { cuenta_debe_id, cuenta_haber_id, monto, ...header } = body;
  if (cuenta_debe_id === cuenta_haber_id || !positiveMoney(monto)) {
    throw new Error('Indica dos cuentas distintas y un monto positivo.');
  }
  return {
    ...header,
    lineas: [
      { cuenta_id: cuenta_debe_id, debe: monto },
      { cuenta_id: cuenta_haber_id, haber: monto },
    ],
  };
}
