import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { waitFor } from '@ember/test-waiters';
import UiButton from './ui-button';
import UiField from './ui-field';
import UiAlert from './ui-alert';
import UiLoading from './ui-loading';

export default class AuthForm extends Component {
  @service session;
  @service permissions;
  @service router;
  @tracked error = null;
  @tracked pending = false;

  get login() {
    return this.args.mode === 'login';
  }
  get registration() {
    return this.args.mode === 'registro';
  }
  get changing() {
    return this.args.mode === 'cambiar-clave';
  }

  get title() {
    if (this.registration) return 'Crear cuenta';
    if (this.changing) return 'Cambiar contraseña';
    return 'Iniciar sesión';
  }

  @action
  @waitFor
  async submit(event) {
    event.preventDefault();
    if (this.pending) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    this.error = null;
    this.pending = true;
    try {
      if (this.changing) {
        await this.session.changePassword(fields);
        form.reset();
        await this.router.replaceWith('login');
        return;
      }

      const { email, password } = fields;
      if (this.registration) await this.session.register(fields);
      const user = await this.session.login({ email, password });
      if (!user) return;
      form.reset();
      const destination = this.session.passwordChangeRequired
        ? null
        : this.session.takeDestination();
      await this.router.replaceWith(this.permissions.landing(destination));
    } catch (error) {
      if (this.changing && !this.session.active) {
        form.reset();
        await this.router.replaceWith('login');
      } else {
        this.error = error;
      }
    } finally {
      this.pending = false;
    }
  }

  <template>
    {{#if this.session.enabled}}
      <section class="panel auth-panel">
        <h1>{{this.title}}</h1>
        {{#if this.login}}
          {{#if this.session.demo}}
            <p class="muted">Acceso de demostración. Usa solo cuentas ficticias.</p>
            <p class="demo"><strong>Cliente:</strong>
              cliente@brasa.example.invalid<br /><strong>Contraseña:</strong>
              BrasaDemo2026</p>
          {{/if}}
        {{/if}}
        {{#if this.registration}}
          {{#if this.session.demo}}<p class="muted">Usa un correo ficticio con
              dominio .invalid.</p>{{/if}}
        {{/if}}
        {{#if this.changing}}<p class="muted">Al guardar la nueva contraseña
            deberás iniciar sesión otra vez.</p>{{/if}}
        {{#if this.session.notice}}<p
            role="status"
          >{{this.session.notice}}</p>{{/if}}
        {{#if this.error}}<UiAlert
            @message={{this.error.message}}
            @details={{this.error.details}}
          />{{/if}}
        <form {{on "submit" this.submit}}>
          {{#if this.registration}}
            <UiField
              @label="Nombres"
              @name="nombres"
              @type="text"
              @autocomplete="given-name"
              maxlength="80"
            />
            <UiField
              @label="Apellidos"
              @name="apellidos"
              @type="text"
              @autocomplete="family-name"
              maxlength="80"
            />
          {{/if}}
          {{#if this.changing}}
            <UiField
              @label="Contraseña actual"
              @name="actual"
              @type="password"
              @autocomplete="current-password"
              maxlength="72"
            />
            <UiField
              @label="Nueva contraseña"
              @name="nueva"
              @type="password"
              @autocomplete="new-password"
              minlength="12"
              maxlength="72"
            />
          {{else}}
            <UiField
              @label="Correo"
              @name="email"
              @type="email"
              @autocomplete="username"
              maxlength="120"
            />
            {{#if this.registration}}
              <UiField
                @label="Contraseña"
                @name="password"
                @type="password"
                @autocomplete="new-password"
                minlength="8"
                maxlength="72"
              />
            {{else}}
              <UiField
                @label="Contraseña"
                @name="password"
                @type="password"
                @autocomplete="current-password"
                minlength="8"
                maxlength="72"
              />
            {{/if}}
          {{/if}}
          <UiButton
            @type="submit"
            @disabled={{this.pending}}
          >{{this.title}}</UiButton>
          {{#if this.pending}}<UiLoading @message="Procesando…" />{{/if}}
        </form>
        {{#if this.login}}<p><LinkTo @route="registro">Crear una cuenta</LinkTo></p>{{/if}}
        {{#if this.registration}}<p><LinkTo @route="login">Volver a iniciar
              sesión</LinkTo></p>{{/if}}
      </section>
    {{else}}
      <section class="panel auth-panel">
        <h1>Catálogo de solo lectura</h1>
        <p>El acceso a cuentas está reservado para una fase posterior.</p>
        <LinkTo @route="index">Volver a la tienda</LinkTo>
      </section>
    {{/if}}
  </template>
}
