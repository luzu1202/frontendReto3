import EmberRouter from '@embroider/router';
import config from 'frontend-reto3/config/environment';

export default class Router extends EmberRouter {
  location = config.locationType;
  rootURL = config.rootURL;
}

Router.map(function () {
  this.route('carrito');
  this.route('checkout');
  this.route('seguimiento');
  this.route('login');
  this.route('registro');
  this.route('cambiar-clave');
  this.route('cuenta');
  this.route('caja');
  this.route('administracion');
  this.route('empleado');
  this.route('acceso-denegado');
  this.route('no-encontrado', { path: '/*path' });
});
