import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import PurchaseOrderForm from './purchase-order-form';
import ReferenceSelect from './reference-select';
import { referenceFor } from '../utils/operation-references';
import { simulateDraft } from '../utils/simulate-draft';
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
const labels = {
  tipo_servicio: 'Servicio',
  direccion_entrega: 'Dirección de entrega',
  monto_apertura: 'Monto de apertura',
  monto_cierre_declarado: 'Efectivo declarado al cierre',
  codigo_lote: 'Código de lote',
  fecha_caducidad: 'Fecha de caducidad',
  calle_principal: 'Calle principal',
  calle_secundaria: 'Calle secundaria',
  numeracion: 'Numeración',
  telefono: 'Teléfono',
  identificacion: 'Identificación',
  tipo_identificacion: 'Tipo de identificación',
  base_imponible_anual: 'Base imponible anual',
  decimo_13: 'Décimo tercero',
  decimo_14: 'Décimo cuarto',
  fondo_reserva: 'Fondo de reserva',
  glosa: 'Descripción del asiento',
  obligacion: 'Obligación',
  codigo: 'Tipo de novedad',
};
const fieldLabel = (name) =>
  labels[name] ??
  name.charAt(0).toUpperCase() + name.slice(1).replaceAll('_', ' ');
const identifiers = [
  'numero_pedido',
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
  @tracked selections = {};
  @tracked busy = false;
  @tracked error = '';
  @tracked result = '';
  @tracked sessionRows = null;
  @tracked draftPreview = '';
  @tracked uncertain = false;

  get role() {
    return this.session.user?.rol;
  }
  get simulated() {
    return this.session.demo;
  }
  get entries() {
    if (!this.session.active || !this.permissions.canVisit(this.args.area))
      return [];
    const key =
      this.args.area === 'administracion'
        ? (this.args.role ?? this.role)
        : this.args.area;
    if (this.args.role && ![this.args.role, 'SUPER_ADMIN'].includes(this.role))
      return [];
    if (!this.session.operational && !this.session.demo) return [];
    return (
      (this.session.demo ? operations[key] : null) ||
      commercialForms[key] ||
      operations[key] ||
      []
    ).filter(({ method, path }) => !this.permissions.restricted(method, path));
  }
  get operation() {
    return this.entries[this.index];
  }
  get usesPurchaseForm() {
    return !this.simulated && this.operation?.shape === 'purchase';
  }

  get fields() {
    return (this.operation?.fields.map(fieldSpec) ?? []).map((field) => ({
      ...field,
      source: this.simulated
        ? null
        : referenceFor(this.operation, field.name, this.selections),
    }));
  }
  @action clearDraft() {
    if (this.draftPreview) {
      this.draftPreview = '';
      this.result = '';
    }
  }
  @action select(event) {
    this.choose(Number(event.currentTarget.value));
  }
  @action updateSelection(event) {
    const { name, value } = event.target;
    if (name) this.selections = { ...this.selections, [name]: value };
    this.clearDraft();
  }
  @action choose(index) {
    this.selections = {};
    this.sessionRows = null;
    this.clearDraft();
    this.index = index;
    this.error = '';
    this.result = '';
  }
  @action async submit(event) {
    event.preventDefault();
    if (this.busy || this.uncertain || !this.operation) return;
    this.error = '';
    this.result = '';
    this.draftPreview = '';
    this.sessionRows = null;
    let sent = false;
    try {
      const { path, method, body } = commercialPayload(
        this.operation,
        new FormData(event.currentTarget),
      );
      if (this.permissions.restricted(method, path))
        throw new Error('Esta operación está restringida para tu cuenta.');
      if (this.simulated) {
        this.draftPreview = JSON.stringify(
          simulateDraft(this.role, body),
          null,
          2,
        );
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
      if (path.startsWith('/admin/seguridad/sesiones/') && method === 'POST') {
        const id = path.split('/')[4];
        const listing = await this.session.request(
          '/admin/seguridad/sesiones',
          { query: { usuario: body.usuario } },
        );
        if (
          !listing.rows?.some(
            (row) =>
              row.sesion_id === id &&
              row.usuario_id === body.usuario &&
              row.resultado === 'EXITO' &&
              !row.fin,
          )
        ) {
          throw new Error(
            'La sesión indicada no está activa para ese usuario.',
          );
        }
        delete body.usuario;
      }
      sent = method !== 'GET';
      const data = await this.session.request(
        path,
        method === 'GET' ? { method, query: body } : { method, body },
      );
      if (
        path.startsWith('/admin/talento/asistencia/') &&
        path.endsWith('/historial')
      ) {
        this.draftPreview = JSON.stringify({
          eventos: Array.isArray(data) ? data.length : 0,
        });
      }
      if (path === '/admin/seguridad/sesiones') {
        this.sessionRows =
          data.rows?.map(
            ({ sesion_id, usuario_id, inicio, fin, motivo_fin }) => ({
              sesion_id,
              usuario_id,
              inicio,
              fin,
              motivo_fin,
            }),
          ) ?? [];
      }
      if (
        path.startsWith('/admin/nomina/') ||
        path.startsWith('/admin/contabilidad/')
      ) {
        const rows = Array.isArray(data)
          ? data
          : Array.isArray(data?.rows)
            ? data.rows
            : [data];
        this.draftPreview = JSON.stringify(
          rows.map((row) => ({
            id: row?.asiento_id ?? row?.rol_pago_id ?? row?.novedad_id,
            estado: row?.estado,
            glosa: row?.glosa,
            neto: row?.neto_pagar,
            ingresos: row?.total_ingresos,
            egresos: row?.total_egresos,
            obligaciones: row?.calculo_preliminar?.finanzas?.obligaciones,
            lineas: row?.asiento_detalle?.map((line) => ({
              cuenta: line.cuenta_contable?.codigo,
              debe: line.debe,
              haber: line.haber,
            })),
          })),
          null,
          2,
        );
      }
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
        {{#if @sectionButtons}}
          <h2>{{@title}}</h2>
          <nav class="admin-section-buttons" aria-label={{@title}}>
            {{#each this.entries as |entry index|}}
              <button
                type="button"
                disabled={{this.busy}}
                aria-pressed={{if (isSelected index this.index) "true" "false"}}
                {{on "click" (fn this.choose index)}}
              >{{entry.title}}</button>
            {{/each}}
          </nav>
        {{else}}
          <h2>{{if
              this.simulated
              "Operaciones simuladas"
              (if
                this.session.configuration.production
                "Operaciones"
                "Operaciones locales"
              )
            }}</h2>
          <label class="field">Operación
            <select {{on "change" this.select}} disabled={{this.busy}}>
              {{#each this.entries as |entry index|}}<option
                  value={{index}}
                >{{entry.title}}</option>{{/each}}
            </select>
          </label>
        {{/if}}{{#each this.entries as |entry index|}}
          {{#if (isSelected index this.index)}}
            {{#if this.usesPurchaseForm}}
              <PurchaseOrderForm @method={{entry.method}} />
            {{else}}
              <form
                {{on "submit" this.submit}}
                {{on "input" this.clearDraft}}
                {{on "change" this.updateSelection}}
              >
                {{#each this.fields key="name" as |field|}}
                  {{#if field.source}}<ReferenceSelect
                      @source={{field.source}}
                      @name={{field.name}}
                      @required={{unless field.optional true}}
                    />{{else}}<label class="field">{{fieldLabel field.name}}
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
                    </label>{{/if}}
                {{/each}}
                {{#unless this.simulated}}
                  <label><input type="checkbox" required />
                    {{if
                      this.session.configuration.production
                      "Confirmo que revisé los datos de esta operación."
                      "Confirmo que seleccioné registros del flujo de prueba."
                    }}</label>
                {{/unless}}
                <button
                  type="submit"
                  data-test-draft-submit
                  disabled={{if this.busy true this.uncertain}}
                >{{if
                    this.simulated
                    "Validar borrador"
                    this.operation.title
                  }}</button>
              </form>
            {{/if}}
          {{/if}}
        {{/each}}
        {{#if this.error}}<p role="alert">{{this.error}}</p>{{/if}}
        {{#if this.result}}<p role="status">{{this.result}}</p>{{/if}}
        {{#if this.sessionRows}}
          <div class="erp-table-wrap">
            <table class="erp-table">
              <caption>Sesiones del usuario consultado</caption>
              <thead><tr><th scope="col">Usuario</th><th
                    scope="col"
                  >Inicio</th><th scope="col">Fin</th><th scope="col">Motivo de
                    cierre</th></tr></thead>
              <tbody>
                {{#each this.sessionRows key="sesion_id" as |row|}}
                  <tr><td>{{row.inicio}}</td><td>{{if
                        row.fin
                        row.fin
                        "Activa"
                      }}</td><td>{{row.motivo_fin}}</td></tr>
                {{else}}
                  <tr><td colspan="3">No hay sesiones para este usuario.</td></tr>
                {{/each}}
              </tbody>
            </table>
          </div>
        {{/if}}
        {{#if this.draftPreview}}<details open data-test-draft-preview><summary
            >{{if
                this.simulated
                "Datos del borrador simulado"
                (if
                  this.session.configuration.production
                  "Resultado"
                  "Resultado local"
                )
              }}</summary><pre
              class="erp-table-wrap"
            >{{this.draftPreview}}</pre></details>{{/if}}
      </section>
    {{/if}}
  </template>
}
