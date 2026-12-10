import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import ReferenceSelect from './reference-select';
import { fn } from '@ember/helper';
import { purchaseDecimal, purchaseOrder } from '../utils/purchase-order';

const blank = (key) => ({
  key,
  insumoId: '',
  unitId: '',
  quantity: '',
  price: '',
});
const selected = (value, current) => String(value) === current;
const money = (value) => '$' + purchaseDecimal(value, 2, false);

export default class PurchaseOrderForm extends Component {
  @service session;
  @service permissions;
  @tracked options = null;
  @tracked loading = false;
  @tracked provider = '';
  @tracked tax = '0';
  @tracked orderId = '';
  @tracked rows = [blank(1)];
  @tracked confirmed = false;
  @tracked busy = false;
  @tracked uncertain = false;
  @tracked error = '';
  @tracked saved = '';
  sequence = 1;

  get editing() {
    return this.args.method === 'PUT';
  }

  get insumos() {
    return (this.options?.insumos ?? []).filter((item) =>
      item.proveedor_insumo?.some(
        (link) => link.activo && String(link.proveedor_id) === this.provider,
      ),
    );
  }

  get fields() {
    const insumos = this.insumos;
    return this.rows.map((row) => {
      const insumo = insumos.find(
        (item) => String(item.insumo_id) === row.insumoId,
      );
      const base = insumo?.unidad_medida?.codigo;
      const units = base
        ? [
            {
              id: 'base',
              label: 'Unidad base (' + base + ')',
              priceUnit: base,
              factor: '1',
            },
            ...(insumo.insumo_presentacion ?? []).map((item) => ({
              id: String(item.presentacion_id),
              label: item.nombre + ' (' + item.factor + ' ' + base + ')',
              priceUnit: item.nombre,
              presentacion_id: item.presentacion_id,
              factor: item.factor,
            })),
          ]
        : [];
      return {
        ...row,
        insumo,
        base,
        unit: units.find((entry) => entry.id === row.unitId),
        units,
      };
    });
  }

  get preview() {
    try {
      return { value: purchaseOrder(this.provider, this.tax, this.fields) };
    } catch (error) {
      return { error: error.message };
    }
  }

  get displayRows() {
    const preview = this.preview.value;
    return this.fields.map((line, index) => ({
      ...line,
      preview: preview?.lines[index],
    }));
  }

  get canAdd() {
    return this.rows.length < 100;
  }
  get canRemove() {
    return this.rows.length > 1;
  }
  get disabled() {
    return (
      this.busy || this.uncertain || !this.confirmed || !this.preview.value
    );
  }

  get orderReferences() {
    return {
      label: 'Orden en borrador',
      path: '/admin/compras/ordenes',
      query: { page: 1 },
      list: 'rows',
      id: 'orden_id',
      text: (row) =>
        [row.numero, row.proveedor?.razon_social].filter(Boolean).join(' · '),
      filter: (row) => row.estado === 'BORRADOR',
    };
  }

  @action async load() {
    this.loading = true;
    this.error = '';
    try {
      const path = '/admin/compras/opciones';
      if (this.permissions.restricted('GET', path))
        throw new Error('La consulta de insumos está restringida.');
      this.options = await this.session.request(path);
    } catch (error) {
      this.error = error.message;
    } finally {
      this.loading = false;
    }
  }

  resetConfirmation() {
    this.confirmed = false;
    this.saved = '';
  }

  @action pickProvider(event) {
    this.provider = event.currentTarget.value;
    this.rows = [blank(++this.sequence)];
    this.resetConfirmation();
  }

  @action update(key, field, event) {
    const value = event.currentTarget.value;
    this.rows = this.rows.map((row) => {
      if (row.key !== key) return row;
      const next = { ...row, [field]: value };
      if (field === 'insumoId') next.unitId = '';
      if (field === 'insumoId' || field === 'unitId') next.price = '';
      return next;
    });
    this.resetConfirmation();
  }

  @action setTax(event) {
    this.tax = event.currentTarget.value;
    this.resetConfirmation();
  }

  @action setOrder(event) {
    this.orderId = event.currentTarget.value.trim();
    this.resetConfirmation();
  }

  @action confirm(event) {
    this.confirmed = event.currentTarget.checked;
  }

  @action add() {
    if (this.canAdd) this.rows = [...this.rows, blank(++this.sequence)];
    this.resetConfirmation();
  }

  @action remove(key) {
    if (this.canRemove) this.rows = this.rows.filter((row) => row.key !== key);
    this.resetConfirmation();
  }

  @action async submit(event) {
    event.preventDefault();
    if (this.disabled) return;
    const method = this.args.method;
    let path = '/admin/compras/ordenes';
    this.error = '';
    if (this.editing) {
      if (!/^[1-9]\d{0,17}$/.test(this.orderId)) {
        this.error = 'Indica un identificador de orden válido.';
        return;
      }
      path += '/' + this.orderId;
    }
    if (this.permissions.restricted(method, path)) {
      this.error = 'Esta operación está restringida para tu cuenta.';
      return;
    }
    this.busy = true;
    try {
      const data = await this.session.request(path, {
        method,
        body: this.preview.value.body,
      });
      this.confirmed = false;
      this.saved =
        'Orden ' +
        data.orden_id +
        ' guardada. Total confirmado por el servidor: $' +
        data.total;
    } catch (error) {
      this.uncertain = !error.status || error.status >= 500;
      this.error = this.uncertain
        ? 'Resultado incierto. Consulta las órdenes antes de reenviar.'
        : error.message;
    } finally {
      this.busy = false;
    }
  }

  <template>
    {{#if this.loading}}
      <p role="status">Cargando proveedores e insumos…</p>
    {{else if this.options}}
      <form data-test-purchase-order {{on "submit" this.submit}}>
        <fieldset disabled={{this.busy}}>
          {{#if this.editing}}
            <ReferenceSelect
              @source={{this.orderReferences}}
              @name="orden"
              @required={{true}}
              @onSelect={{this.setOrder}}
            />
            <p>La edición reemplaza todos los renglones de la orden.</p>
          {{/if}}
          <label class="field">Proveedor
            <select
              required
              {{on "change" this.pickProvider}}
              data-test-purchase-provider
            >
              <option value="">Selecciona un proveedor</option>
              {{#each
                this.options.proveedores key="proveedor_id"
                as |provider|
              }}
                <option
                  value={{provider.proveedor_id}}
                  selected={{selected provider.proveedor_id this.provider}}
                >{{provider.razon_social}}</option>
              {{/each}}
            </select>
          </label>
          {{#each this.displayRows key="key" as |row|}}
            <fieldset>
              <legend>Insumo de la orden</legend>
              <label class="field">Insumo
                <select
                  required
                  {{on "change" (fn this.update row.key "insumoId")}}
                  data-test-purchase-item
                >
                  <option value="">Selecciona un insumo</option>
                  {{#each this.insumos key="insumo_id" as |item|}}
                    <option
                      value={{item.insumo_id}}
                      selected={{selected item.insumo_id row.insumoId}}
                    >{{item.nombre}}</option>
                  {{/each}}
                </select>
              </label>
              <label class="field">Unidad o presentación de compra
                <select
                  required
                  {{on "change" (fn this.update row.key "unitId")}}
                  data-test-purchase-unit
                >
                  <option value="">Selecciona la unidad explícitamente</option>
                  {{#each row.units key="id" as |unit|}}
                    <option
                      value={{unit.id}}
                      selected={{selected unit.id row.unitId}}
                    >{{unit.label}}</option>
                  {{/each}}
                </select>
              </label>
              {{#if row.unit}}
                <label class="field">Cantidad ({{row.unit.priceUnit}})
                  <input
                    required
                    inputmode="decimal"
                    value={{row.quantity}}
                    {{on "input" (fn this.update row.key "quantity")}}
                    data-test-purchase-quantity
                  />
                </label>
                <label class="field">Precio en USD por
                  {{row.unit.priceUnit}}
                  <input
                    required
                    inputmode="decimal"
                    value={{row.price}}
                    {{on "input" (fn this.update row.key "price")}}
                    data-test-purchase-price
                  />
                </label>
                <p>Factor
                  {{row.unit.factor}}
                  {{row.base}}
                  por
                  {{row.unit.priceUnit}}.</p>
              {{/if}}
              {{#if row.preview}}
                <p>Equivalencia
                  {{row.preview.baseQuantity}}
                  {{row.base}}
                  · Costo base USD
                  {{row.preview.baseCost}}
                  por
                  {{row.base}}
                  · Subtotal
                  {{money row.preview.subtotal}}</p>
              {{/if}}
              {{#if this.canRemove}}
                <button
                  type="button"
                  {{on "click" (fn this.remove row.key)}}
                >Quitar renglón</button>
              {{/if}}
            </fieldset>
          {{/each}}
          <button
            type="button"
            disabled={{unless this.canAdd true}}
            {{on "click" this.add}}
            data-test-purchase-add
          >Agregar renglón</button>
          <label class="field">IVA (%)
            <input
              required
              inputmode="decimal"
              value={{this.tax}}
              {{on "input" this.setTax}}
              data-test-purchase-tax
            />
          </label>
          {{#if this.preview.value}}
            <dl data-test-purchase-totals>
              <dt>Subtotal</dt><dd>{{money this.preview.value.subtotal}}</dd>
              <dt>IVA</dt><dd>{{money this.preview.value.iva}}</dd>
              <dt>Total antes de guardar</dt><dd>{{money
                  this.preview.value.total
                }}</dd>
            </dl>
            <label>
              <input
                type="checkbox"
                required
                checked={{this.confirmed}}
                {{on "change" this.confirm}}
              />
              Confirmo la unidad y el precio de cada renglón.
            </label>
          {{else}}
            <p>{{this.preview.error}}</p>
          {{/if}}
          <button
            class="button"
            type="submit"
            disabled={{this.disabled}}
          >Guardar orden</button>
        </fieldset>
      </form>
    {{else}}
      <button type="button" {{on "click" this.load}}>Cargar proveedores e
        insumos</button>
    {{/if}}
    {{#if this.error}}<p role="alert">{{this.error}}</p>{{/if}}
    {{#if this.saved}}<p
        role="status"
        data-test-purchase-saved
      >{{this.saved}}</p>{{/if}}
  </template>
}
