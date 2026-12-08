import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class ShopRoute extends Route {
  @service catalog;
  model() {
    void this.catalog.load();
  }
}
