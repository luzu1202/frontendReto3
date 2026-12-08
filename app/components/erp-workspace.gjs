import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';

export default class ErpWorkspace extends Component {
  @service erpPreview;
  @tracked selection = '';
  @tracked query = '';

  get datasets() {
    return this.erpPreview.modules.flatMap(({ name, datasets }) =>
      datasets.map((dataset) => ({
        ...dataset,
        label: name + ' · ' + dataset.name,
      })),
    );
  }

  get dataset() {
    return (
      this.datasets.find(({ id }) => id === this.selection) ?? this.datasets[0]
    );
  }

  get rows() {
    const query = this.query.trim().toLocaleLowerCase('es');
    return (
      this.dataset?.rows.filter((row) =>
        row.some((value) => value.toLocaleLowerCase('es').includes(query)),
      ) ?? []
    ).map(([id, name, status, description]) => ({
      id,
      name,
      status,
      description,
    }));
  }

  @action choose(event) {
    this.selection = event.currentTarget.value;
    this.query = '';
  }

  @action search(event) {
    this.query = event.currentTarget.value;
  }

  <template>
    <section class="panel area">
      <h1>Administración</h1>
      {{#if this.dataset}}
        <p class="muted">Portal ERP de demostración</p>
        <label class="field">Consulta
          <select data-test-erp-dataset {{on "change" this.choose}}>
            {{#each this.datasets key="id" as |dataset|}}
              <option value={{dataset.id}}>{{dataset.label}}</option>
            {{/each}}
          </select>
        </label>
        <label class="field">Buscar registros
          <input
            data-test-erp-search
            type="search"
            value={{this.query}}
            {{on "input" this.search}}
          />
        </label>
        <h2>{{this.dataset.name}}</h2>
        <div class="erp-table-wrap">
          <table class="erp-table">
            <thead><tr><th scope="col">Referencia</th><th
                  scope="col"
                >Registro</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              {{#each this.rows key="id" as |row|}}
                <tr data-test-erp-row>
                  <th scope="row">{{row.id}}</th>
                  <td><details><summary
                      >{{row.name}}</summary>{{row.description}}</details></td>
                  <td>{{row.status}}</td>
                </tr>
              {{else}}
                <tr><td colspan="3" role="status">No hay registros para esta
                    búsqueda.</td></tr>
              {{/each}}
            </tbody>
          </table>
        </div>
      {{else}}
        <p>Las consultas ERP de esta fase están disponibles en el modo de
          demostración.</p>
      {{/if}}
    </section>
  </template>
}
