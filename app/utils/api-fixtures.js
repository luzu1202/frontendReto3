import { catalogFixture } from './catalog-fixtures';

const accounts = [
  ['cliente', 'CLIENTE', false],
  ['caja', 'EMPLEADO_VENTAS', false],
  ['admin', 'SUPER_ADMIN', false],
  ['temporal', 'CLIENTE', true],
];

const users = new Map(
  accounts.map(([alias, rol, cambio_clave], index) => {
    const email = alias + '@brasa.example.invalid';
    return [
      email,
      {
        id: index + 1,
        nombres: alias,
        apellidos: 'Demo',
        email,
        rol,
        cambio_clave,
      },
    ];
  }),
);
const password = 'BrasaDemo2026';
const empty = () => new Response(null, { status: 204 });
const error = (status, message, details) =>
  Response.json(
    { error: message, ...(details ? { details } : {}) },
    { status },
  );

function identity(options) {
  const token = options.headers
    .get('Authorization')
    ?.match(/^Bearer (fixture:(\d+):[a-f0-9-]+)$/);
  if (!token || revoked.has(token[1])) return undefined;
  return [
    ...[...localAccounts.values()].map(({ account }) => account),
    ...users.values(),
  ].find((u) => String(u.id) === token[2]);
}

export function fixtureResponse(url, options) {
  const key = options.method + ' ' + url.pathname;
  const catalog = catalogFixture(key);
  if (catalog) return catalog;
  const user = identity(options);
  const body = options.body ? JSON.parse(options.body) : {};
  switch (key) {
    case 'GET /api/health':
      return Response.json({ ok: true });
    case 'POST /api/auth/register': {
      const details = [];
      for (const name of ['nombres', 'apellidos']) {
        if (
          typeof body[name] !== 'string' ||
          !body[name].trim() ||
          body[name].length > 80
        ) {
          details.push({ path: name, msg: 'Revisa este campo' });
        }
      }
      if (!/^[^\s@]+@[^\s@]+\.invalid$/i.test(body.email || ''))
        details.push({ path: 'email', msg: 'Correo inválido' });
      if (
        typeof body.password !== 'string' ||
        body.password.length < 8 ||
        new TextEncoder().encode(body.password).length > 72
      ) {
        details.push({ path: 'password', msg: 'Contraseña inválida' });
      }
      if (details.length) return error(400, 'Datos invalidos', details);
      if (users.has(body.email) || localAccounts.has(body.email))
        return error(409, 'Operacion no disponible');
      const account = {
        id: 100 + localAccounts.size,
        nombres: body.nombres,
        apellidos: body.apellidos,
        email: body.email,
        rol: 'CLIENTE',
        cambio_clave: false,
      };
      localAccounts.set(body.email, { account, password: body.password });
      return Response.json(account, { status: 201 });
    }
    case 'POST /api/auth/login': {
      const local = localAccounts.get(body.email);
      const account = local?.account || users.get(body.email);
      return account && body.password === (local?.password || password)
        ? Response.json({
            token: 'fixture:' + account.id + ':' + crypto.randomUUID(),
            usuario: account,
          })
        : error(401, 'Credenciales inválidas');
    }
    case 'GET /api/auth/me':
      return user
        ? Response.json({ ...user, rutas_restringidas: [] })
        : error(401, 'Sesión inválida');
    case 'POST /api/auth/logout':
      if (!user) return error(401, 'Sesión inválida');
      revoked.add(options.headers.get('Authorization').slice(7));
      return empty();
    case 'POST /api/auth/cambiar-clave':
      if (
        !user ||
        body.actual !== (localAccounts.get(user.email)?.password || password)
      )
        return error(401, 'Contraseña actual inválida');
      if (
        typeof body.nueva !== 'string' ||
        body.nueva.length < 12 ||
        new TextEncoder().encode(body.nueva).length > 72 ||
        body.nueva === body.actual
      )
        return error(400, 'Use una contraseña nueva de 12 a 72 bytes');
      localAccounts.set(user.email, {
        account: { ...user, cambio_clave: false },
        password: body.nueva,
      });
      revoked.add(options.headers.get('Authorization').slice(7));
      return empty();
    default:
      return error(404, 'Ruta no encontrada');
  }
}

const localAccounts = new Map();
const revoked = new Set();

export function resetAuthFixtures() {
  localAccounts.clear();
  revoked.clear();
}
