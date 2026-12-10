import { module, test } from 'qunit';
import {
  checkoutItems,
  checkoutUnits,
  optionField,
} from 'frontend-reto3/utils/checkout-items';
import { deliverySectors } from 'frontend-reto3/utils/delivery-sectors';

const group = {
  grupo_id: 9,
  nombre: 'Sabor de gaseosa',
  min_selecciones: 1,
  max_selecciones: 1,
  opcion_modificador: [{ opcion_id: 1 }, { opcion_id: 2 }],
};
const line = (quantity) => ({
  id: 7,
  quantity,
  product: { name: 'Combo clásico' },
  groups: [group],
  units: checkoutUnits(quantity, [group]),
});

module('Checkout modifiers and delivery sectors', function () {
  test('preserves each unit flavor and groups identical configurations', function (assert) {
    for (const quantity of [1, 2, 3]) {
      const form = new FormData();
      for (let unit = 1; unit <= quantity; unit++)
        form.append(optionField(7, unit, 9), unit === 2 ? '2' : '1');
      assert.deepEqual(checkoutItems([line(quantity)], form), [
        { producto_id: 7, cantidad: quantity === 3 ? 2 : 1, opciones: [1] },
        ...(quantity > 1
          ? [{ producto_id: 7, cantidad: 1, opciones: [2] }]
          : []),
      ]);
    }
  });

  test('validates limits and option membership per unit', function (assert) {
    const form = new FormData();
    form.append(optionField(7, 1, 9), '1');
    assert.throws(() => checkoutItems([line(2)], form), /unidad 2/);
    form.append(optionField(7, 2, 9), '999');
    assert.throws(() => checkoutItems([line(2)], form), /unidad 2/);
    form.append(optionField(7, 1, 9), '2');
    assert.throws(() => checkoutItems([line(2)], form), /unidad 1/);
  });

  test('maps sectors back to active zones without assuming a name is unique', function (assert) {
    const sectors = deliverySectors([
      {
        zona_id: 1,
        nombre: 'Norte',
        sectores: ' Centro, , Barrio ',
        activa: true,
        costo_envio: 1,
      },
      {
        zona_id: 2,
        nombre: 'Sur',
        sectores: 'Centro',
        activa: true,
        costo_envio: 2,
      },
      { zona_id: 3, nombre: 'Oeste', sectores: 'Oculto', activa: false },
    ]);
    assert.deepEqual(
      sectors.map(({ key, zoneId }) => [key, zoneId]),
      [
        ['1:Centro', 1],
        ['1:Barrio', 1],
        ['2:Centro', 2],
      ],
    );
  });
});
