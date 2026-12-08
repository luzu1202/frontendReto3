import Component from '@glimmer/component';
import { formatMoney } from '../utils/catalog-product';

export default class PromotionCard extends Component {
  get offer() {
    const { tipo, valor } = this.args.offer;
    if (!Number.isFinite(Number(valor)) || Number(valor) < 0) return '';
    if (tipo === 'PORCENTAJE') return Number(valor) + ' % de descuento';
    if (tipo === 'MONTO_FIJO')
      return formatMoney(Math.round(Number(valor) * 100)) + ' de descuento';
    if (tipo === 'PRECIO_ESPECIAL')
      return (
        'Precio especial de ' + formatMoney(Math.round(Number(valor) * 100))
      );
    return '';
  }

  get minimum() {
    const cents = Math.round(Number(this.args.offer.monto_minimo) * 100);
    return Number.isFinite(cents) && cents > 0 ? formatMoney(cents) : '';
  }

  get scope() {
    const { producto_id, categoria_id } = this.args.offer;
    if (producto_id)
      return (
        this.args.products.find((product) => product.id === producto_id)
          ?.name || 'Producto seleccionado'
      );
    if (categoria_id)
      return (
        this.args.categories.find(
          (category) => category.categoria_id === categoria_id,
        )?.nombre || 'Categoría seleccionada'
      );
    return '';
  }

  <template>
    <article class="promotion-card">
      <h3>{{@offer.nombre}}</h3>
      {{#if this.offer}}<p>{{this.offer}}</p>{{/if}}
      {{#if @offer.codigo}}<p>Código
          <strong>{{@offer.codigo}}</strong></p>{{/if}}
      {{#if this.scope}}<p>Aplica a {{this.scope}}</p>{{/if}}
      {{#if this.minimum}}<p>Compra mínima de {{this.minimum}}</p>{{/if}}
    </article>
  </template>
}
