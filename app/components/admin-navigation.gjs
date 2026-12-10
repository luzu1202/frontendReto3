import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { service } from '@ember/service';
import LocalWorkspace from './local-workspace';
import CommercialWorkspace from './commercial-workspace';
import ProductCrud from './product-crud';
import { workspaces } from '../utils/local-workspaces';
import { commercialForms } from '../utils/commercial-operations';

const modules = [
  { role: 'ADMIN_VENTAS', title: 'Ventas' },
  { role: 'ADMIN_COMPRAS', title: 'Compras' },
  { role: 'ADMIN_INVENTARIO', title: 'Inventarios', products: true },
  { role: 'ADMIN_TALENTO_HUMANO', title: 'Talento Humano' },
  { role: 'ADMIN_CONTABILIDAD', title: 'Contabilidad' },
  { role: 'SUPER_ADMIN', title: 'Seguridad', security: true },
];

export default class AdminNavigation extends Component {
  @service session;
  @service permissions;
  @tracked selectedRole = null;

  get modules() {
    if (!this.permissions.canVisit('administracion')) return [];
    const role = this.session.user?.rol;
    return modules
      .filter((item) => role === 'SUPER_ADMIN' || role === item.role)
      .filter(
        ({ role, products }) =>
          workspaces[role].some(
            ({ path }) => !this.permissions.restricted('GET', path),
          ) ||
          commercialForms[role].some(
            ({ method, path }) => !this.permissions.restricted(method, path),
          ) ||
          (products &&
            [
              'POST /productos',
              'PUT /productos/:id',
              'DELETE /productos/:id',
            ].some((entry) => {
              const [method, path] = entry.split(' ');
              return !this.permissions.restricted(method, path);
            })),
      );
  }

  get activeModule() {
    const entries = this.modules;
    return entries.find(({ role }) => role === this.selectedRole) ?? entries[0];
  }

  get navigation() {
    return this.modules.map((item) => ({
      ...item,
      active: item.role === this.activeModule?.role,
    }));
  }

  get activePane() {
    return this.activeModule ? [this.activeModule] : [];
  }

  @action choose(role) {
    this.selectedRole = role;
  }

  <template>
    <div class="admin-layout">
      <aside class="panel admin-sidebar">
        <h1>Administración</h1>
        <nav aria-label="Módulos administrativos">
          {{#each this.navigation key="role" as |item|}}
            <button
              type="button"
              aria-pressed={{if item.active "true" "false"}}
              data-test-admin-module={{item.role}}
              {{on "click" (fn this.choose item.role)}}
            >{{item.title}}</button>
          {{/each}}
        </nav>
      </aside>
      <div class="admin-content">
        {{#each this.activePane key="role" as |item|}}
          <LocalWorkspace
            @area="administracion"
            @role={{item.role}}
            @title={{item.title}}
            @sectionButtons={{true}}
          />
          {{#if item.products}}<ProductCrud />{{/if}}
          <CommercialWorkspace
            @area="administracion"
            @role={{item.role}}
            @sectionButtons={{true}}
            @title={{if
              item.security
              "Sesiones de usuario"
              "Acciones del módulo"
            }}
          />
        {{else}}
          <p role="status">No hay módulos habilitados para esta sesión.</p>
        {{/each}}
      </div>
    </div>
  </template>
}
