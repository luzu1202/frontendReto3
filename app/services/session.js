import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

const FIXTURE_KEY = 'brasa_token';
const DEVELOPMENT_KEY = 'brasa_dev_token_v1';
const PRODUCTION_KEY = 'brasa_prod_token_v1';
const EXPIRED = 'La sesión expiró o fue revocada.';

export function jwtExpiresAt(token) {
  if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))
    return 0;
  try {
    const data = JSON.parse(
      atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')),
    );
    const deadline = data.exp * 1000;
    return Number.isSafeInteger(data.exp) && Number.isSafeInteger(deadline)
      ? deadline
      : 0;
  } catch {
    return 0;
  }
}

function storedToken(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function persist(key, token) {
  try {
    if (token) window.sessionStorage.setItem(key, token);
    else window.sessionStorage.removeItem(key);
  } catch {
    /* Keep this tab usable without browser storage. */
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
  expiryTimer = null;
  destination = null;

  get configuration() {
    try {
      return this.api.configuration();
    } catch {
      return null;
    }
  }

  get demo() {
    return this.configuration?.fixtures === true;
  }
  get operational() {
    const config = this.configuration;
    return config?.development === true || config?.production === true;
  }
  get enabled() {
    return this.demo || this.operational;
  }
  get storageKey() {
    if (this.configuration?.production) return PRODUCTION_KEY;
    return this.operational ? DEVELOPMENT_KEY : FIXTURE_KEY;
  }
  get active() {
    return Boolean(this.token && this.user);
  }
  get passwordChangeRequired() {
    return Boolean(this.user?.cambio_clave);
  }

  willDestroy() {
    clearTimeout(this.expiryTimer);
    super.willDestroy();
  }

  clear(notice = null) {
    this.revision++;
    clearTimeout(this.expiryTimer);
    this.expiryTimer = null;
    this.token = null;
    this.user = null;
    this.restrictions = [];
    this.state = 'guest';
    this.notice = notice;
    if (this.enabled) persist(this.storageKey, null);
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
    persist(this.storageKey, token);
    if (this.operational) this.scheduleExpiry(token);
  }

  scheduleExpiry(token) {
    clearTimeout(this.expiryTimer);
    const remaining = jwtExpiresAt(token) - Date.now();
    if (remaining <= 0) {
      this.clear(EXPIRED);
      return;
    }
    this.expiryTimer = setTimeout(
      () => {
        if (this.token === token) this.scheduleExpiry(token);
      },
      Math.min(remaining, 2147483647),
    );
  }

  async restore() {
    if (!this.enabled) return null;
    if (this.pendingRestore) return this.pendingRestore;
    if (this.state !== 'initial') return this.user;
    const token = storedToken(this.storageKey);
    if (!token) {
      this.state = 'guest';
      return null;
    }
    if (this.operational && jwtExpiresAt(token) <= Date.now()) {
      this.clear(EXPIRED);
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
        if (revision === this.revision) {
          if (error.status === 401) this.clear(EXPIRED);
          else {
            this.state = 'initial';
            this.notice = error.message;
          }
        }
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
    if (this.operational && jwtExpiresAt(token) <= Date.now())
      throw new Error('La API devolvió una sesión vencida o inválida.');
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
      )
        this.clear(EXPIRED);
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
          this.clear(EXPIRED + ' Inicia sesión de nuevo.');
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
