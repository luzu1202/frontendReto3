/* global __BRASA_ISOLATED_TEST__ */

export const LOCAL_READONLY_ORIGIN = 'http://127.0.0.1:3000';
export const LOCAL_DEVELOPMENT_ORIGIN = 'http://127.0.0.1:3001';
export const PRODUCTION_ORIGIN = 'https://brasa-urbana-backend.onrender.com';
export const PRODUCTION_BASE = PRODUCTION_ORIGIN + '/api/';

const MODE =
  import.meta.env.VITE_BRASA_TRANSPORT ||
  (import.meta.env.PROD ? 'fetch' : 'fixtures');

export function apiConfiguration() {
  return resolveApiConfiguration(
    __BRASA_ISOLATED_TEST__ ? 'fixtures' : MODE,
    import.meta.env.VITE_BRASA_API_URL,
  );
}

export function resolveApiConfiguration(mode, endpoint) {
  if (mode === 'fixtures') {
    return { base: 'https://brasa.example.invalid/api/', fixtures: true };
  }

  if (mode === 'production') {
    if (
      endpoint !== PRODUCTION_BASE &&
      endpoint !== PRODUCTION_BASE.slice(0, -1)
    ) {
      throw new Error('La URL de producción no está autorizada');
    }
    return { base: PRODUCTION_BASE, fixtures: false, production: true };
  }
  const development = mode === 'development';
  if (!development && mode !== 'fetch')
    throw new Error('Transporte de API no reconocido');

  const base = new URL(endpoint || 'invalid');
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
