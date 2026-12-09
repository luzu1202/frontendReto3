import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { apiConfiguration } from '../utils/api-config';

function storageKey() {
  try {
    const config = apiConfiguration();
    if (config.fixtures) return 'brasa_cart_v1';
    if (config.production) return 'brasa_cart_prod_v1';
    if (config.development) return 'brasa_cart_dev_v1';
  } catch {
    // Keep demo data separate even when the local API is misconfigured.
  }
  return 'brasa_cart_local_v1';
}
const MAX_QUANTITY = 99;

function restore(key) {
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const entries = new Map();
    for (const item of raw) {
      if (
        !Number.isSafeInteger(item?.id) ||
        item.id < 1 ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      )
        continue;
      entries.set(item.id, {
        id: item.id,
        quantity: Math.min(item.quantity, MAX_QUANTITY),
      });
    }
    return [...entries.values()];
  } catch {
    return [];
  }
}

export default class CartService extends Service {
  @service catalog;
  key = storageKey();
  @tracked entries = restore(this.key);

  get count() {
    return this.entries.reduce((total, line) => total + line.quantity, 0);
  }

  get lines() {
    const products = new Map(
      this.catalog.products.map((product) => [product.id, product]),
    );
    return this.entries.map((entry) => {
      const product = products.get(entry.id);
      const available = Boolean(product?.available);
      return {
        ...entry,
        product,
        available,
        cents: available ? product.cents * entry.quantity : 0,
      };
    });
  }

  get subtotal() {
    return this.lines.reduce((total, line) => total + line.cents, 0);
  }

  persistEntries(entries) {
    this.entries = entries;
    try {
      window.localStorage.setItem(this.key, JSON.stringify(entries));
    } catch {
      /* Keep the cart usable without browser storage. */
    }
  }

  add(id) {
    if (
      !this.catalog.products.some(
        (product) => product.id === id && product.available,
      )
    )
      return false;
    const existing = this.entries.find((entry) => entry.id === id);
    if (existing) return this.setQuantity(id, existing.quantity + 1);
    this.persistEntries([...this.entries, { id, quantity: 1 }]);
    return true;
  }

  setQuantity(id, quantity) {
    if (
      !Number.isSafeInteger(quantity) ||
      !this.entries.some((entry) => entry.id === id)
    )
      return false;
    if (quantity <= 0) return this.remove(id);
    if (
      !this.catalog.products.some(
        (product) => product.id === id && product.available,
      )
    )
      return false;
    this.persistEntries(
      this.entries.map((entry) =>
        entry.id === id
          ? { id, quantity: Math.min(quantity, MAX_QUANTITY) }
          : entry,
      ),
    );
    return true;
  }

  remove(id) {
    const remaining = this.entries.filter((entry) => entry.id !== id);
    if (remaining.length === this.entries.length) return false;
    this.persistEntries(remaining);
    return true;
  }

  clear() {
    this.persistEntries([]);
  }
}
