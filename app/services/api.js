/* global __BRASA_ISOLATED_TEST__ */
import Service from '@ember/service';
import {
  apiConfiguration,
  LOCAL_READONLY_ORIGIN,
  LOCAL_DEVELOPMENT_ORIGIN,
  PRODUCTION_BASE,
} from '../utils/api-config';
import { commercialAccess } from '../utils/commercial-operations';
import { workspaceReads } from '../utils/local-workspaces';
import { fixtureResponse } from '../utils/api-fixtures';

const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const LOCAL_READONLY_ENDPOINTS = new Set([
  'GET /health',
  'GET /catalogos',
  'GET /productos',
  'GET /promociones/vigentes',
]);
const PUBLIC_ENDPOINTS = new Set([
  ...LOCAL_READONLY_ENDPOINTS,
  'POST /auth/login',
  'POST /auth/register',
]);
const PRIVATE_AUTH_ENDPOINTS = new Set([
  'GET /auth/me',
  'POST /auth/logout',
  'POST /auth/cambiar-clave',
]);
const OPERATIONAL_ENDPOINTS = new Set([
  ...PUBLIC_ENDPOINTS,
  ...PRIVATE_AUTH_ENDPOINTS,
]);
const RESPONSE_TYPES = new Set(['json', 'text', 'blob']);
const MESSAGES = {
  400: 'Datos inválidos',
  401: 'Sesión o credenciales inválidas',
  403: 'Acceso denegado',
  404: 'Recurso no encontrado',
  409: 'La operación entró en conflicto con el estado actual',
  422: 'Revisa los datos enviados',
  429: 'Demasiadas solicitudes. Intenta más tarde.',
  500: 'Error interno del servidor',
};

function isPublicEndpoint(method, path) {
  return (
    PUBLIC_ENDPOINTS.has(method + ' ' + path.toLowerCase()) ||
    (method === 'GET' && /^\/productos\/\d+$/i.test(path))
  );
}

export class ApiError extends Error {
  constructor(
    message,
    { kind = 'http', status = null, details, payload, retryAfter } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.details = details;
    this.payload = payload;
    this.retryAfter = retryAfter;
  }
}

export function endpointUrl(base, path, query = {}) {
  const segments =
    typeof path === 'string' && path.startsWith('/')
      ? path.slice(1).split('/')
      : [];
  if (
    !segments.length ||
    segments.some(
      (part) => !/^[\w.~-]+$/.test(part) || part === '.' || part === '..',
    )
  ) {
    throw new ApiError('Ruta de API inválida', { kind: 'configuration' });
  }

  const url = new URL(segments.join('/'), base);
  for (const [key, value] of Object.entries(query)) {
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (entry !== null && entry !== undefined)
        url.searchParams.append(key, String(entry));
    }
  }

  return url;
}

export default class ApiService extends Service {
  defaultTimeout = 10000;

  configuration() {
    return apiConfiguration();
  }

  transport(url, options, fixtures) {
    if (fixtures) return fixtureResponse(url, options);
    if (__BRASA_ISOLATED_TEST__)
      throw new Error('Red deshabilitada en pruebas');
    // eslint-disable-next-line warp-drive/no-external-request-patterns -- This REST transport deliberately has no store dependency.
    return fetch(url, options);
  }

  async request(
    path,
    {
      method = 'GET',
      query,
      body,
      token,
      signal,
      timeout = this.defaultTimeout,
      responseType = 'json',
    } = {},
  ) {
    if (
      !METHODS.has(method) ||
      !RESPONSE_TYPES.has(responseType) ||
      !Number.isFinite(timeout) ||
      timeout <= 0 ||
      (method === 'GET' && body !== undefined)
    ) {
      throw new ApiError('Opciones de API inválidas', {
        kind: 'configuration',
      });
    }

    let configuration;
    try {
      configuration = this.configuration();
    } catch {
      throw new ApiError(
        'Configura la URL pública de la API para este ambiente',
        { kind: 'configuration' },
      );
    }

    const { base, fixtures, development, production } = configuration;
    const operational = development || production;
    const url = endpointUrl(base, path, query);
    const endpoint = method + ' ' + path;
    const workspaceQuery =
      endpoint === 'GET /admin/contabilidad/libros/diario'
        ? ['desde', 'hasta']
        : endpoint === 'GET /admin/seguridad/sesiones'
          ? ['usuario']
          : workspaceReads.get(endpoint);
    const productMutation =
      (method === 'POST' && path === '/productos') ||
      (['PUT', 'DELETE'].includes(method) &&
        /^\/productos\/[1-9]\d{0,9}$/.test(path));
    const access = productMutation ? 'private' : commercialAccess(method, path);
    if (
      !fixtures &&
      endpoint === 'GET /admin/seguridad/sesiones' &&
      !/^[1-9]\d{0,9}$/.test(url.searchParams.get('usuario') ?? '')
    )
      throw new ApiError('Indica un usuario para consultar sesiones', {
        kind: 'configuration',
      });
    const permitted = operational
      ? (production
          ? base === PRODUCTION_BASE
          : url.origin === LOCAL_DEVELOPMENT_ORIGIN) &&
        (access
          ? access === 'optional' || Boolean(token) === (access === 'private')
          : workspaceQuery
            ? Boolean(token)
            : OPERATIONAL_ENDPOINTS.has(endpoint) &&
              Boolean(token) === PRIVATE_AUTH_ENDPOINTS.has(endpoint))
      : url.origin === LOCAL_READONLY_ORIGIN &&
        LOCAL_READONLY_ENDPOINTS.has(endpoint) &&
        !token;
    if (
      url.origin !== new URL(base).origin ||
      (!fixtures &&
        (!permitted ||
          [...url.searchParams.keys()].some(
            (key) => !operational || !workspaceQuery?.includes(key),
          )))
    ) {
      throw new ApiError('Operación deshabilitada en este ambiente', {
        kind: 'configuration',
      });
    }

    const headers = new Headers();
    if (responseType === 'json') headers.set('Accept', 'application/json');
    let encodedBody;
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
      encodedBody = JSON.stringify(body);
    }
    if (token && !isPublicEndpoint(method, path))
      headers.set('Authorization', 'Bearer ' + token);

    const controller = new AbortController();
    const cancel = () =>
      controller.abort(
        new ApiError('Solicitud cancelada', { kind: 'cancelled' }),
      );
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(() => {
      controller.abort(
        new ApiError('La solicitud excedió el tiempo de espera', {
          kind: 'timeout',
        }),
      );
    }, timeout);

    try {
      controller.signal.throwIfAborted();
      const response = await this.transport(
        url,
        {
          method,
          headers,
          body: encodedBody,
          signal: controller.signal,
          credentials: 'omit',
          redirect: 'error',
          cache: 'no-store',
        },
        fixtures,
      );
      if (response.ok) {
        if (response.status === 204) return null;
        if (responseType === 'text') return await response.text();
        if (responseType === 'blob') return await response.blob();
        try {
          return await response.json();
        } catch {
          controller.signal.throwIfAborted();
          throw new ApiError('Respuesta JSON inválida', {
            kind: 'response',
            status: response.status,
          });
        }
      }

      const text = await response.text();
      let payload = text;
      if (response.headers.get('Content-Type')?.includes('json')) {
        try {
          payload = JSON.parse(text);
        } catch {
          /* Preserve original error body. */
        }
      }
      throw new ApiError(
        typeof payload?.error === 'string'
          ? payload.error
          : MESSAGES[response.status] || 'Error de la API',
        {
          status: response.status,
          details: payload?.details,
          payload,
          retryAfter: response.headers.get('Retry-After'),
        },
      );
    } catch (error) {
      if (controller.signal.aborted) throw controller.signal.reason;
      if (error instanceof ApiError) throw error;
      throw new ApiError('No se pudo conectar con la API', { kind: 'network' });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  }
}
