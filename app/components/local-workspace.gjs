import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { modifier } from 'ember-modifier';
import { workspaces, workspaceRows } from '../utils/local-workspaces';

const isCurrent = (index, selected) => index === selected;
const initialize = modifier((_element, [start]) => start());
const columnLabel = (field) => field.split('.').at(-1).replaceAll('_', ' ');

export default class LocalWorkspace extends Component {
  @service session;
  @service permissions;
  @tracked index = 0;
  @tracked rows = [];
  @tracked busy = false;
  @tracked error = '';
  @tracked page = 1;
  @tracked total = null;
  @tracked query = '';
  @tracked channel = '';
  request = null;

  get datasets() {
    if (!this.session.active || !this.permissions.canVisit(this.args.area))
      return [];
    const key =
      this.args.area === 'administracion'
        ? (this.args.role ?? this.session.user.rol)
        : this.args.area;
    if (
      this.args.role &&
      ![this.args.role, 'SUPER_ADMIN'].includes(this.session.user.rol)
    )
      return [];
    return (Object.hasOwn(workspaces, key) ? workspaces[key] : []).filter(
      ({ path }) => !this.permissions.restricted('GET', path),
    );
  }
  get dataset() {
    return this.datasets[this.index];
  }
  get columns() {
    return (this.dataset?.fields ?? []).filter(
      (field) => !field.endsWith('_id'),
    );
  }
  get shownRows() {
    const query = this.dataset?.search
      ? ''
      : this.query.trim().toLocaleLowerCase('es');
    return this.rows.filter((row) =>
      row.cells.some((value) => value.toLocaleLowerCase('es').includes(query)),
    );
  }
  get canGoBack() {
    return this.page > 1 && !this.busy;
  }
  get canGoNext() {
    return Boolean(
      this.dataset?.pageSize &&
      this.page * this.dataset.pageSize < this.total &&
      !this.busy,
    );
  }

  @action start() {
    let connected = true;
    queueMicrotask(() => {
      if (connected) this.load();
    });
    return () => {
      connected = false;
      this.request?.abort();
      this.request = null;
    };
  }
  async load() {
    const dataset = this.dataset;
    if (!dataset) return;
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    this.error = '';
    this.rows = [];
    this.total = null;
    this.busy = true;
    try {
      const query = {};
      if (dataset.pageSize) query.page = this.page;
      if (dataset.search && this.query.trim()) query.q = this.query.trim();
      if (dataset.channel && this.channel) query.canal = this.channel;
      const payload = await this.session.request(dataset.path, {
        query,
        signal: request.signal,
      });
      if (this.request !== request) return;
      const cells = workspaceRows(
        { ...dataset, fields: this.columns },
        payload,
      );
      const details = dataset.details
        ? workspaceRows({ ...dataset, fields: dataset.details }, payload)
        : [];
      this.rows = cells.map((values, index) => ({
        cells: values,
        details: (details[index] || []).map((value, field) => ({
          value,
          name: columnLabel(dataset.details[field]),
        })),
      }));
      this.total = Number.isSafeInteger(payload?.total) ? payload.total : null;
    } catch (error) {
      if (this.request !== request) return;
      this.error =
        error.status === 401
          ? 'La sesión expiró.'
          : error.status === 403
            ? 'El servidor denegó esta consulta.'
            : 'No se pudo completar la consulta. Vuelve a intentarlo.';
    } finally {
      if (this.request === request) this.busy = false;
    }
  }
  @action select(index) {
    this.index = index;
    this.query = '';
    this.channel = '';
    this.page = 1;
    this.load();
  }
  @action selectFromInput(event) {
    this.select(Number(event.currentTarget.value));
  }
  @action filter(event) {
    this.query = event.currentTarget.value;
  }
  @action filterChannel(event) {
    this.channel = event.currentTarget.value;
  }
  @action apply(event) {
    event.preventDefault();
    this.page = 1;
    this.load();
  }
  @action refresh() {
    this.load();
  }
  @action previous() {
    if (this.canGoBack) {
      this.page--;
      this.load();
    }
  }
  @action next() {
    if (this.canGoNext) {
      this.page++;
      this.load();
    }
  }

  <template>
    {{#if this.session.operational}}
      <section class="panel area" {{initialize this.start}}>
        <h1>{{@title}}</h1>
        {{#if this.dataset}}
          {{#if @sectionButtons}}
            <nav
              class="admin-section-buttons"
              aria-label="Consultas del módulo"
            >
              {{#each this.datasets as |dataset index|}}
                <button
                  type="button"
                  aria-pressed={{if
                    (isCurrent index this.index)
                    "true"
                    "false"
                  }}
                  {{on "click" (fn this.select index)}}
                >{{dataset.name}}</button>
              {{/each}}
            </nav>
          {{else}}
            <label class="field">Consulta
              <select {{on "change" this.selectFromInput}}>
                {{#each this.datasets as |dataset index|}}
                  <option value={{index}}>{{dataset.name}}</option>
                {{/each}}
              </select>
            </label>
          {{/if}}
          <form {{on "submit" this.apply}}>
            <label class="field">Buscar
              <input
                type="search"
                maxlength="80"
                value={{this.query}}
                {{on "input" this.filter}}
              />
            </label>
            {{#if this.dataset.channel}}
              <label class="field">Canal
                <select {{on "change" this.filterChannel}}>
                  <option value="">Todos</option><option>WEB</option><option
                  >LOCAL</option>
                </select>
              </label>
            {{/if}}
            {{#if this.dataset.search}}<button type="submit">Aplicar filtros</button>{{/if}}
          </form>
          {{#if this.busy}}
            <p role="status">Consultando…</p>
          {{else if this.error}}
            <p role="alert">{{this.error}}</p>
            <button
              type="button"
              data-test-workspace-retry
              {{on "click" this.refresh}}
            >Reintentar</button>
          {{else if this.shownRows.length}}
            <div class="erp-table-wrap">
              <table class="erp-table">
                <caption>{{this.dataset.name}}</caption>
                <thead><tr>{{#each this.columns as |field|}}<th
                        scope="col"
                      >{{columnLabel field}}</th>{{/each}}{{#if
                      this.dataset.details
                    }}<th scope="col">Detalle</th>{{/if}}</tr></thead>
                <tbody>
                  {{#each this.shownRows as |row|}}
                    <tr>{{#each row.cells as |value|}}<td
                        >{{value}}</td>{{/each}}
                      {{#if row.details.length}}<td><details><summary>Ver
                              detalle</summary><ul>{{#each
                                row.details
                                as |detail|
                              }}<li>{{detail.name}}:
                                  {{detail.value}}</li>{{/each}}</ul></details></td>{{/if}}</tr>
                  {{/each}}
                </tbody>
              </table>
            </div>
          {{else}}
            <p role="status">No se encontraron registros.</p>
          {{/if}}
          {{#if this.dataset.pageSize}}
            <nav aria-label="Paginación">
              <button
                type="button"
                disabled={{unless this.canGoBack true}}
                {{on "click" this.previous}}
              >Anterior</button>
              <span>Página {{this.page}}</span>
              <button
                type="button"
                disabled={{unless this.canGoNext true}}
                data-test-workspace-next
                {{on "click" this.next}}
              >Siguiente</button>
            </nav>
          {{/if}}
          {{#unless this.session.active}}<p>Vuelve a iniciar sesión para
              continuar.</p>{{/unless}}
        {{else}}
          <p role="status">No hay consultas disponibles para esta sesión.</p>
        {{/if}}
      </section>
    {{else}}
      {{yield}}
    {{/if}}
  </template>
}
