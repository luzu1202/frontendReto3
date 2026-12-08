import Component from '@glimmer/component';
import { service } from '@ember/service';
import { LinkTo } from '@ember/routing';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { formatMoney } from '../utils/catalog-product';

function money(value) {
  return formatMoney(Math.round(Number(value) * 100));
}

export default class CustomerAccount extends Component {
  @service session;
  @service previewWorkspace;
  @tracked status = '';

  get orders() {
    const rows = this.previewWorkspace.orders;
    return this.status
      ? rows.filter((row) => row.estado_pedido.codigo === this.status)
      : rows;
  }

  @action chooseStatus(event) {
    this.status = event.currentTarget.value;
  }

  <template>
    <section class="panel area">
      <h1>Mi cuenta</h1>
      {{#if this.session.active}}
        <h2>Perfil</h2>
        <p>{{this.session.user.nombres}} {{this.session.user.apellidos}}</p>
        <p>{{this.session.user.email}}</p>
        <LinkTo @route="cambiar-clave">Cambiar contraseña</LinkTo>
        <div class="workspace-section">
          <h2>Mis pedidos</h2>
          {{#if this.session.demo}}
            <p class="muted">Historial de demostración</p>
            <label class="field">Estado
              <select {{on "change" this.chooseStatus}}>
                <option value="">Todos</option>
                <option value="CONFIRMADO">Confirmado</option>
                <option value="ENTREGADO">Entregado</option>
              </select>
            </label>
            <ul class="workspace-list">
              {{#each this.orders key="pedido_id" as |order|}}
                <li>
                  <details>
                    <summary>{{order.numero_pedido}}</summary>
                    <p>{{order.tipo_servicio}} · {{order.canal}}</p>
                  </details>
                  <span>{{order.estado_pedido.nombre}}</span>
                  <span>{{money order.total}}</span>
                </li>
              {{else}}
                <li>No hay pedidos disponibles para esta cuenta.</li>
              {{/each}}
            </ul>
          {{else}}
            <p>El historial de pedidos se habilitará en una fase posterior.</p>
          {{/if}}
        </div>
        {{#if this.session.demo}}
          <section class="workspace-section" data-test-invoices>
            <h2>Mis comprobantes internos</h2>
            {{#each
              this.previewWorkspace.invoices key="comprobante_id"
              as |invoice|
            }}
              <details>
                <summary
                >{{invoice.establecimiento}}-{{invoice.punto_emision}}-{{invoice.secuencial}}</summary>
                <p>Pedido
                  {{invoice.pedido.numero_pedido}}
                  ·
                  {{money invoice.total}}</p>
              </details>
            {{else}}
              <p>No hay comprobantes disponibles.</p>
            {{/each}}
          </section>
        {{/if}}
      {{else}}
        <p>Tu sesión terminó.
          <LinkTo @route="login">Inicia sesión</LinkTo>
          para acceder a tu cuenta.</p>
      {{/if}}
    </section>
  </template>
}
