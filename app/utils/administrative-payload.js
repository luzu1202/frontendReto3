export const payrollReviewFields =
  'periodo_id:# empleados:list referencia:text decimo_13:MENSUAL,ACUMULADO decimo_14:MENSUAL,ACUMULADO fondo_reserva:EMPLEADO,IESS? base_imponible_anual:decimal';
export function administrativePayload(shape, body) {
  if (shape === 'journal') {
    const { fecha, glosa, cuenta_debe_id, cuenta_haber_id, monto } = body;
    if (
      cuenta_debe_id === cuenta_haber_id ||
      Number(monto) <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(monto)
    )
      throw new Error(
        'Indica dos cuentas distintas y un monto positivo de hasta dos decimales.',
      );
    return {
      fecha,
      glosa,
      lineas: [
        { cuenta_id: cuenta_debe_id, debe: monto },
        { cuenta_id: cuenta_haber_id, haber: monto },
      ],
    };
  }
  if (shape === 'payrollReview' || shape === 'payrollFinalize') {
    const {
      periodo_id,
      empleados,
      referencia,
      decimo_13,
      decimo_14,
      fondo_reserva,
      base_imponible_anual,
    } = body;
    if (
      empleados.length !== 1 ||
      !/^\d+(\.\d{1,2})?$/.test(base_imponible_anual)
    )
      throw new Error(
        'Indica un empleado y una base anual de hasta dos decimales.',
      );
    return {
      periodo_id,
      empleados,
      referencia,
      beneficios: {
        decimo_13,
        decimo_14,
        fondo_reserva,
        guardar_configuracion: shape === 'payrollReview',
        referencia_configuracion: referencia,
      },
      proyeccion_tributaria_por_empleado: {
        [empleados[0]]: { base_imponible_anual, referencia },
      },
    };
  }
  return body;
}
