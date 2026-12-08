import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { normalizeProduct } from '../utils/catalog-product';

function categoryOrder(category) {
  return Number.isSafeInteger(category.orden)
    ? category.orden
    : Number.MAX_SAFE_INTEGER;
}

export default class CatalogService extends Service {
  @service api;
  @tracked state = 'idle';
  @tracked error = null;
  @tracked products = [];
  @tracked categories = [];
  @tracked promotions = [];
  pending = null;

  load() {
    if (this.pending) return this.pending;
    this.pending = this.fetchCatalog().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  async fetchCatalog() {
    this.state = 'loading';
    this.error = null;
    const abort = new AbortController();
    const options = { signal: abort.signal };
    try {
      const [catalogs, products, promotions] = await Promise.all([
        this.api.request('/catalogos', options),
        this.api.request('/productos', options),
        this.api.request('/promociones/vigentes', options),
      ]);
      if (![catalogs?.categorias, products, promotions].every(Array.isArray)) {
        throw new Error('La API devolvió un catálogo inválido.');
      }
      this.categories = catalogs.categorias
        .filter(
          (item) =>
            item?.activa === true &&
            Number.isSafeInteger(item.categoria_id) &&
            typeof item.nombre === 'string',
        )
        .sort(
          (a, b) =>
            categoryOrder(a) - categoryOrder(b) ||
            a.categoria_id - b.categoria_id,
        );
      this.products = products.map(normalizeProduct).filter(Boolean);
      this.promotions = promotions.filter(
        (item) =>
          Number.isSafeInteger(item?.promocion_id) &&
          typeof item.nombre === 'string',
      );
      this.state = 'ready';
    } catch (error) {
      this.error = error;
      this.state = 'error';
      abort.abort();
    }
  }
}
