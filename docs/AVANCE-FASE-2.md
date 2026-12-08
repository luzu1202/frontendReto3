# Brasa Urbana · Avance de la Fase 2

8 de diciembre de 2026 · AndresPC

## 1. Resumen

Fundamentos de Ember para tienda, ingreso, registro, cambio de clave, cliente, caja, administración, autoservicio de asistencia, acceso denegado y página no encontrada. Las pantallas de operación son provisionales. El entorno de demostración usa exclusivamente fixtures.

Referencias de contrato: [auditoría de Fase 1](AUDITORIA-FASE-1.md) e [inventario del Reto 2](inventario-api-reto2.csv).

## 2. Archivos

| Archivos                                                                                      | Responsabilidad                                                                                   |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `app/services/api.js`, `app/utils/api-config.js`, `app/utils/api-fixtures.js`                 | Transporte REST, configuración y respuestas simuladas.                                            |
| `app/services/session.js`, `app/services/permissions.js`                                      | Sesión reactiva, persistencia por pestaña, permisos y destino autorizado.                         |
| `app/router.js`, `app/routes/*`, `app/utils/protected-route.js`, `app/templates/*.gjs`        | Navegación, guardas, estados y pantallas provisionales.                                           |
| `app/components/*.gjs`, `app/styles/app.css`, `index.html`, `public/images/la-urbana.jpg`     | Marca BU, recursos del Reto 2, formularios y estados accesibles, estilos móvil/escritorio.        |
| `vite.config.mjs`                                                                             | Servidor de desarrollo en IPv4 loopback, puerto estricto 4200 y aislamiento del build de pruebas. |
| `tests/unit/api-test.js`, `tests/unit/session-test.js`, `tests/acceptance/navigation-test.js` | QUnit para API, sesión, permisos y navegación.                                                    |
| `docs/AVANCE-FASE-2.md`, `docs/evidencias-fase-2/`                                            | Registro y capturas verificadas.                                                                  |

## 3. Arquitectura

Las rutas verifican sesión y RBAC local antes de entrar a las áreas protegidas. `session` llama a `api` y entrega el Bearer de manera explícita; `api` no conoce `session`. `permissions` aplica reglas positivas por ámbito y restricciones `ACL:MÉTODO:ruta`. Los formularios Glimmer esperan la confirmación, mantienen el foco nativo de campos y renderizan mensajes de validación. Componentes compartidos: botón, campo, alerta, carga, marco visual y estado vacío.

### Configuración pública

| Clave                  | Desarrollo                                                                           | Pruebas                                            | Producción                                                              |
| ---------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------- |
| `VITE_BRASA_TRANSPORT` | `fixtures` por defecto. `fetch` es una opción explícita para backend en loopback.    | `npm test` activa fixtures y bloquea `fetch` real. | `fetch` por defecto; `fixtures` solo si se solicita de forma explícita. |
| `VITE_BRASA_API_URL`   | Opcional en fixtures. En modo fetch, URL absoluta de loopback que termine en `/api`. | Ignorada por el build aislado.                     | Debe declararse para fetch, con URL HTTPS y ruta `/api`.                |

El comando de desarrollo es `npm run start`. La instancia queda limitada a `http://127.0.0.1:4200`.

Las variables Vite se incluyen en el cliente. Contienen configuración pública. No hay URL de Render predeterminada ni fallback. El transporte fetch de esta fase habilita únicamente GET. La sesión y los POST de demostración operan dentro del proceso JavaScript en el navegador. Las peticiones usan timeout de 10 s de forma predeterminada, configurable por solicitud, y aceptan `AbortSignal`. Los orígenes derivados de URLs absolutas, rutas escapadas o redirecciones quedan fuera del transporte.

## 4. Contratos usados

| Método y ruta                  | Solicitud                            | Respuesta usada                                                          |
| ------------------------------ | ------------------------------------ | ------------------------------------------------------------------------ |
| GET `/api/health`              | Sin cuerpo                           | 200 `{ok:true}`.                                                         |
| POST `/api/auth/login`         | `{email,password}`                   | 200 `{token,usuario}`.                                                   |
| POST `/api/auth/register`      | `{nombres,apellidos,email,password}` | 201 usuario público. El frontend abre sesión con una solicitud separada. |
| GET `/api/auth/me`             | Bearer                               | 200 perfil y `rutas_restringidas`, 401 si la sesión no es válida.        |
| POST `/api/auth/logout`        | Bearer                               | 204.                                                                     |
| POST `/api/auth/cambiar-clave` | Bearer y `{actual,nueva}`            | 204 y nuevo ingreso requerido.                                           |

El cliente admite JSON, texto y blobs, además de 204 sin cuerpo. Expone código HTTP, detalles de validación, mensaje disponible y `Retry-After`. Conserva el cuerpo de error cuando el servidor responde texto. No reintenta mutaciones. El JWT real es emitido y validado en el backend. Los fixtures usan tokens ficticios y estado de ejemplo, sin acceso a datos ni servicios reales.

## 5. Decisiones

- Se usó un servicio `fetch` inyectable con normalización por contrato. La API REST no requiere un store para este alcance.
- Se mantuvo `sessionStorage` por pestaña, como en el Reto 2. El cliente pide `/auth/me` después del login y al restaurar la sesión. Un cambio de contraseña exitoso y un 401 en una solicitud autenticada ordinaria limpian el estado local. Un 403 se conserva como denegación.
- El retorno después de login es un nombre de ruta autorizado. Se descartan destinos externos, roles desconocidos y acciones fuera de la lista positiva. El servidor sigue decidiendo la autorización efectiva.
- Se adaptó la marca BU, la foto local de La Urbana, terracota y crema para la tienda y tonos oscuros para Caja y Administración. Tipografía original DM Sans / Space Grotesk con fuentes de sistema como respaldo.
- Las cuentas de ejemplo son `cliente@brasa.example.invalid`, `caja@brasa.example.invalid`, `admin@brasa.example.invalid` y `temporal@brasa.example.invalid`; clave ficticia `BrasaDemo2026`. Altas y cambios de clave en fixtures viven en memoria de la página. Al recargar se restablece ese escenario de ejemplo.

## 6. Build, lint y test

| Comando                                                      | Estado final                                                   | Evidencia                                                                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run build`                                              | Código 0                                                       | Build de producción en `dist/index.html` con las guardas finales. JS principal 571,25 kB (174,29 kB gzip). |
| `npm run lint`                                               | Código 0                                                       | ESLint, Prettier, Stylelint y Ember Template Lint.                                                         |
| `npm test`                                                   | Código 0                                                       | Chrome 158, 19 aprobadas, 0 fallidas, 0 omitidas.                                                          |
| `npm run start -- --host 127.0.0.1 --port 4200 --strictPort` | Activo, HTTP 200 y escucha exclusivamente en `127.0.0.1:4200`. | `VITE_BRASA_TRANSPORT=fixtures` en el proceso local.                                                       |

Los comandos de compilación, lint y pruebas se ejecutaron sin solaparlos. Se corrigieron los avisos iniciales de formato y se limitó la excepción de la regla WarpDrive a la línea de transporte `fetch`.

## 7. Pruebas

19 pruebas en total. Nueve de API, seis de sesión/permisos, tres de navegación protegida y una comprobación de infraestructura del scaffold. Cubren codificación de consultas, 204, JSON, texto y blobs, códigos 400/401/403/404/409/422/429/500, errores de red, cancelación, timeout, ausencia de reintentos en POST, aislamiento de Render, encabezados Bearer, origen, registro, restauración, revocación, cierre, cambio obligatorio, restricciones y roles desconocidos. El recorrido visual en Chrome también bloqueó y registró cualquier intento de acceso a Render.

## 8. Evidencias visuales

Diez capturas en Chrome. El recorrido verificó los títulos, el aspecto diferenciado del portal, la carga de la foto de la tienda, el retorno protegido y el ancho móvil sin desplazamiento horizontal. Registró cero errores de página y cero intentos de solicitar Render.

- [Tienda de escritorio](evidencias-fase-2/01-tienda.png).
- [Ingreso tras intentar una ruta protegida](evidencias-fase-2/02-login.png).
- [Registro](evidencias-fase-2/03-registro.png).
- [Página no encontrada](evidencias-fase-2/04-no-encontrada.png).
- [Cuenta de cliente](evidencias-fase-2/05-cuenta.png).
- [Cliente sin acceso a Administración](evidencias-fase-2/06-acceso-denegado.png).
- [Caja](evidencias-fase-2/07-caja.png).
- [Administración](evidencias-fase-2/08-administracion.png).
- [Cambio obligatorio de contraseña](evidencias-fase-2/09-cambio-clave.png).
- [Tienda móvil (390 px)](evidencias-fase-2/10-tienda-movil.png).

## 9. Git

Commit inicial local `b59071d`, `chore: initialize Ember frontend and document Reto 2 audit`. Se revisaron 42 archivos y las exclusiones de `.gitignore`. Las coincidencias de correo en el lockfile eran metadatos de deprecación de paquetes. Para el commit se usó una identidad ficticia a nivel de comando ante la ausencia de identidad Git configurada. La implementación de Fase 2 queda en el árbol de trabajo, disponible para revisión. No hubo push.

## 10. Riesgos y limitaciones

- CORS de Render para localhost sigue pendiente. Se mantuvo la integración en fixtures.
- La revisión de `npm audit` de Fase 1 identifica una vulnerabilidad alta en la cadena de herramientas que usa `tmp`. No hubo cambios en las dependencias.
- El modo fixture simula las formas de respuesta y errores. El vencimiento y la revocación reales se verifican en backend cuando se disponga de un entorno aislado. El formulario de cambio conserva la sesión ante un 401 de ese endpoint para permitir corregir la contraseña actual. Si el token vence en ese formulario, recargar fuerza la revalidación con /me.
- Las protecciones visuales no sustituyen la autorización ni las validaciones de negocio del servidor. El token por pestaña es accesible al JavaScript del mismo origen.
- La compilación conserva avisos de Vite sobre recursos virtuales y tamaño de chunk. Revisar carga y división antes del despliegue.

## 11. Pendientes

Catálogo real, carrito, cotización, pedido, perfil, caja y módulos operativos del ERP. La integración real requiere un backend local verificado y credenciales de pruebas autorizadas. El dominio definitivo de Vercel y CORS corresponden a la etapa de despliegue.

## 12. Fase 3 propuesta

Migrar catálogo público y carrito sobre los contratos de `/catalogos`, `/productos` y `/promociones/vigentes`. Cubrir estados vacío/error, categorías y persistencia local con fixtures. Verificar lecturas contra un backend local aislado cuando se apruebe el destino. Dejar la creación de pedidos para una etapa con autorización de escritura de pruebas.
