import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';
import { on } from '@ember/modifier';

const load = modifier((_element, [start, path, query]) => {
  const controller = new AbortController();
  queueMicrotask(() => {
    if (!controller.signal.aborted) start(path, query, controller.signal);
  });
  return () => controller.abort();
});

export default class ReferenceSelect extends Component {
  @service api;
  @service session;
  @service permissions;
  @tracked loaded = null;
  @tracked error = '';
  @tracked search = '';

  get query() {
    return JSON.stringify(this.args.source.query ?? {});
  }

  get options() {
    const source = this.args.source;
    if (this.loaded?.path !== source.path || this.loaded?.query !== this.query)
      return [];
    const raw = source.list
      ? this.loaded.data?.[source.list]
      : this.loaded.data;
    if (!Array.isArray(raw)) return [];
    const rows = source.project ? source.project(raw) : raw;
    const options = rows
      .filter((row) => !source.filter || source.filter(row))
      .flatMap((row) => {
        const label = source.text(row);
        const value = row[source.id];
        return value != null && label
          ? [{ value: String(value), label: String(label) }]
          : [];
      });
    const term = this.search.trim().toLocaleLowerCase('es');
    return options.map((option) => ({
      ...option,
      selected: Boolean(source.automatic && options.length === 1),
      hidden: !option.label.toLocaleLowerCase('es').includes(term),
    }));
  }

  @action choose(event) {
    this.args.onSelect?.(event);
  }
  @action filter(event) {
    this.search = event.currentTarget.value;
  }

  @action async fetchOptions(path, query, signal) {
    this.error = '';
    if (!path) return;
    const source = this.args.source;
    if (!source.public && this.permissions.restricted('GET', path)) {
      this.error = 'Tu rol no tiene acceso a esta consulta.';
      return;
    }
    try {
      const client = source.public ? this.api : this.session;
      const data = await client.request(path, {
        query: JSON.parse(query),
        signal,
      });
      if (!signal.aborted) this.loaded = { path, query, data };
    } catch (error) {
      if (!signal.aborted)
        this.error =
          error.status === 403
            ? 'Consulta restringida para esta sesión.'
            : 'No se pudieron cargar las opciones.';
    }
  }

  <template>
    <div {{load this.fetchOptions @source.path this.query}}>
      {{#if this.options.length}}
        <label class="field">Filtrar
          {{@source.label}}
          <input type="search" {{on "input" this.filter}} />
        </label>
      {{/if}}
      <label class="field">{{@source.label}}
        <select
          name={{@name}}
          required={{@required}}
          multiple={{@source.multiple}}
          {{on "change" this.choose}}
        >
          {{#unless @source.multiple}}<option
              value=""
            >Seleccionar</option>{{/unless}}
          {{#each this.options key="value" as |entry|}}
            <option
              value={{entry.value}}
              selected={{entry.selected}}
              hidden={{entry.hidden}}
            >{{entry.label}}</option>
          {{/each}}
        </select>
      </label>
      {{#if this.error}}<p role="status">{{this.error}}</p>{{/if}}
      {{#unless @source.path}}<small>Selecciona primero el registro relacionado.</small>{{/unless}}
    </div>
  </template>
}
