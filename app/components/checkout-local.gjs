import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import {
  createTrackingCode,
  rememberTrackingCode,
} from '../utils/guest-tracking';
import {
  checkoutItems,
  checkoutUnits,
  optionField,
} from '../utils/checkout-items';
import { deliverySectors } from '../utils/delivery-sectors';
import { formatMoney } from '../utils/catalog-product';

const optionType = (maximum, minimum) =>
  maximum === 1 && minimum === 1 ? 'radio' : 'checkbox';
const singleRequired = (minimum, maximum) => minimum === 1 && maximum === 1;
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
  @tracked zones = [];
  @tracked trackingCode = null;
  @tracked copyStatus = '';
  @tracked useGuest = false;
  @tracked savedAddress = '';
  @tracked methodId = '';
  @tracked quote = null;
  @tracked confirmed = null;
  @tracked uncertain = false;
  @tracked delivery = false;
  draft = null;
  cartSnapshot = null;
  quotedToken = null;

  get enabled() {
    return this.session.operational;
  }
  get sectors() {
    return deliverySectors(this.zones);
  }
  get customer() {
    return !this.useGuest && this.permissions.canVisit('cuenta');
  }
  get trackingUrl() {
    return this.trackingCode
      ? '/seguimiento#' + this.trackingCode
      : '/seguimiento';
  }
  get paymentInstruction() {
    const method = this.methods.find(
      (item) => String(item.metodo_id) === this.methodId,
    );
    if (!method) return '';
    if (method.tipo === 'EFECTIVO' || method.codigo === 'EFECTIVO')
      return this.delivery
        ? 'Paga al repartidor al recibir el pedido.'
        : 'Paga en caja al retirar el pedido.';
    return 'El restaurante verificará el pago antes de confirmarlo.';
  }
  @action loginDestination() {
    this.session.destination = 'checkout';
  }
  @action changeMode(event) {
    this.useGuest = event.currentTarget.value === 'guest';
    this.savedAddress = '';
    this.quote = null;
  }
  @action async copyTrackingLink() {
    try {
      await navigator.clipboard.writeText(
        new URL(this.trackingUrl, window.location.origin).href,
      );
      this.copyStatus = 'Enlace copiado. Guárdalo en un lugar privado.';
    } catch {
      this.copyStatus = 'Abre el enlace privado y guárdalo desde tu navegador.';
    }
  }
  submitOrder(path, body) {
    const options = { method: 'POST', body };
    return this.customer
      ? this.session.request(path, options)
      : this.api.request(path, options);
  }
  get items() {
    return this.cart.lines.map((line) => {
      const groups = (
        this.options.find(({ producto_id }) => producto_id === line.id)
          ?.producto_grupo_modificador ?? []
      ).map(({ grupo_modificador }) => grupo_modificador);
      return { ...line, groups, units: checkoutUnits(line.quantity, groups) };
    });
  }
  get canConfirm() {
    return (
      this.quote &&
      this.quotedToken === (this.customer ? this.session.token : null) &&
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
      const [opts, methods, profile, catalogs] = await Promise.all([
        this.api.request('/pedidos/opciones'),
        this.api.request('/pedidos/metodos'),
        this.permissions.canVisit('cuenta')
          ? this.session.request('/mi-perfil')
          : null,
        this.api.request('/catalogos'),
        this.catalog.state !== 'ready' ? this.catalog.load() : null,
      ]);
      if (
        !Array.isArray(opts) ||
        !Array.isArray(methods) ||
        !Array.isArray(catalogs?.zonas)
      )
        throw new Error('Formato de checkout inesperado.');
      this.options = opts;
      this.methods = methods;
      this.zones = catalogs.zonas;
      this.addresses = (profile?.direccion_cliente ?? []).filter((x) =>
        this.zones.some((zone) => zone.zona_id === x.zona_id),
      );
      this.ready = true;
    } catch (error) {
      this.error = error.message;
    } finally {
      this.busy = false;
    }
  }
  @action change(event) {
    if (event.target.name === 'metodo_id') this.methodId = event.target.value;
    if (event.target.name === 'direccion')
      this.savedAddress = event.target.value;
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
      const items = checkoutItems(this.items, form);
      const body = { tipo_servicio: form.get('tipo_servicio'), items };
      if (form.get('promocion'))
        body.promocion_id = Number(form.get('promocion'));
      if (form.get('notas')) body.notas = form.get('notas').trim();
      if (body.tipo_servicio === 'DOMICILIO') {
        const address =
          this.customer &&
          this.addresses.find(
            (item) => String(item.direccion_id) === form.get('direccion'),
          );
        if (address) {
          body.direccion_id = address.direccion_id;
          body.zona_id = address.zona_id;
          body.direccion_entrega = [
            address.calle_principal,
            address.calle_secundaria,
            address.numeracion,
            address.sector,
          ]
            .filter(Boolean)
            .join(' ')
            .slice(0, 250);
        } else {
          body.zona_id = this.sectors.find(
            ({ key }) => key === form.get('sector'),
          )?.zoneId;
          body.direccion_entrega = form.get('direccion_entrega').trim();
          const reference = form.get('referencia_entrega').trim();
          if (reference) body.referencia_entrega = reference;
          if (!body.zona_id || !body.direccion_entrega)
            throw new Error('Completa la zona y la dirección de entrega.');
        }
      }
      this.draft = body;
      if (!this.customer) {
        const contact = Object.fromEntries(
          [
            'nombres',
            'apellidos',
            'telefono',
            'email',
            'tipo_identificacion',
            'identificacion',
          ].map((field) => [field, form.get(field).trim()]),
        );
        const method = Number(form.get('metodo_id'));
        if (
          !contact.nombres ||
          !/^\+?[\d ()-]+$/.test(contact.telefono) ||
          contact.telefono.replace(/\D/g, '').length < 7
        )
          throw new Error('Ingresa tu nombre y un teléfono válido.');
        const formats = {
          CEDULA: /^\d{10}$/,
          RUC: /^\d{13}$/,
          PASAPORTE: /^[A-Za-z0-9]{3,20}$/,
        };
        if (
          (contact.tipo_identificacion || contact.identificacion) &&
          (!formats[contact.tipo_identificacion]?.test(
            contact.identificacion,
          ) ||
            !contact.apellidos)
        )
          throw new Error(
            'Revisa la identificación y el apellido para facturación.',
          );
        if (!this.methods.some(({ metodo_id }) => metodo_id === method))
          throw new Error('Selecciona un método de pago disponible.');
        this.draft = { ...body, invitado: { ...contact, metodo_id: method } };
      }
      this.cartSnapshot = JSON.stringify(this.cart.entries);
      this.quotedToken = this.customer ? this.session.token : null;
      this.quote = await this.submitOrder('/pedidos/cotizar', body);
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
      let body = this.draft;
      if (body.invitado) {
        this.trackingCode ??= createTrackingCode();
        rememberTrackingCode(this.trackingCode);
        body = { ...body, seguimiento: this.trackingCode };
      }
      const order = await this.submitOrder('/pedidos', body);
      if (!order?.numero_pedido) throw new Error('Falta el número de pedido.');
      this.confirmed = order;
      this.cart.clear();
    } catch (error) {
      this.uncertain = !error.status || error.status >= 500;
      this.error = this.uncertain
        ? 'Resultado incierto. Consulta el historial o el seguimiento privado antes de volver a pedir.'
        : error.message;
    } finally {
      this.quote = null;
      this.busy = false;
    }
  }
  <template>
    {{#if this.enabled}}
      {{#if this.confirmed}}
        <section
          class="panel area"
          aria-label="Comprobante del pedido"
          data-test-checkout-receipt
        >
          <h1>Pedido registrado</h1>
          <p role="status">Pedido
            {{this.confirmed.numero_pedido}}
            confirmado.</p>
          <p>Total a pagar: {{dollars this.confirmed.total}}</p>
          {{#if this.trackingCode}}
            <p>{{this.paymentInstruction}}</p>
            <a href={{this.trackingUrl}}>Abrir seguimiento privado</a><button
              type="button"
              {{on "click" this.copyTrackingLink}}
            >Copiar enlace privado</button>{{#if this.copyStatus}}<p
                role="status"
              >{{this.copyStatus}}</p>{{/if}}
          {{else}}
            <LinkTo @route="cuenta">Ver historial</LinkTo>
          {{/if}}
          <LinkTo @route="index">Volver al menú</LinkTo>
        </section>
      {{else if this.cart.count}}
        <section class="panel area">
          <h1>Finalizar pedido</h1><p>La cotización verifica los ingredientes y
            las unidades disponibles para este pedido.</p>
          <LinkTo @route="carrito">Volver al carrito</LinkTo>
          <LinkTo @route="seguimiento">Consultar pedido de invitado</LinkTo>
          {{#unless this.session.active}}
            <p>Puedes seguir como invitado o
              <LinkTo
                @route="login"
                {{on "click" this.loginDestination}}
              >iniciar sesión</LinkTo>.
            </p>
          {{/unless}}
          {{#if this.ready}}
            <form
              data-test-checkout-form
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
                  {{#if this.customer}}
                    <label class="field">Dirección guardada
                      <select name="direccion"><option value="">Ingresar otra
                          dirección</option>
                        {{#each this.addresses key="direccion_id" as |address|}}
                          <option
                            value={{address.direccion_id}}
                          >{{address.alias}}</option>
                        {{/each}}
                      </select>
                    </label>
                  {{/if}}
                  {{#unless this.savedAddress}}
                    <label class="field">Sector de entrega
                      <select name="sector" required>
                        <option value="">Selecciona tu sector</option>
                        {{#each this.sectors key="key" as |sector|}}
                          <option value={{sector.key}}>{{sector.name}}
                            ·
                            {{sector.zoneName}}
                            ({{dollars sector.cost}})</option>
                        {{/each}}
                      </select>
                    </label>
                    <label class="field">Dirección de entrega<input
                        name="direccion_entrega"
                        maxlength="250"
                        required
                      /></label>
                    <label class="field">Referencia de entrega<input
                        name="referencia_entrega"
                        maxlength="200"
                      /></label>
                  {{/unless}}
                {{/if}}
                {{#each this.items key="id" as |item|}}
                  {{#each item.units as |unit|}}
                    {{#each item.groups key="grupo_id" as |group|}}
                      <fieldset>
                        <legend>{{item.product.name}}
                          · Unidad
                          {{unit}}
                          de
                          {{item.quantity}}
                          ·
                          {{group.nombre}}
                          ({{group.min_selecciones}}–{{group.max_selecciones}})</legend>
                        {{#each
                          group.opcion_modificador key="opcion_id"
                          as |option|
                        }}
                          <label><input
                              type={{optionType
                                group.max_selecciones
                                group.min_selecciones
                              }}
                              name={{optionField item.id unit group.grupo_id}}
                              value={{option.opcion_id}}
                              required={{singleRequired
                                group.min_selecciones
                                group.max_selecciones
                              }}
                            />
                            {{option.nombre}}
                            ({{dollars option.precio_adicional}})</label>
                        {{/each}}
                      </fieldset>
                    {{/each}}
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
                {{#if this.session.active}}
                  <label class="field">Comprar
                    <select name="modo_compra" {{on "change" this.changeMode}}>
                      <option value="customer">Con mi cuenta de cliente (si está
                        disponible)</option>
                      <option value="guest">Como invitado</option>
                    </select>
                  </label>
                {{/if}}
                {{#unless this.customer}}
                  <fieldset>
                    <legend>Datos de contacto del invitado</legend>
                    <label class="field">Nombre<input
                        name="nombres"
                        maxlength="80"
                        required
                      /></label>
                    <label class="field">Apellido<input
                        name="apellidos"
                        maxlength="80"
                      /></label>
                    <label class="field">Teléfono<input
                        name="telefono"
                        type="tel"
                        maxlength="25"
                        required
                      /></label>
                    <label class="field">Correo (opcional)<input
                        name="email"
                        type="email"
                        maxlength="120"
                      /></label>
                    <label class="field">Método de pago
                      <select name="metodo_id" required><option
                          value=""
                        >Seleccionar</option>
                        {{#each this.methods key="metodo_id" as |method|}}
                          <option
                            value={{method.metodo_id}}
                          >{{method.nombre}}</option>
                        {{/each}}
                      </select>
                    </label>
                    <p>{{this.paymentInstruction}}</p>
                    <fieldset>
                      <legend>Datos de facturación opcionales</legend>
                      <label class="field">Tipo de identificación
                        <select name="tipo_identificacion">
                          <option value="">Consumidor final</option><option
                            value="CEDULA"
                          >Cédula</option>
                          <option value="RUC">RUC</option><option
                            value="PASAPORTE"
                          >Pasaporte</option>
                        </select>
                      </label>
                      <label class="field">Número de identificación<input
                          name="identificacion"
                          maxlength="20"
                        /></label>
                    </fieldset>
                  </fieldset>
                {{/unless}}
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
      {{else}}
        <p>Tu carrito está vacío.
          <LinkTo @route="index">Explorar el menú</LinkTo></p>
      {{/if}}
    {{else}}
      <p>La compra en línea requiere conexión con el servicio de pedidos.</p>
    {{/if}}
  </template>
}
