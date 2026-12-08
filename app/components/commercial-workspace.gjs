import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import {
  commercialForms,
  commercialPayload,
  fieldSpec,
} from '../utils/commercial-operations';

const operations = {
  ADMIN_TALENTO_HUMANO: [
    {
      title: 'Borrador de novedad',
      path: '/admin/nomina/novedades',
      method: 'POST',
      fields: [
        'periodo_id:#',
        'empleado_id:#',
        'codigo:BONIFICACION,COMISION,ANTICIPO,DESCUENTO_AUT',
        'monto:decimal',
        'referencia:text',
        'motivo:text',
      ],
    },
  ],
  ADMIN_CONTABILIDAD: [
    {
      title: 'Borrador de asiento',
      path: '/admin/contabilidad/asientos',
      method: 'POST',
      fields: [
        'fecha:date',
        'glosa:text',
        'cuenta_debe_id:#',
        'cuenta_haber_id:#',
        'monto:decimal',
      ],
    },
  ],
  SUPER_ADMIN: [
    {
      title: 'Borrador de permiso',
      path: '/admin/seguridad/permisos',
      method: 'POST',
      fields: [
        'modulo_id:#',
        'metodo:GET,POST,PUT,PATCH,DELETE',
        'ruta:text',
        'nombre:text',
        'roles:list',
      ],
    },
  ],
};
const isSelected = (index, selected) => index === selected;
const fieldType = (kind) => (kind === 'date' ? 'date' : 'text');
const identifiers = [
  'orden_id',
  'recepcion_id',
  'turno_caja_id',
  'pedido_id',
  'numero_pedido',
  'pago_id',
  'direccion_id',
  'merma_id',
  'lote_id',
  'lote_producto_id',
  'movimiento_producto_id',
  'estado',
  'total',
  'descuento',
  'iva',
  'monto_cierre_sistema',
];

export default class CommercialWorkspace extends Component {
  @service session;
  @service permissions;
  @tracked index = 0;
  @tracked busy = false;
  @tracked error = '';
  @tracked result = '';
  @tracked uncertain = false;

  get role() {
    return this.session.user?.rol;
  }
  get simulated() {
    return this.session.demo || Object.hasOwn(operations, this.role);
  }
  get entries() {
    if (!this.session.active || !this.permissions.canVisit(this.args.area))
      return [];
    const key =
      this.args.area === 'administracion' ? this.role : this.args.area;
    if (!this.session.development && !this.session.demo) return [];
    return commercialForms[key] || operations[key] || [];
  }
  get operation() {
    return this.entries[this.index];
  }
  get fields() {
    return this.operation?.fields.map(fieldSpec) || [];
  }
  @action select(event) {
    this.index = Number(event.currentTarget.value);
    this.error = '';
    this.result = '';
  }
  @action async submit(event) {
    event.preventDefault();
    if (this.busy || this.uncertain || !this.operation) return;
    this.error = '';
    this.result = '';
    let sent = false;
    try {
      const { path, method, body } = commercialPayload(
        this.operation,
        new FormData(event.currentTarget),
      );
      if (this.permissions.restricted(method, path))
        throw new Error('Esta operación está restringida para tu cuenta.');
      if (this.simulated) {
        if (
          this.role === 'ADMIN_TALENTO_HUMANO' &&
          (!/^\d+(?:\.\d{1,2})?$/.test(body.monto) || Number(body.monto) <= 0)
        )
          throw new Error('Indica un monto positivo con máximo dos decimales.');
        if (
          this.role === 'SUPER_ADMIN' &&
          (body.roles.length > 60 ||
            !/^\/(admin|talento)(?:\/(?:[a-z][a-z\d_-]*|:id))+$/.test(
              body.ruta,
            ) ||
            body.ruta.startsWith('/admin/seguridad'))
        )
          throw new Error('La ruta o los roles no son válidos.');
        if (
          this.role === 'ADMIN_CONTABILIDAD' &&
          (body.cuenta_debe_id === body.cuenta_haber_id ||
            Number(body.monto) <= 0 ||
            !/^\d+(?:\.\d{1,2})?$/.test(body.monto))
        )
          throw new Error('Indica dos cuentas distintas y un monto positivo.');
        if (this.role === 'ADMIN_CONTABILIDAD') {
          body.lineas = [
            { cuenta_id: body.cuenta_debe_id, debe: body.monto },
            { cuenta_id: body.cuenta_haber_id, haber: body.monto },
          ];
          delete body.cuenta_debe_id;
          delete body.cuenta_haber_id;
          delete body.monto;
        }
        this.result =
          'Borrador validado en esta pantalla. No se enviaron datos.';
        return;
      }
      this.busy = true;
      if (path.endsWith('/pagos')) {
        const { metodos } = await this.session.request(
          '/admin/ventas/opciones',
        );
        if (
          !metodos?.some(
            ({ metodo_id, tipo }) =>
              metodo_id === body.metodo_id && tipo === 'EFECTIVO',
          )
        )
          throw new Error('Selecciona un método local de efectivo.');
      }
      sent = true;
      const data = await this.session.request(path, { method, body });
      const summary = identifiers
        .filter((key) => ['number', 'string'].includes(typeof data?.[key]))
        .map((key) => key.replaceAll('_', ' ') + ': ' + data[key]);
      this.result = ['Operación confirmada por el servidor', ...summary].join(
        ' · ',
      );
    } catch (error) {
      this.uncertain = sent && (!error.status || error.status >= 500);
      this.error = this.uncertain
        ? 'Resultado incierto. Verifica los registros antes de volver a enviar.'
        : error.message;
    } finally {
      this.busy = false;
    }
  }

  <template>
    {{#if this.entries.length}}
      <section class="panel area">
        <h2>{{if
            this.simulated
            "Operaciones simuladas"
            "Operaciones locales"
          }}</h2>
        <label class="field">Operación
          <select {{on "change" this.select}} disabled={{this.busy}}>
            {{#each this.entries as |entry index|}}<option
                value={{index}}
              >{{entry.title}}</option>{{/each}}
          </select>
        </label>
        {{#each this.entries as |entry index|}}
          {{#if (isSelected index this.index)}}
            <form {{on "submit" this.submit}}>
              {{#each this.fields key="name" as |field|}}
                <label class="field">{{field.name}}
                  {{#if field.choices}}
                    <select
                      name={{field.name}}
                      required={{unless field.optional true}}
                    >
                      <option value="">Seleccionar</option>
                      {{#each field.choices as |choice|}}<option
                        >{{choice}}</option>{{/each}}
                    </select>
                  {{else}}
                    <input
                      name={{field.name}}
                      type={{fieldType field.kind}}
                      required={{unless field.optional true}}
                      maxlength="300"
                    />
                  {{/if}}
                </label>
              {{/each}}
              {{#unless this.simulated}}
                <label><input type="checkbox" required />
                  Confirmo que seleccioné registros del flujo de prueba.</label>
              {{/unless}}
              <button
                type="submit"
                disabled={{if this.busy true this.uncertain}}
              >{{if
                  this.simulated
                  "Validar borrador"
                  "Ejecutar operación"
                }}</button>
            </form>
          {{/if}}
        {{/each}}
        {{#if this.error}}<p role="alert">{{this.error}}</p>{{/if}}
        {{#if this.result}}<p role="status">{{this.result}}</p>{{/if}}
      </section>
    {{/if}}
  </template>
}
