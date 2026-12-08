/* global __BRASA_ISOLATED_TEST__ */

const MODE =
  import.meta.env.VITE_BRASA_TRANSPORT ||
  (import.meta.env.PROD ? 'fetch' : 'fixtures');

export function apiConfiguration() {
  if (__BRASA_ISOLATED_TEST__ || MODE === 'fixtures') {
    return { base: 'https://brasa.example.invalid/api/', fixtures: true };
  }

  if (MODE !== 'fetch') throw new Error('Transporte de API no reconocido');

  const base = new URL(import.meta.env.VITE_BRASA_API_URL || 'invalid');
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  const valid =
    (base.protocol === 'https:' ||
      (import.meta.env.DEV && base.protocol === 'http:' && loopback)) &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash &&
    /^\/api\/?$/.test(base.pathname);

  if (!valid || (import.meta.env.DEV && !loopback)) {
    throw new Error(
      'La URL pública de la API no está autorizada para este ambiente',
    );
  }

  base.pathname = '/api/';
  return { base: base.href, fixtures: false };
}
