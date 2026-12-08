import EmberRouter from '@embroider/router';
import config from 'frontend-reto3/config/environment';

export default class Router extends EmberRouter {
  location = config.locationType;
  rootURL = config.rootURL;
}

Router.map(function () {});
