import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class ChangePasswordRoute extends Route {
  @service session;
  @service router;

  beforeModel() {
    if (!this.session.active) this.router.replaceWith('login');
  }
}
