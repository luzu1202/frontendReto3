import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { formatMoney } from '../utils/catalog-product';
import UiLoading from './ui-loading';
import UiAlert from './ui-alert';

export default class ShoppingCart extends Component {
  @service cart;
  @service catalog;

  get loading() {
    return ['idle', 'loading'].includes(this.catalog.state);
  }
  get lines() {
    return this.cart.lines.map((line) => ({
      ...line,
      label: line.product?.name || 'Producto ' + line.id,
      locked: !line.available || line.quantity >= 99,
    }));
  }

  @action change(event) {
    const { id, delta } = event.currentTarget.dataset;
    const line = this.cart.entries.find((entry) => entry.id === Number(id));
    if (line) this.cart.setQuantity(line.id, line.quantity + Number(delta));
  }

  @action remove(event) {
    this.cart.remove(Number(event.currentTarget.dataset.id));
  }
  @action empty() {
    this.cart.clear();
  }
  @action reload() {
    return this.catalog.load();
  }

  <template>
    <section class="cart-page">
      <div class="shop-title"><h1>Tu carrito</h1><LinkTo @route="index">Volver
          al menú</LinkTo></div>
      {{#if this.cart.count}}
        {{#if this.loading}}
          <UiLoading @message="Verificando productos y precios…" />
        {{else if this.catalog.error}}
          <UiAlert @message="No se pudieron verificar los precios actuales." />
          <button
            type="button"
            class="button"
            {{on "click" this.reload}}
          >Reintentar</button>
        {{else}}
          <div class="cart-layout">
            <ul class="cart-lines">
              {{#each this.lines key="id" as |line|}}
                <li class="cart-line">
                  <div><h2>{{line.label}}</h2>
                    {{#if line.available}}
                      <p>{{formatMoney line.product.cents}} por unidad</p>
                    {{else}}
                      <p class="sold-out">Ya no está disponible</p>
                    {{/if}}
                  </div>
                  {{#if line.available}}
                    <div
                      class="cart-controls"
                      role="group"
                      aria-label="Cantidad de {{line.label}}"
                    >
                      <button
                        type="button"
                        data-id={{line.id}}
                        data-delta="-1"
                        aria-label="Quitar una unidad de {{line.label}}"
                        {{on "click" this.change}}
                      >−</button>
                      <span aria-live="polite">{{line.quantity}}</span>
                      <button
                        type="button"
                        data-id={{line.id}}
                        data-delta="1"
                        aria-label="Agregar una unidad de {{line.label}}"
                        disabled={{line.locked}}
                        {{on "click" this.change}}
                      >+</button>
                    </div>
                    <strong>{{formatMoney line.cents}}</strong>
                  {{/if}}
                  <button
                    type="button"
                    class="cart-remove"
                    data-id={{line.id}}
                    aria-label="Eliminar {{line.label}}"
                    {{on "click" this.remove}}
                  >Eliminar</button>
                </li>
              {{/each}}
            </ul>
            <aside class="panel cart-total" aria-label="Resumen del carrito">
              <h2>Resumen</h2><LinkTo @route="checkout" class="button">Continuar
                con la compra</LinkTo>
              <p>{{this.cart.count}} artículos en el carrito</p>
              <p>Subtotal de disponibles
                <strong>{{formatMoney this.cart.subtotal}}</strong></p>
              <p>Total provisional
                <strong>{{formatMoney this.cart.subtotal}}</strong></p>
              <p class="muted">Los impuestos, descuentos y el total definitivo
                se confirman al cotizar.</p>
              <button
                type="button"
                class="button"
                {{on "click" this.empty}}
              >Vaciar carrito</button>
            </aside>
          </div>
        {{/if}}
      {{else}}
        <div class="empty"><h2>Tu carrito está vacío</h2><p>Explora el menú para
            agregar productos.</p></div>
      {{/if}}
    </section>
  </template>
}
