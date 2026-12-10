const decimalInput = (value) => String(value).trim().replace(',', '.');

function fixed(input, scale, integerDigits = 8) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(decimalInput(input));
  if (
    !match ||
    match[1].length > integerDigits ||
    (match[2]?.length ?? 0) > scale
  ) {
    throw new Error('Revisa la precisión y el formato decimal.');
  }
  return BigInt(match[1] + (match[2] ?? '').padEnd(scale, '0'));
}

function round(value, divisor) {
  return (value + divisor / 2n) / divisor;
}

export function purchaseDecimal(value, scale, trim = true) {
  const digits = String(value).padStart(scale + 1, '0');
  const fraction = digits.slice(-scale);
  return (digits.slice(0, -scale) + '.' + fraction).replace(
    trim ? /\.?0+$/ : /$^/,
    '',
  );
}

export function purchaseOrder(proveedorId, tax, rows) {
  if (!proveedorId || !rows.length || rows.length > 100) {
    throw new Error('Selecciona un proveedor y entre 1 y 100 renglones.');
  }
  const rate = fixed(tax, 2);
  if (rate > 10000n) throw new Error('El impuesto debe estar entre 0 y 100 %.');

  const seen = new Set();
  const lines = rows.map(({ insumo, unit, quantity, price }) => {
    if (!insumo || !unit || seen.has(insumo.insumo_id)) {
      throw new Error('Selecciona insumos distintos y confirma cada unidad.');
    }
    seen.add(insumo.insumo_id);
    const amount = fixed(quantity, 3);
    const cost = fixed(price, 4);
    const factor = fixed(unit.factor ?? '1', 4, 10);
    if (!amount || !factor)
      throw new Error('La cantidad y el factor deben ser positivos.');
    const converted = amount * factor;
    if (converted % 10000n || converted >= 10000000000000000n) {
      throw new Error(
        'La equivalencia excede la escala o cantidad de la unidad base.',
      );
    }
    const baseQuantity = converted / 10000n;
    const baseCost = round(cost * 100000000n, factor);
    const subtotal = round(amount * cost, 100000n);
    if (round(baseQuantity * baseCost, 1000000000n) !== subtotal) {
      throw new Error('La conversión cambia el subtotal redondeado.');
    }
    return {
      baseQuantity: purchaseDecimal(baseQuantity, 3),
      baseCost: purchaseDecimal(baseCost, 8),
      subtotal,
      item: {
        insumo_id: insumo.insumo_id,
        cantidad: decimalInput(quantity),
        costo_unitario: decimalInput(price),
        ...(unit.presentacion_id
          ? { presentacion_id: unit.presentacion_id }
          : {}),
      },
    };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0n);
  const iva = round(subtotal * rate, 10000n);
  const total = subtotal + iva;
  if (total >= 10000000000n)
    throw new Error('El total excede la precisión monetaria de la orden.');
  return {
    lines,
    subtotal,
    iva,
    total,
    body: {
      proveedor_id: Number(proveedorId),
      tasa_iva: decimalInput(tax),
      items: lines.map((line) => line.item),
    },
  };
}
