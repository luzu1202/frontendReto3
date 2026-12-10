export function checkoutUnits(quantity, groups) {
  return groups.length
    ? Array.from({ length: quantity }, (_, index) => index + 1)
    : [];
}

export function optionField(product, unit, group) {
  return ['option', product, unit, group].join('-');
}

export function checkoutItems(lines, form) {
  const items = [];
  for (const line of lines) {
    if (!line.groups.length) {
      items.push({
        producto_id: line.id,
        cantidad: line.quantity,
        opciones: [],
      });
      continue;
    }

    const configurations = new Map();
    for (const unit of line.units) {
      const options = line.groups
        .flatMap((group) => {
          const selected = form
            .getAll(optionField(line.id, unit, group.grupo_id))
            .map(Number);
          const valid = new Set(
            group.opcion_modificador.map(({ opcion_id }) => opcion_id),
          );
          if (
            selected.length < group.min_selecciones ||
            selected.length > group.max_selecciones ||
            selected.some((id) => !valid.has(id)) ||
            new Set(selected).size !== selected.length
          ) {
            throw new Error(
              line.product.name +
                ', unidad ' +
                unit +
                ': selecciona entre ' +
                group.min_selecciones +
                ' y ' +
                group.max_selecciones +
                ' opciones de ' +
                group.nombre +
                '.',
            );
          }
          return selected;
        })
        .sort((a, b) => a - b);
      const key = options.join(',');
      const item = configurations.get(key);
      if (item) item.cantidad++;
      else
        configurations.set(key, {
          producto_id: line.id,
          cantidad: 1,
          opciones: options,
        });
    }
    items.push(...configurations.values());
  }
  if (items.length > 50)
    throw new Error(
      'El pedido supera el límite de 50 configuraciones diferentes. Divide la compra.',
    );
  return items;
}
