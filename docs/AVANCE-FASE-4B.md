# Avance de Fase 4B

## Estado al 8 de diciembre de 2026

La autenticación de cliente se verificó en navegador con el backend de desarrollo en `127.0.0.1:3001/api`. Se conservaron la lectura en 3000 y los fixtures.

## Registro y causa del HTTP 500

El intento de navegador del 8 de diciembre a las 17:55:22 GMT recibió HTTP 500 y Prisma 7.10.1 mostró P2039. El log local de PostgreSQL registró «permiso denegado a la función fn_revocar_sesiones» en el contexto de `fn_seguridad_cambio_rol` y de un INSERT en `public.usuario_rol`.

La revisión de `backend/controllers/auth.js` y las definiciones SQL del Reto 2 identifica esta cadena. El controlador llama a `prisma.usuario.create` con rol CLIENTE. El trigger `trg_sincronizar_usuario_rol` llama a `public.fn_sincronizar_usuario_rol()`, que inserta o actualiza el vínculo en `public.usuario_rol`. En esa operación se ejecuta `public.fn_seguridad_cambio_rol()`, que invoca `public.fn_revocar_sesiones(integer)`. Esta función puede actualizar `public.sesion_usuario.fin` para las sesiones del usuario indicado. La traza identifica el punto de fallo anterior a cualquier comprobación posterior de esa función. El supervisor verificó cero cuentas del intento anterior y confirmó que el permiso EXECUTE quedó concedido.

### Integración real completada

| Comprobación                        | Resultado                                                       |
| ----------------------------------- | --------------------------------------------------------------- |
| Registro único tras la intervención | HTTP 201. El P2039 no reapareció.                               |
| Inicio de sesión                    | HTTP 200, rol CLIENTE y JWT con expiración futura.              |
| Recarga de cuenta                   | `auth/me` HTTP 200 con la sesión de la pestaña.                 |
| Rutas protegidas                    | Caja y administración redirigen a acceso denegado para CLIENTE. |
| Contraseña actual incorrecta        | HTTP 401 y la sesión original conserva acceso a `auth/me`.      |
| Cambio de contraseña                | HTTP 204. El JWT anterior recibe HTTP 401 en `auth/me`.         |
| Inicio de sesión con clave nueva    | HTTP 200.                                                       |
| Cierre de sesión                    | HTTP 204. El segundo JWT recibe HTTP 401 en `auth/me`.          |

Se creó una cuenta local de cliente sintética, identificador `fase4b-prueba-c8011ccecdba@brasa.example.invalid`. Los JWT y contraseñas de la prueba permanecieron en memoria del proceso. El navegador bloqueó destinos externos y operó con el frontend loopback y la API autorizada. La expiración local por transcurso de tiempo y las respuestas 403 de API tienen cobertura automatizada aislada. Las cuentas de personal quedan pendientes de una prueba real independiente.

## Código y contratos

- `app/utils/api-config.js` y `app/services/api.js`: modos explícitos, destinos loopback y lista de los cuatro GET públicos y cinco operaciones de autenticación. El token se limita a las operaciones autenticadas del modo correspondiente. No hay fallback.
- `app/services/session.js`, `app/services/cart.js`, `app/components/auth-form.gjs` y `app/components/brasa-shell.gjs`: almacenamiento aislado, restauración validada, expiración JWT y tratamiento diferenciado de 401 y 403. Si el cambio de clave devuelve 401, se consulta `auth/me` para distinguir contraseña incorrecta, sesión inválida y error de red.
- `app/services/preview-workspace.js`, `app/components/customer-account.gjs`, `app/components/cashier-preview.gjs`, `app/templates/cuenta.gjs`, `app/templates/caja.gjs` y `app/styles/app.css`: perfil e historial de pedidos filtrable por estado, caja de muestra con turno, pedidos pendientes, cantidad entera entre 1 y 99 y cálculo de subtotal. El servicio exige sesión de demostración y permiso de la acción. La cuenta muestra comprobantes internos sintéticos. Caja permite crear en memoria un borrador de varias líneas, actualizar cantidades y quitar un producto. Las pantallas no envían solicitudes de pedidos, ventas ni caja.
- `app/services/erp-preview.js`, `app/utils/erp-preview-fixtures.js`, `app/components/erp-workspace.gjs`, `app/templates/administracion.gjs` y `app/services/permissions.js`: consultas simuladas de cinco áreas con selector, filtro, detalle y visibilidad por rol y ACL. La vista usa filas de presentación, sin acoplarse todavía a respuestas reales.
- `tests/unit/development-auth-test.js` y `tests/acceptance/preview-workspace-test.js`: cobertura del aislamiento, las rutas permitidas y la interacción con los espacios de demostración.

El contrato de autenticación usa POST para `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` y `/api/auth/cambiar-clave`, y GET para `/api/auth/me`. Login entrega token y usuario, me entrega usuario y rutas restringidas, y logout y cambiar clave declaran HTTP 204. El navegador confirmó las respuestas documentadas para el ciclo de cliente.

## Verificación y evidencias

- `npm run build`: salida 0, advertencia por fragmentos mayores de 500 kB.
- `npm run lint`: salida 0.
- `npm test`: salida 0, 44 de 44 pruebas aprobadas en Chrome, sin omisiones. Se conservaron las 43 anteriores, se amplió la cobertura de comprobantes y del borrador de caja, y se añadió una prueba de navegación y filtros para las cinco áreas ERP.
- Evidencias en [evidencias-fase-4B](evidencias-fase-4B/): ingreso y catálogo en escritorio, registro móvil y cuenta con pedidos de demostración. Caja y administración de demostración se verificaron en escritorio (1280 px) y móvil (390 px), con solicitudes de API bloqueadas. Las nuevas capturas se identifican como `caja-*` y `admin-*`. Las capturas de formularios no muestran secretos. `08-cuenta-local.png` y `09-cuenta-local-movil.png` corresponden a la cuenta de cliente real de prueba.
- Git: Fase 4A consolidada en `69ae6ec`. La autenticación local se consolidó en `3b9b7ec`. Las vistas, pruebas y evidencias verificadas se incluyen en el commit local `feat: advance isolated ERP workspaces`. La captura preexistente `08-rbac-desarrollo.png` se conserva sin incorporar, al no haberse revisado en esta ejecución. Sin push ni despliegue.

## Próximas integraciones

El inventario de 255 operaciones de la Fase 1 es la referencia para permisos, filtros, cuerpos y errores. Las rutas siguientes son puntos de partida para una revisión de contratos y necesitan autorización independiente antes de ampliar el transporte local.

| Bloque                     | Rutas de referencia                                                                                                                | Entrega agrupada                                                                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cuenta y pedidos           | `/api/mi-perfil`, `/api/pedidos/mis-pedidos`, `/api/mis-facturas`                                                                  | Revisar perfil, listado y detalle; conservar estado, canal, totales y errores. Separar las posteriores operaciones de compra.                     |
| Caja y ventas              | `/api/admin/ventas/opciones`, `/api/admin/ventas/pedidos`, `/api/admin/ventas/turnos`                                              | Lecturas del turno, catálogo y pedidos primero. Autorizar por separado ventas, cobros y cierre.                                                   |
| Compras y proveedores      | `/api/admin/compras/opciones`, `/api/admin/compras/proveedor-insumo`, `/api/admin/compras/ordenes`                                 | Reutilizar selectores de proveedores e insumos, tablas y editor de líneas para órdenes y recepciones.                                             |
| Inventario y producción    | `/api/admin/inventario/resumen`, `/api/admin/inventario/reportes`, `/api/admin/inventario/recetas`, `/api/admin/inventario/mermas` | Añadir stock, lotes, Kardex y recetas. Reutilizar filtros de fechas, insumos y unidades. Validar FEFO y disponibilidad en servidor.               |
| Talento humano y nómina    | `/api/admin/talento/:section`, `/api/admin/nomina/novedades`, `/api/admin/nomina/periodos`                                         | Migrar trabajadores, jornadas y novedades antes del cálculo y aprobación de nómina.                                                               |
| Contabilidad y finanzas    | `/api/admin/contabilidad/cuentas`, `/api/admin/contabilidad/asientos`                                                              | Migrar plan de cuentas, asientos y períodos antes de reportes, bancos y obligaciones. Reutilizar el formato monetario y la tabla de movimientos.  |
| Administración y seguridad | `/api/admin/seguridad/opciones`, `/api/admin/seguridad/usuarios`                                                                   | Definir visibilidad y disponibilidad de acciones con RBAC. Reservar altas, cambios de permisos y revocaciones masivas para autorización separada. |

Orden de implementación propuesto: seguridad transversal, cuenta y caja de lectura, compras y proveedores, inventario y producción, talento humano y nómina, contabilidad y finanzas. Para cada grupo, reutilizar el cliente API, tablas, campos, estados de carga y error, confirmaciones de acciones y pruebas por rol. Confirmar métodos y rutas exactos en el CSV y en el controlador antes de habilitar cada operación.

### Solicitud agrupada para Fases 5 y 6

Autorizar solamente las lecturas siguientes en el backend local de desarrollo. Usar la cuenta CLIENTE de prueba ya creada y habilitar una cuenta EMPLEADO_VENTAS de prueba, vinculada a un empleado de prueba por un procedimiento autorizado. La cuenta de caja debe contar con acceso de consulta a pedido y turno_caja según el RBAC y con un turno de prueba si se va a comprobar ese estado. Las respuestas deben conservar las restricciones de propiedad del controlador.

| Método y ruta                    | Permisos y comprobación                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| GET `/api/mi-perfil`             | JWT CLIENTE. Perfil y direcciones propios.                                                                       |
| GET `/api/pedidos/mis-pedidos`   | JWT y ACL. Pedidos del usuario autenticado, máximo 100 según el controlador.                                     |
| GET `/api/mis-facturas`          | JWT y ACL. Comprobantes internos de pedidos propios.                                                             |
| GET `/api/admin/ventas/opciones` | JWT, erpAdmin y tableAccess('pedido'). Opciones y turnos.                                                        |
| GET `/api/admin/ventas/pedidos`  | JWT, erpAdmin y tableAccess('pedido'). Paginación page y filtros estado, canal, q. Respuesta rows, total y page. |
| GET `/api/admin/ventas/turnos`   | JWT, erpAdmin y tableAccess('turno_caja'). Turnos del empleado de ventas autenticado.                            |

Las operaciones de edición de perfil y direcciones, creación de pedidos, venta, cobro, facturación y turnos requieren aprobación posterior. Para las Fases 7 a 11 queda pendiente adaptar los cuerpos REST, añadir formularios de negocio, validaciones y pruebas por operación. Las consultas de demostración cubren órdenes y proveedores, Kardex y productos terminados, asistencias y períodos de nómina, plan de cuentas y libro diario, usuarios y sesiones.
