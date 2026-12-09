import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { formatMoney } from '../utils/catalog-product';

const dollars = (v) => formatMoney(Math.round(Number(v) * 100));
export default class CheckoutLocal extends Component {
  @service api;
  @service cart;
  @service catalog;
  @service session;
  @service permissions;
  @tracked ready = false;
  @tracked busy = false;
  @tracked error = '';
  @tracked options = [];
  @tracked methods = [];
  @tracked addresses = [];
  @tracked quote = null;
  @tracked confirmed = null;
  @tracked uncertain = false;
  @tracked delivery = false;
  draft = null;
  cartSnapshot = null;

  get enabled() {
    return this.session.operational && this.permissions.canVisit('cuenta');
  }
  get items() {
    return this.cart.lines.map((line) => ({
      ...line,
      groups: (
        this.options.find(({ producto_id }) => producto_id === line.id)
          ?.producto_grupo_modificador || []
      ).map(({ grupo_modificador }) => grupo_modificador),
    }));
  }
  get canConfirm() {
    return (
      this.quote &&
      this.cartSnapshot === JSON.stringify(this.cart.entries) &&
      this.quote.disponible === true &&
      !this.busy &&
      !this.uncertain
    );
  }
  @action async start() {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      const [opts, methods, profile] = await Promise.all([
        this.api.request('/pedidos/opciones'),
        this.api.request('/pedidos/metodos'),
        this.session.request('/mi-perfil'),
      ]);
      if (
        !Array.isArray(opts) ||
        !Array.isArray(methods) ||
        !Array.isArray(profile?.direccion_cliente)
      )
        throw new Error('Formato de checkout inesperado.');
      this.options = opts;
      this.methods = methods;
      this.addresses = profile.direccion_cliente.filter((x) => x.zona_id);
      this.ready = true;
    } catch (error) {
      this.error = error.message;
    } finally {
      this.busy = false;
    }
  }
  @action change(event) {
    if (event.target.name === 'tipo_servicio')
      this.delivery = event.target.value === 'DOMICILIO';
    this.quote = null;
  }
  @action async estimate(event) {
    event.preventDefault();
    if (this.busy || this.uncertain || !this.enabled) return;
    this.error = '';
    this.quote = null;
    const form = new FormData(event.currentTarget);
    this.busy = true;
    try {
      if (
        !this.items.length ||
        this.items.length > 50 ||
        this.items.some((x) => !x.available)
      )
        throw new Error('Revisa los productos disponibles del carrito.');
      const items = this.items.map((line) => ({
        producto_id: line.id,
        cantidad: line.quantity,
        opciones: line.groups.flatMap((g) => {
          const selected = form
            .getAll('option-' + line.id + '-' + g.grupo_id)
            .map(Number);
          if (
            selected.length < g.min_selecciones ||
            selected.length > g.max_selecciones
          )
            throw new Error('Revisa las opciones de ' + g.nombre + '.');
          return selected;
        }),
      }));
      const body = { tipo_servicio: form.get('tipo_servicio'), items };
      if (form.get('promocion'))
        body.promocion_id = Number(form.get('promocion'));
      if (form.get('notas')) body.notas = form.get('notas').trim();
      if (body.tipo_servicio === 'DOMICILIO') {
        const a = this.addresses.find(
          (x) => String(x.direccion_id) === form.get('direccion'),
        );
        if (!a)
          throw new Error(
            'Selecciona una dirección propia con zona configurada.',
          );
        body.zona_id = a.zona_id;
        body.direccion_id = a.direccion_id;
        body.direccion_entrega = a.calle_principal;
      }
      this.draft = body;
      this.cartSnapshot = JSON.stringify(this.cart.entries);
      this.quote = await this.session.request('/pedidos/cotizar', {
        method: 'POST',
        body,
      });
    } catch (error) {
      this.error = error.message;
    } finally {
      this.busy = false;
    }
  }
  @action async confirm() {
    if (!this.canConfirm || !this.enabled) return;
    this.busy = true;
    this.error = '';
    try {
      const order = await this.session.request('/pedidos', {
        method: 'POST',
        body: this.draft,
      });
      if (!order?.numero_pedido) throw new Error('Falta el número de pedido.');
      this.confirmed = order.numero_pedido;
      this.cart.clear();
    } catch (error) {
      this.uncertain = !error.status || error.status >= 500;
      this.error = this.uncertain
        ? 'Resultado incierto. Consulta tu historial antes de volver a pedir.'
        : error.message;
    } finally {
      this.quote = null;
      this.busy = false;
    }
  }
  <template>
    {{#if this.enabled}}
      {{#if this.confirmed}}
        <p role="status">Pedido
          {{this.confirmed}}
          confirmado.
          <LinkTo @route="cuenta">Ver historial</LinkTo></p>
      {{else if this.cart.count}}
        <section class="panel area">
          <h2>Finalizar pedido</h2>
          {{#if this.ready}}
            <form
              {{on "submit" this.estimate}}
              {{on "change" this.change}}
              {{on "input" this.change}}
            >
              <fieldset disabled={{this.busy}}>
                <legend>Entrega y opciones</legend>
                <label class="field">Servicio
                  <select name="tipo_servicio"><option
                      value="RETIRO"
                    >Retiro</option><option
                      value="DOMICILIO"
                    >Domicilio</option></select>
                </label>
                {{#if this.delivery}}
                  <label class="field">Dirección
                    <select name="direccion" required>
                      <option value="">Seleccionar</option>
                      {{#each
                        this.addresses key="direccion_id"
                        as |address|
                      }}<option
                          value={{address.direccion_id}}
                        >{{address.alias}}</option>{{/each}}
                    </select>
                  </label>
                  <LinkTo @route="cuenta">Gestionar direcciones</LinkTo>
                {{/if}}
                {{#each this.items key="id" as |item|}}
                  {{#each item.groups as |group|}}
                    <fieldset>
                      <legend>{{item.product.name}}
                        ·
                        {{group.nombre}}
                        ({{group.min_selecciones}}–{{group.max_selecciones}})</legend>
                      {{#each group.opcion_modificador as |option|}}
                        <label><input
                            type="checkbox"
                            name="option-{{item.id}}-{{group.grupo_id}}"
                            value={{option.opcion_id}}
                          />
                          {{option.nombre}}
                          ({{dollars option.precio_adicional}})</label>
                      {{/each}}
                    </fieldset>
                  {{/each}}
                {{/each}}
                <label class="field">Promoción
                  <select name="promocion"><option value="">Sin promoción</option>
                    {{#each this.catalog.promotions as |promotion|}}<option
                        value={{promotion.promocion_id}}
                      >{{promotion.nombre}}</option>{{/each}}
                  </select>
                </label>
                <label class="field">Notas
                  <input name="notas" maxlength="300" /></label>
                <p>Métodos anunciados:
                  {{#each this.methods as |method|}}{{method.nombre}}
                    ·
                  {{/each}}
                  El checkout de cliente no procesa pagos.</p>
                <button type="submit" disabled={{this.uncertain}}>Verificar
                  precio y disponibilidad</button>
              </fieldset>
            </form>
            {{#if this.quote}}
              <dl><dt>Subtotal</dt><dd>{{dollars this.quote.subtotal}}</dd><dt
                >Descuento</dt><dd>{{dollars this.quote.descuento}}</dd><dt
                >Envío</dt><dd>{{dollars this.quote.costo_envio}}</dd><dt>IVA
                  incluido</dt><dd>{{dollars this.quote.iva}}</dd><dt
                >Total</dt><dd>{{dollars this.quote.total}}</dd></dl>
              <button
                type="button"
                disabled={{unless this.canConfirm true}}
                {{on "click" this.confirm}}
              >Confirmar pedido</button>
            {{/if}}
          {{else}}
            <button
              type="button"
              disabled={{this.busy}}
              {{on "click" this.start}}
            >Cargar opciones de compra</button>
          {{/if}}
          {{#if this.busy}}<p role="status">Procesando…</p>{{/if}}
          {{#if this.error}}<p role="alert">{{this.error}}</p>{{/if}}
        </section>
      {{/if}}
    {{/if}}
  </template>
}
