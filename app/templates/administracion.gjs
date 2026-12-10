import AdminNavigation from '../components/admin-navigation';
import AclQaPlan from '../components/acl-qa-plan';
import CommercialWorkspace from '../components/commercial-workspace';
import ErpWorkspace from '../components/erp-workspace';
import { service } from '@ember/service';
import Component from '@glimmer/component';

export default class Administracion extends Component {
  @service session;

  <template>
    {{#if this.session.operational}}
      <AdminNavigation />
    {{else}}
      <ErpWorkspace />
      <CommercialWorkspace @area="administracion" />
    {{/if}}
    <AclQaPlan />
  </template>
}
