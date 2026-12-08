/* global __BRASA_ISOLATED_TEST__ */

export const LOCAL_READONLY_ORIGIN = 'http://127.0.0.1:3000';
export const LOCAL_DEVELOPMENT_ORIGIN = 'http://127.0.0.1:3001';

const MODE =
  import.meta.env.VITE_BRASA_TRANSPORT ||
  (import.meta.env.PROD ? 'fetch' : 'fixtures');

export function apiConfiguration() {
  if (__BRASA_ISOLATED_TEST__ || MODE === 'fixtures') {
    return { base: 'https://brasa.example.invalid/api/', fixtures: true };
  }

  const development = MODE === 'development';
  if (!development && MODE !== 'fetch')
    throw new Error('Transporte de API no reconocido');

  const base = new URL(import.meta.env.VITE_BRASA_API_URL || 'invalid');
  const valid =
    base.origin ===
      (development ? LOCAL_DEVELOPMENT_ORIGIN : LOCAL_READONLY_ORIGIN) &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash &&
    /^\/api\/?$/.test(base.pathname);

  if (!valid) {
    throw new Error(
      'La URL pública de la API no está autorizada para este ambiente',
    );
  }

  base.pathname = '/api/';
  return { base: base.href, fixtures: false, development };
}
