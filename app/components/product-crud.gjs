import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';

export default class ProductCrud extends Component {
  @service session;
  @service api;
  @service permissions;
  @tracked products = null;
  @tracked catalogs = null;
  @tracked selected = null;
  @tracked busy = false;
  @tracked error = '';
  @tracked status = '';
  @tracked filter = '';

  get allowed() {
    return (
      this.session.operational &&
      this.permissions.canVisit('administracion') &&
      ['ADMIN_INVENTARIO', 'SUPER_ADMIN'].includes(this.session.user?.rol)
    );
  }

  get matches() {
    const query = this.filter.trim().toLowerCase();
    return (this.products ?? []).filter((p) =>
      String(p.nombre).toLowerCase().includes(query),
    );
  }

  @action search(event) {
    this.filter = event.currentTarget.value;
  }
  @action select(product) {
    this.selected = product;
    this.error = '';
    this.status = '';
  }

  async request(path, method = 'GET', body) {
    if (this.permissions.restricted(method, path))
      throw new Error('Operación restringida para tu cuenta.');
    if (method === 'GET') return this.api.request(path);
    return this.session.request(path, { method, body });
  }

  @action async load() {
    if (this.busy) return;
    this.error = '';
    this.busy = true;
    try {
      [this.catalogs, this.products] = await Promise.all([
        this.request('/catalogos'),
        this.request('/productos'),
      ]);
    } catch (error) {
      this.error = error.message;
    } finally {
      this.busy = false;
    }
  }

  @action async save(event) {
    event.preventDefault();
    if (this.busy) return;
    const data = new FormData(event.currentTarget);
    const body = {
      nombre: data.get('nombre').trim(),
      precio: Number(data.get('precio')),
    };
    if (!this.selected)
      Object.assign(body, {
        slug: data.get('slug').trim(),
        sku: data.get('sku').trim(),
        categoria_id: Number(data.get('categoria')),
        impuesto_id: Number(data.get('impuesto')),
        tipo: 'SIMPLE',
        activo: true,
        disponible_web: true,
        disponible_local: true,
      });
    await this.mutate(
      this.selected ? '/productos/' + this.selected.producto_id : '/productos',
      this.selected ? 'PUT' : 'POST',
      body,
    );
  }

  @action async deactivate() {
    if (this.busy || !this.selected) return;
    if (!window.confirm('¿Desactivar este producto? Se ocultará del catálogo.'))
      return;
    await this.mutate('/productos/' + this.selected.producto_id, 'DELETE');
  }

  async mutate(path, method, body) {
    this.busy = true;
    this.status = '';
    this.error = '';
    try {
      const result = await this.request(path, method, body);
      this.status =
        method === 'DELETE'
          ? 'Producto desactivado.'
          : 'Producto guardado (#' + result.producto_id + ').';
      this.selected = null;
      try {
        this.products = await this.request('/productos');
      } catch {
        this.error =
          'El cambio se guardó. Pulsa cargar catálogo para actualizar el listado.';
      }
    } catch (error) {
      this.error = error.status
        ? error.message
        : 'No se confirmó la operación. Consulta el catálogo antes de reintentar.';
    } finally {
      this.busy = false;
    }
  }

  <template>
    {{#if this.allowed}}
      <section
        class="panel area"
        aria-label="Gestión de productos"
        data-test-product-crud
      >
        <h2>Gestión de productos</h2>
        <button
          type="button"
          disabled={{this.busy}}
          {{on "click" this.load}}
        >Cargar catálogo</button>
        {{#if this.error}}<p role="alert">{{this.error}}</p>{{/if}}
        {{#if this.status}}<p role="status">{{this.status}}</p>{{/if}}
        {{#if this.catalogs}}
          <form {{on "submit" this.save}}>
            <fieldset disabled={{this.busy}}>
              <legend>{{if
                  this.selected
                  "Editar producto"
                  "Crear producto"
                }}</legend>
              <label class="field">Nombre
                <input
                  name="nombre"
                  required
                  maxlength="100"
                  value={{this.selected.nombre}}
                /></label>
              <label class="field">Precio (USD)
                <input
                  name="precio"
                  type="number"
                  required
                  min="0"
                  max="99999999"
                  step="0.01"
                  value={{this.selected.precio}}
                /></label>
              {{#unless this.selected}}
                <label class="field">Referencia solicitada (SKU final
                  automático)
                  <input name="sku" required maxlength="20" /></label><label
                  class="field"
                >Identificador web
                  <input
                    name="slug"
                    required
                    maxlength="120"
                    pattern="[a-z0-9\-]+"
                  /></label>
                <label class="field">Categoría
                  <select name="categoria" required>
                    {{#each this.catalogs.categorias as |category|}}<option
                        value={{category.categoria_id}}
                      >{{category.nombre}}</option>{{/each}}
                  </select>
                </label>
                <label class="field">Impuesto
                  <select name="impuesto" required>
                    {{#each this.catalogs.impuestos as |tax|}}<option
                        value={{tax.impuesto_id}}
                      >{{tax.nombre}}</option>{{/each}}
                  </select>
                </label>
              {{/unless}}
              <button type="submit">Guardar producto</button>
              {{#if this.selected}}
                <button
                  type="button"
                  {{on "click" (fn this.select null)}}
                >Cancelar edición</button>
                <button type="button" {{on "click" this.deactivate}}>Desactivar
                  producto</button>
              {{/if}}
            </fieldset>
          </form>
          <label class="field">Buscar producto
            <input type="search" {{on "input" this.search}} /></label>
          <ul>
            {{#each this.matches key="producto_id" as |product|}}
              <li>{{product.nombre}}
                · USD
                {{product.precio}}
                <button
                  type="button"
                  disabled={{this.busy}}
                  {{on "click" (fn this.select product)}}
                >Editar</button>
              </li>
            {{else}}<li>No se encontraron productos.</li>{{/each}}
          </ul>
        {{/if}}
      </section>
    {{/if}}
  </template>
}
