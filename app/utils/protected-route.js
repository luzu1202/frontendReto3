import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class ProtectedRoute extends Route {
  @service session;
  @service permissions;
  @service router;

  beforeModel() {
    const redirect = this.permissions.redirectFor(this.routeName);
    if (redirect === 'login' || redirect === 'cambiar-clave') {
      this.session.destination = this.routeName;
    }
    if (redirect) this.router.replaceWith(redirect);
  }
}
