import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { formatMoney } from '../utils/catalog-product';

export default class CashierPreview extends Component {
  @service previewWorkspace;
  @tracked selection = null;
  @tracked quantity = 1;
  @tracked lines = [];

  get draftTotal() {
    return formatMoney(
      this.lines.reduce((sum, line) => sum + line.cents * line.quantity, 0),
    );
  }

  @action addLine() {
    const product = this.selectedProduct;
    if (!product || !this.validQuantity) return;
    const id = product.producto_id;
    const line = {
      id,
      name: product.nombre,
      quantity: this.quantity,
      cents: Math.round(Number(product.precio) * 100),
    };
    this.lines = [...this.lines.filter((item) => item.id !== id), line];
  }

  @action removeLine(id) {
    this.lines = this.lines.filter((line) => line.id !== id);
  }

  get validQuantity() {
    return (
      Number.isSafeInteger(this.quantity) &&
      this.quantity >= 1 &&
      this.quantity <= 99
    );
  }

  @action chooseQuantity(event) {
    this.quantity = event.currentTarget.valueAsNumber;
  }

  get workspace() {
    return this.previewWorkspace.pointOfSale;
  }
  get selectedProduct() {
    return this.workspace?.products.find(
      (row) => row.producto_id === this.selection,
    );
  }
  get openingAmount() {
    return formatMoney(
      Math.round(Number(this.workspace.shift.monto_apertura) * 100),
    );
  }

  get amount() {
    return formatMoney(
      Math.round(Number(this.selectedProduct?.precio || 0) * 100) *
        this.quantity,
    );
  }

  @action choose(event) {
    this.selection = Number(event.currentTarget.value);
  }

  <template>
    <section class="panel area">
      <h1>Caja</h1>
      {{#if this.workspace}}
        <p class="muted">Punto de venta de demostración</p>
        <h2>Turno</h2>
        <p>{{this.workspace.shift.caja.nombre}}
          ·
          {{this.workspace.shift.estado}}</p>
        <p>Monto de apertura: {{this.openingAmount}}</p>
        <div class="workspace-section">
          <h2>Vista previa de venta</h2>
          <label class="field">
            Producto
            <select {{on "change" this.choose}}>
              <option value="">Seleccionar producto</option>
              {{#each this.workspace.products key="producto_id" as |product|}}
                <option
                  value={{product.producto_id}}
                >{{product.nombre}}</option>
              {{/each}}
            </select>
          </label>
          <label class="field">Cantidad
            <input
              type="number"
              min="1"
              max="99"
              step="1"
              value="1"
              {{on "input" this.chooseQuantity}}
            />
          </label>
          {{#if this.validQuantity}}
            {{#if this.selectedProduct}}<p>Subtotal de muestra
                <strong>{{this.amount}}</strong></p><button
                type="button"
                data-test-pos-add
                {{on "click" this.addLine}}
              >Aplicar al borrador</button>{{/if}}
          {{else}}<p role="status">Ingresa una cantidad entera de 1 a 99.</p>{{/if}}
        </div>
        <div class="workspace-section">
          <h2>Borrador de venta</h2>
          {{#if this.lines.length}}
            <ul class="workspace-list">
              {{#each this.lines key="id" as |line|}}
                <li>{{line.name}}
                  ×
                  {{line.quantity}}
                  <button
                    type="button"
                    data-test-pos-remove
                    {{on "click" (fn this.removeLine line.id)}}
                  >Quitar</button></li>
              {{/each}}
            </ul>
            <p data-test-pos-total>Total simulado {{this.draftTotal}}</p>
          {{else}}<p>El borrador está vacío.</p>{{/if}}
        </div>
        <div class="workspace-section">
          <h2>Pedidos pendientes</h2>
          <ul class="workspace-list">
            {{#each this.workspace.waiting key="pedido_id" as |order|}}
              <li><strong>{{order.numero_pedido}}</strong><span
                >{{order.estado_pedido.nombre}}</span></li>
            {{/each}}
          </ul>
        </div>
      {{else}}
        <p>Los turnos, ventas y cobros están reservados para una fase posterior.</p>
      {{/if}}
    </section>
  </template>
}
