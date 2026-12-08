import Service, { service } from '@ember/service';
import { erpModules } from '../utils/erp-preview-fixtures';

export default class ErpPreviewService extends Service {
  @service session;
  @service permissions;

  get modules() {
    if (!this.session.demo || !this.permissions.canVisit('administracion'))
      return [];
    const role = this.session.user.rol;
    return erpModules
      .filter((module) => role === 'SUPER_ADMIN' || role === module.role)
      .map((module) => ({
        ...module,
        datasets: module.datasets.filter(
          ({ path }) => !this.permissions.restricted('GET', path),
        ),
      }))
      .filter(({ datasets }) => datasets.length);
  }
}
