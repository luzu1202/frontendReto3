import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { LinkTo } from '@ember/routing';
import { on } from '@ember/modifier';
import UiButton from './ui-button';
import UiAlert from './ui-alert';

export default class BrasaShell extends Component {
  @service session;
  @service cart;
  @service permissions;
  @service router;
  @tracked error = null;

  get showStoreLinks() {
    return this.router.currentRouteName === 'index';
  }

  get theme() {
    return ['administracion', 'caja', 'empleado'].includes(
      this.router.currentRouteName,
    )
      ? 'portal'
      : 'storefront';
  }

  @action async logout() {
    this.error = null;
    try {
      await this.session.logout();
    } catch {
      this.error =
        'Se cerró la sesión en esta pestaña. El servidor no confirmó el cierre.';
    }
    await this.router.transitionTo('login');
  }

  <template>
    <div class={{this.theme}}>
      <a class="skip" href="#main">Saltar al contenido</a>
      <header class="site-header">
        <div class="bar">
          <LinkTo
            @route="index"
            class="brand"
            aria-label="Brasa Urbana, inicio"
          >
            <span class="brand-mark" aria-hidden="true">BU</span>
            <span>Brasa <strong>Urbana</strong></span>
          </LinkTo>
          <nav aria-label="Navegación principal">
            <LinkTo @route="index">Tienda</LinkTo>
            {{#if this.showStoreLinks}}
              <a href="#historia">Nosotros</a>
              <a href="#contacto">Contacto</a>
            {{/if}}
            <LinkTo @route="carrito" class="cart-link">Carrito
              <span class="cart-count">{{this.cart.count}}</span></LinkTo>
            {{#if this.session.enabled}}
              {{#if this.session.active}}
                {{#each this.permissions.links as |link|}}
                  <LinkTo @route={{link.route}}>{{link.label}}</LinkTo>
                {{/each}}
                {{#if this.session.passwordChangeRequired}}
                  <LinkTo @route="cambiar-clave">Cambiar contraseña</LinkTo>
                {{/if}}
                <UiButton @type="button" {{on "click" this.logout}}>Cerrar
                  sesión</UiButton>
              {{else}}
                <LinkTo @route="login">Iniciar sesión</LinkTo>
                <LinkTo @route="registro">Crear cuenta</LinkTo>
              {{/if}}
            {{/if}}
          </nav>
        </div>
      </header>
      <main id="main" class="main-content" tabindex="-1">
        {{#if this.error}}<UiAlert @message={{this.error}} />{{/if}}
        {{yield}}
      </main>
      <footer class="site-footer">Brasa Urbana</footer>
    </div>
  </template>
}
