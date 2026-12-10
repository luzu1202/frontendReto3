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

  async checkAvailability(productId) {
    if (
      !this.api.configuration().development &&
      !this.api.configuration().production
    )
      return 'Confirma la disponibilidad al cotizar en el entorno operativo.';
    const options = await this.api.request('/pedidos/opciones');
    const product = options.find(
      ({ producto_id }) => producto_id === productId,
    );
    if (!product) return 'Este producto no está habilitado para la compra web.';
    if (
      product.producto_grupo_modificador?.some(
        ({ grupo_modificador }) => grupo_modificador.min_selecciones > 0,
      )
    )
      return 'Elige los sabores en el checkout para comprobar la disponibilidad de tu configuración.';
    const quote = await this.api.request('/pedidos/cotizar', {
      method: 'POST',
      body: {
        tipo_servicio: 'RETIRO',
        items: [{ producto_id: productId, cantidad: 1, opciones: [] }],
      },
    });
    return quote.disponible === true
      ? 'Una unidad disponible al momento de consultar. El pedido completo se valida al cotizar.'
      : 'No se pudo confirmar disponibilidad para una unidad.';
  }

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
