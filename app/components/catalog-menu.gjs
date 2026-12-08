import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { filterProducts } from '../utils/catalog-product';
import ProductCard from './product-card';
import PromotionCard from './promotion-card';
import UiLoading from './ui-loading';
import UiAlert from './ui-alert';

const CATEGORY_KEY = 'brasa_catalog_category';
function lastCategory() {
  try {
    return window.sessionStorage.getItem(CATEGORY_KEY) || 'all';
  } catch {
    return 'all';
  }
}

export default class CatalogMenu extends Component {
  @service catalog;
  @service cart;
  @tracked query = '';
  @tracked selection = lastCategory();
  @tracked notice = '';

  get loading() {
    return ['idle', 'loading'].includes(this.catalog.state);
  }
  get activeCategory() {
    return this.catalog.categories.some(
      (item) => String(item.categoria_id) === this.selection,
    )
      ? this.selection
      : 'all';
  }
  get options() {
    return [
      { id: 'all', name: 'Todo el menú' },
      ...this.catalog.categories.map((item) => ({
        id: String(item.categoria_id),
        name: item.nombre,
      })),
    ].map((option) => ({
      ...option,
      selected: option.id === this.activeCategory,
    }));
  }
  get products() {
    return filterProducts(
      this.catalog.products,
      this.activeCategory,
      this.query,
    );
  }

  @action filter(event) {
    this.query = event.currentTarget.value;
  }
  @action select(event) {
    this.selection = event.currentTarget.value;
    try {
      window.sessionStorage.setItem(CATEGORY_KEY, this.selection);
    } catch {
      /* Filtering still works without storage. */
    }
  }
  @action reload() {
    return this.catalog.load();
  }
  @action add(product) {
    const previous = this.cart.count;
    if (this.cart.add(product.id)) {
      this.notice =
        this.cart.count > previous
          ? product.name + ' se agregó al carrito.'
          : 'Máximo de 99 unidades por producto.';
    }
  }

  <template>
    <section id="catalogo" class="shop-section" aria-labelledby="menu-heading">
      <div class="shop-title">
        <h2 id="menu-heading">Nuestro menú</h2>
        <LinkTo @route="carrito">Ver carrito ({{this.cart.count}})</LinkTo>
      </div>
      {{#if this.loading}}
        <UiLoading @message="Cargando el menú…" />
      {{else if this.catalog.error}}
        <UiAlert @message="No se pudo cargar el menú." />
        <button
          type="button"
          class="button"
          {{on "click" this.reload}}
        >Reintentar</button>
      {{else}}
        <label class="field menu-search">
          <span>Buscar en el menú</span>
          <input
            type="search"
            value={{this.query}}
            placeholder="Producto o categoría"
            {{on "input" this.filter}}
          />
        </label>
        <div class="menu-filters" role="group" aria-label="Categorías">
          {{#each this.options as |option|}}
            <button
              type="button"
              value={{option.id}}
              aria-pressed={{option.selected}}
              {{on "click" this.select}}
            >{{option.name}}</button>
          {{/each}}
        </div>
        <p class="menu-announcement" role="status">{{this.notice}}</p>
        {{#if this.products.length}}
          <div class="menu-grid">
            {{#each this.products key="id" as |product|}}
              <ProductCard @product={{product}} @onAdd={{this.add}} />
            {{/each}}
          </div>
        {{else}}
          <p class="empty" role="status">No hay productos para esa selección.</p>
        {{/if}}
        <section
          id="promociones"
          class="shop-section"
          aria-labelledby="offers-heading"
        >
          <h2 id="offers-heading">Promociones vigentes</h2>
          {{#if this.catalog.promotions.length}}
            <div class="promotion-grid">
              {{#each this.catalog.promotions key="promocion_id" as |offer|}}
                <PromotionCard
                  @offer={{offer}}
                  @products={{this.catalog.products}}
                  @categories={{this.catalog.categories}}
                />
              {{/each}}
            </div>
          {{else}}
            <p>No hay promociones vigentes.</p>
          {{/if}}
        </section>
      {{/if}}
    </section>
  </template>
}
