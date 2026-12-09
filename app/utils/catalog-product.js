const money = new Intl.NumberFormat('es-EC', {
  style: 'currency',
  currency: 'USD',
});

export function formatMoney(cents) {
  return money.format(cents / 100);
}

export function searchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es-EC');
}

const LOCAL_PHOTOS = new Map([
  ['la-urbana', 'la-urbana.jpg'],
  ['doble-fuego', 'doble-fuego.jpg'],
  ['papas-bravas', 'papas-bravas.jpg'],
  ['alitas-8-piezas', 'alitas-8-piezas.jpg'],
  ['gaseosa-fria', 'gaseosa-fria.jpg'],
  ['milkshake-vainilla', 'milkshake-vainilla.jpg'],
  ['combo-clasico', 'combo-clasico.jpg'],
  ['plan-de-panas', 'plan-de-panas.jpg'],
]);

function imageUrl(value, slug) {
  if (typeof value !== 'string') return null;
  const legacy =
    /^assets\/img\/productos\/(pie\.jpg|galleta\.jpg|agua\.jpg|te\.jpg|limonada\.webp)(?:\?v=\d+)?$/.exec(
      value,
    );
  if (legacy) return '/images/' + legacy[1];
  if (/^\/images\/[a-z0-9-]+\.(?:jpg|webp|png)$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      ['images.unsplash.com', 'images.pexels.com'].includes(url.hostname)
    ) {
      const localPhoto = LOCAL_PHOTOS.get(slug);
      return localPhoto ? '/images/' + localPhoto : url.href;
    }
  } catch {
    /* Invalid image URLs use the card fallback. */
  }
  return null;
}

export function normalizeProduct(product) {
  const id = product?.producto_id;
  const price = String(product?.precio ?? '');
  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    typeof product.nombre !== 'string' ||
    !product.nombre.trim() ||
    !/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(price) ||
    product.activo !== true ||
    product.disponible_web !== true
  )
    return null;

  return {
    id,
    name: product.nombre,
    description:
      typeof product.descripcion === 'string' ? product.descripcion : '',
    categoryId: product.categoria_id,
    category: product.categoria?.nombre || '',
    isCombo: product.tipo === 'COMBO',
    cents: Math.round(Number(price) * 100),
    image: imageUrl(product.imagen_url, product.slug),
    available: product.almacenable !== true || Number(product.stock) > 0,
  };
}

export function filterProducts(products, categoryId, query) {
  const term = searchText(query).trim();
  return products.filter(
    (product) =>
      (categoryId === 'all' || String(product.categoryId) === categoryId) &&
      searchText(
        [product.name, product.description, product.category].join(' '),
      ).includes(term),
  );
}
