import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { formatMoney } from '../utils/catalog-product';

export default class ProductCard extends Component {
  @tracked failedImage = null;

  get showImage() {
    return (
      this.args.product.image && this.failedImage !== this.args.product.image
    );
  }
  get unavailable() {
    return !this.args.product.available;
  }

  @action markBroken() {
    this.failedImage = this.args.product.image;
  }
  @action add() {
    this.args.onAdd(this.args.product);
  }

  <template>
    <article class="menu-card">
      <div class="menu-photo">
        {{#if this.showImage}}
          <img
            src={{@product.image}}
            alt={{@product.name}}
            width="640"
            height="480"
            loading="lazy"
            {{on "error" this.markBroken}}
          />
        {{else}}
          <span>Imagen no disponible</span>
        {{/if}}
      </div>
      <div class="menu-card-body">
        <p class="menu-category">{{@product.category}}</p>
        <h3>{{@product.name}}</h3>
        {{#if @product.description}}
          <details class="menu-details">
            <summary>Ver detalles</summary>
            <p>{{@product.description}}</p>
          </details>
        {{/if}}
        <div class="menu-card-footer">
          <strong class="product-price">{{formatMoney @product.cents}}</strong>
          {{#if this.unavailable}}
            <span class="sold-out">Agotado</span>
          {{else}}
            <button
              type="button"
              class="button"
              aria-label="Agregar {{@product.name}} al carrito"
              {{on "click" this.add}}
            >Agregar</button>
          {{/if}}
        </div>
      </div>
    </article>
  </template>
}
