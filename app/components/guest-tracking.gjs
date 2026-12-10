import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { LinkTo } from '@ember/routing';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';
import {
  readTrackingCode,
  validTrackingCode,
  rememberTrackingCode,
} from '../utils/guest-tracking';
import { formatMoney } from '../utils/catalog-product';

const lookupOnEntry = modifier((form) => {
  const code = window.location.hash.slice(1) || readTrackingCode();
  if (validTrackingCode(code))
    queueMicrotask(() => {
      if (form.isConnected) form.requestSubmit();
    });
});

const money = (value) => formatMoney(Math.round(Number(value) * 100));

export default class GuestTracking extends Component {
  @service api;
  @tracked order = null;
  @tracked error = '';
  @tracked busy = false;

  @action async lookup(event) {
    event.preventDefault();
    if (this.busy) return;
    const entered = new FormData(event.currentTarget).get('codigo').trim();
    const fragment = window.location.hash.slice(1);
    const code = entered || fragment || readTrackingCode();
    this.order = null;
    this.error = '';
    if (!validTrackingCode(code)) {
      this.error =
        'Abre el enlace privado o introduce el código que recibiste al comprar.';
      return;
    }
    if (fragment)
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      );
    this.busy = true;
    try {
      this.order = await this.api.request('/pedidos/seguimiento', {
        method: 'POST',
        body: { seguimiento: code },
      });
      rememberTrackingCode(code);
    } catch (error) {
      this.error = error.message;
    } finally {
      this.busy = false;
    }
  }

  <template>
    <section class="panel area">
      <h1>Seguimiento privado</h1>
      <LinkTo @route="index">Volver al menú</LinkTo>
      <form {{on "submit" this.lookup}} {{lookupOnEntry}}>
        <label class="field">Código privado (si no abriste el enlace)
          <input
            name="codigo"
            type="password"
            maxlength="64"
            autocomplete="off"
          />
        </label>
        <button type="submit" disabled={{this.busy}}>Consultar estado</button>
      </form>
      {{#if this.error}}<p role="alert">{{this.error}}</p>{{/if}}
      {{#if this.order}}
        <p role="status">Pedido
          {{this.order.numero_pedido}}
          ·
          {{this.order.estado}}
          ·
          {{money this.order.total}}</p>
      {{/if}}
    </section>
  </template>
}
