import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

const KEY = 'brasa_token';

function storedToken() {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function persist(token) {
  try {
    if (token) window.sessionStorage.setItem(KEY, token);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* The session remains available in this tab's memory. */
  }
}

export default class SessionService extends Service {
  @service api;
  @tracked user = null;
  @tracked restrictions = [];
  @tracked token = null;
  @tracked state = 'initial';
  @tracked notice = null;
  revision = 0;
  pendingRestore = null;
  destination = null;

  get demo() {
    try {
      return this.api.configuration().fixtures;
    } catch {
      return false;
    }
  }

  get active() {
    return Boolean(this.token && this.user);
  }
  get passwordChangeRequired() {
    return Boolean(this.user?.cambio_clave);
  }

  clear(notice = null) {
    this.revision++;
    this.token = null;
    this.user = null;
    this.restrictions = [];
    this.state = 'guest';
    this.notice = notice;
    persist(null);
  }

  apply(token, user) {
    const { rutas_restringidas, ...profile } = user;
    this.token = token;
    this.user = profile;
    this.restrictions = Array.isArray(rutas_restringidas)
      ? rutas_restringidas
      : [];
    this.state = 'authenticated';
    this.notice = null;
    persist(token);
  }

  async restore() {
    if (!this.demo) return null;
    if (this.pendingRestore) return this.pendingRestore;
    if (this.state !== 'initial') return this.user;
    const token = storedToken();
    if (!token) {
      this.state = 'guest';
      return null;
    }

    const revision = ++this.revision;
    this.state = 'checking';
    this.pendingRestore = this.api
      .request('/auth/me', { token })
      .then((user) => {
        if (revision === this.revision) this.apply(token, user);
        return this.user;
      })
      .catch((error) => {
        if (revision === this.revision)
          this.clear(
            error.status === 401
              ? 'La sesión expiró o fue revocada.'
              : error.message,
          );
        return null;
      })
      .finally(() => {
        this.pendingRestore = null;
      });
    return this.pendingRestore;
  }

  async login(credentials) {
    this.clear();
    const revision = this.revision;
    const { token } = await this.api.request('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    if (revision !== this.revision) return null;
    const user = await this.api.request('/auth/me', { token });
    if (revision !== this.revision) return null;
    this.apply(token, user);
    return this.user;
  }

  register(fields) {
    return this.api.request('/auth/register', { method: 'POST', body: fields });
  }

  async request(path, options) {
    const revision = this.revision;
    try {
      return await this.api.request(path, { ...options, token: this.token });
    } catch (error) {
      if (
        revision === this.revision &&
        this.token &&
        error.status === 401 &&
        path !== '/auth/cambiar-clave'
      ) {
        this.clear('La sesión expiró o fue revocada.');
      }
      throw error;
    }
  }

  async logout() {
    const token = this.token;
    this.clear();
    this.destination = null;
    if (token) {
      try {
        await this.api.request('/auth/logout', { method: 'POST', token });
      } catch (error) {
        if (error.status !== 401) throw error;
      }
    }
  }

  async changePassword(fields) {
    const { revision, token } = this;
    try {
      await this.request('/auth/cambiar-clave', {
        method: 'POST',
        body: fields,
      });
    } catch (error) {
      if (error.status !== 401 || !token || revision !== this.revision)
        throw error;
      try {
        const profile = await this.api.request('/auth/me', { token });
        if (revision === this.revision) this.apply(token, profile);
      } catch (verification) {
        if (revision !== this.revision) throw verification;
        if (verification.status === 401) {
          this.clear(
            'La sesión expiró o fue revocada. Inicia sesión de nuevo.',
          );
          throw verification;
        }
        throw new Error(
          'No se pudo verificar tu sesión. Intenta de nuevo antes de cambiar la contraseña.',
          { cause: verification },
        );
      }
      throw error;
    }
    if (revision === this.revision)
      this.clear('Contraseña cambiada. Inicia sesión de nuevo.');
  }

  takeDestination() {
    const route = this.destination;
    this.destination = null;
    return route;
  }
}
