import { module, test } from 'qunit';
import {
  purchaseDecimal,
  purchaseOrder,
} from 'frontend-reto3/utils/purchase-order';

const base = { factor: '1' };
const kg = { factor: '1000', presentacion_id: 23 };
const row = (quantity, price, unit, id = 1) => ({
  insumo: { insumo_id: id },
  quantity,
  price,
  unit,
});

module('Purchase order calculation', function () {
  test('uses the presentation price exactly once', function (assert) {
    for (const [quantity, total] of [
      ['1', 800n],
      ['10', 8000n],
      ['100', 80000n],
      ['1.25', 1000n],
    ]) {
      const result = purchaseOrder(1, '0', [row(quantity, '8', kg)]);
      assert.strictEqual(result.total, total);
      assert.strictEqual(result.lines[0].baseCost, '0.008');
      assert.deepEqual(result.body.items, [
        {
          insumo_id: 1,
          cantidad: quantity,
          costo_unitario: '8',
          presentacion_id: 23,
        },
      ]);
    }
  });
  test('sums base-unit lines and rounds the tax once', function (assert) {
    const result = purchaseOrder(1, '15', [
      row('10000', '0.008', base),
      row('500', '0.002', base, 8),
    ]);
    assert.strictEqual(result.subtotal, 8100n);
    assert.strictEqual(result.iva, 1215n);
    assert.strictEqual(purchaseDecimal(result.total, 2, false), '93.15');
    assert.false('presentacion_id' in result.body.items[0]);
    assert.strictEqual(
      purchaseOrder(1, '15', [row('3', '2.50', base)]).iva,
      113n,
    );
  });
  test('rejects duplicates, missing units and unrepresentable conversions', function (assert) {
    assert.throws(() => purchaseOrder(1, '0', [row('1', '8', null)]), /unidad/);
    assert.throws(
      () => purchaseOrder(1, '0', [row('1', '8', kg), row('2', '8', kg)]),
      /distintos/,
    );
    assert.throws(
      () => purchaseOrder(1, '0', [row('0.001', '8', { factor: '0.1' })]),
      /equivalencia/,
    );
  });
});
