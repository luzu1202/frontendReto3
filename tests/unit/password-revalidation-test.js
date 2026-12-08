import { module, test } from 'qunit';
import { setupTest } from 'frontend-reto3/tests/helpers';

const key = 'brasa_token';
const credentials = {
  email: 'cliente@brasa.example.invalid',
  password: 'BrasaDemo2026',
};
const change = { actual: 'incorrecta', nueva: 'OtraClaveFicticia2026' };

module('Password change 401', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(function () {
    window.sessionStorage.removeItem(key);
    this.session = this.owner.lookup('service:session');
  });
  hooks.afterEach(() => window.sessionStorage.removeItem(key));

  test('preserves a valid session after the current password is rejected', async function (assert) {
    await this.session.login(credentials);
    const token = this.session.token;
    await assert.rejects(
      this.session.changePassword(change),
      (error) => error.status === 401 && /actual/.test(error.message),
    );
    assert.true(this.session.active);
    assert.strictEqual(window.sessionStorage.getItem(key), token);
  });

  test('clears the session if /me confirms that the token was revoked', async function (assert) {
    await this.session.login(credentials);
    await this.session.api.request('/auth/logout', {
      method: 'POST',
      token: this.session.token,
    });
    await assert.rejects(
      this.session.changePassword(change),
      (error) => error.status === 401,
    );
    assert.false(this.session.active);
    assert.strictEqual(window.sessionStorage.getItem(key), null);
    assert.true(this.session.notice.includes('Inicia sesión'));
  });

  test('reports a verification network error without invalidating the token or repeating the change', async function (assert) {
    await this.session.login(credentials);
    const token = this.session.token;
    const transport = this.session.api.transport.bind(this.session.api);
    this.session.api.transport = (url, options, fixtures) => {
      assert.step(url.pathname);
      if (url.pathname === '/api/auth/me')
        throw new TypeError('Synthetic offline failure');
      return transport(url, options, fixtures);
    };
    await assert.rejects(
      this.session.changePassword(change),
      /No se pudo verificar tu sesión/,
    );
    assert.verifySteps(['/api/auth/cambiar-clave', '/api/auth/me']);
    assert.true(this.session.active);
    assert.strictEqual(this.session.token, token);
  });
});
