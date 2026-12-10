import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import { formatMoney } from '../utils/catalog-product';

export default class ProductCard extends Component {
  @service catalog;
  @tracked failedImage = null;
  @tracked checking = false;
  @tracked availability = '';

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
  @action async checkAvailability() {
    if (this.checking) return;
    this.checking = true;
    try {
      this.availability = await this.catalog.checkAvailability(
        this.args.product.id,
      );
    } catch (error) {
      this.availability =
        error.status === 409
          ? error.message
          : 'No se pudo verificar la disponibilidad. Intenta de nuevo.';
    } finally {
      this.checking = false;
    }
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
        {{#unless this.unavailable}}<small>Disponibilidad final al cotizar</small>
          <button
            type="button"
            disabled={{this.checking}}
            {{on "click" this.checkAvailability}}
          >Consultar disponibilidad</button>
          {{#if this.availability}}<p
              role="status"
            >{{this.availability}}</p>{{/if}}{{/unless}}
      </div>
    </article>
  </template>
}
