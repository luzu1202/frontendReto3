import Component from '@glimmer/component';
import { service } from '@ember/service';
import { aclQaBodies, aclQaCode } from '../utils/acl-qa';
export default class AclQaPlan extends Component {
  @service session;
  get visible() {
    return (
      this.session.active &&
      !this.session.configuration?.production &&
      this.session.user.rol === 'SUPER_ADMIN'
    );
  }
  get plan() {
    return JSON.stringify(aclQaBodies(), null, 2);
  }
  <template>
    {{#if this.visible}}
      <section class="panel area">
        <details>
          <summary>Escenario simulado de ACL</summary>
          <p>{{aclQaCode}}</p>
          <p>La ejecución requiere autorización. Esta vista solo muestra los
            cuerpos preparados.</p>
          <pre class="erp-table-wrap">{{this.plan}}</pre>
        </details>
      </section>
    {{/if}}
  </template>
}
