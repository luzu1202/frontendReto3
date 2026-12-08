import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';

const account = {
  email: 'cliente@brasa.example.invalid',
  password: 'BrasaDemo2026',
};
const key = 'brasa_token';
module('Session and permissions', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(function () {
    window.sessionStorage.removeItem(key);
    this.session = this.owner.lookup('service:session');
    this.permissions = this.owner.lookup('service:permissions');
  });
  hooks.afterEach(function () {
    window.sessionStorage.removeItem(key);
  });

  test('logs in, verifies /me, persists token, then logs out and revokes', async function (assert) {
    await this.session.login(account);
    const token = this.session.token;
    assert.strictEqual(this.session.user.rol, 'CLIENTE');
    assert.strictEqual(window.sessionStorage.getItem(key), token);
    await this.session.logout();
    assert.false(this.session.active);
    assert.strictEqual(window.sessionStorage.getItem(key), null);
    await assert.rejects(
      this.session.api.request('/auth/me', { token }),
      (error) => error.status === 401,
    );
  });

  test('restores valid session and preserves ACL from /me', async function (assert) {
    window.sessionStorage.setItem(key, 'fictional');
    this.session.api.transport = () =>
      Response.json({
        id: 1,
        rol: 'CLIENTE',
        rutas_restringidas: ['ACL:GET:/mi-perfil'],
      });
    await this.session.restore();
    assert.true(this.session.active);
    assert.true(this.permissions.canVisit('cuenta'));
    assert.false(this.permissions.canPerform('perfil:consultar'));
    assert.false(this.permissions.canPerform('erp:editar'));
  });

  test('rejects expired restoration and clears authenticated session on 401', async function (assert) {
    window.sessionStorage.setItem(key, 'expired-fictional');
    await this.session.restore();
    assert.false(this.session.active);
    assert.strictEqual(window.sessionStorage.getItem(key), null);
    await this.session.login(account);
    await assert.rejects(
      this.session
        .request('/auth/me', { method: 'GET', timeout: 20 })
        .then(() => {
          this.session.api.transport = () =>
            Response.json({ error: 'Revocada' }, { status: 401 });
          return this.session.request('/auth/me');
        }),
      (error) => error.status === 401,
    );
    assert.false(this.session.active);
  });

  test('requires password change and forces fresh login afterward', async function (assert) {
    const email = 'temporal@brasa.example.invalid';
    await this.session.login({ ...account, email });
    assert.true(this.session.passwordChangeRequired);
    assert.strictEqual(this.permissions.redirectFor('cuenta'), 'cambiar-clave');
    await this.session.changePassword({
      actual: account.password,
      nueva: 'NuevaFicticia2026',
    });
    assert.false(this.session.active);
    await this.session.login({ email, password: 'NuevaFicticia2026' });
    assert.false(this.session.passwordChangeRequired);
    assert.true(this.permissions.canVisit('cuenta'));
  });

  test('denies unknown roles and allows only known scoped routes', async function (assert) {
    this.session.apply('fictional', { rol: 'ADMIN_DESCONOCIDO' });
    assert.deepEqual(this.permissions.links, []);
    assert.strictEqual(
      this.permissions.landing('administracion'),
      'acceso-denegado',
    );
    this.session.apply('fictional', { rol: 'EMPLEADO_VENTAS' });
    assert.true(this.permissions.canVisit('caja'));
    assert.false(this.permissions.canVisit('administracion'));
    assert.strictEqual(
      this.permissions.landing('https://outside.invalid'),
      'caja',
    );
  });

  test('registers synthetic customer and returns login contract', async function (assert) {
    const email = 'registro@brasa.example.invalid';
    const user = await this.session.register({
      email,
      password: account.password,
      nombres: 'Demo',
      apellidos: 'Sintético',
    });
    assert.strictEqual(user.rol, 'CLIENTE');
    await this.session.login({ email, password: account.password });
    assert.strictEqual(this.session.user.email, email);
    assert.true(this.session.active);
  });
});
