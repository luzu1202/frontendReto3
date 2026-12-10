# Cierre de entrega | Brasa Urbana Reto 3

## Producción y publicación

| Comprobación pública                          | Resultado                                   |
| --------------------------------------------- | ------------------------------------------- |
| Vercel, portada y URL directa /administracion | HTTP 200                                    |
| Render, health y catálogo                     | HTTP 200                                    |
| Render, auth/me sin sesión                    | HTTP 401                                    |
| CORS de Vercel y GitHub Pages de Reto 2       | Preflight HTTP 204 con el origen solicitado |
| GitHub Actions, commit 86d4597                | Ejecución 48372716843 completada con éxito  |

Las comprobaciones anteriores son de HTTP público. El acceso autenticado de producción y la restauración de sesión requieren cuentas autorizadas. La corrección de compras y la interfaz CRUD son cambios locales pendientes de publicación.

## Compra y entrega académica

La auditoría QA documentó USD 8, 80, 800 y 10 para 1, 10, 100 y 1,25 kg a USD 8/kg. La corrección mantiene cantidad y precio en la presentación de compra, muestra su equivalente base y admite múltiples renglones. La evidencia y la conciliación corresponden a PostgreSQL local.

Consulta el README, el manual, el informe académico y la matriz de defensa para la entrega. Mantén los scripts temporales, credenciales y datos de auditoría sensibles fuera de la publicación.

## CRUD y autorización QA

Las escrituras usan las rutas Express de productos con JWT, acceso ERP y permisos sobre la tabla. El servidor temporal exige tres escenarios nuevos de una sola ejecución y firma local. El registro se crea con slug y referencia QA únicos, se lee y edita por su ID y se desactiva con DELETE. Tras HTTP 204, comprueba GET por ID con HTTP 404, ausencia del listado activo y persistencia de la fila con activo=false en PostgreSQL. Concilia el estado antes de cualquier reintento.

La aprobación para publicar debe cubrir los cambios revisados del frontend. El repositorio del backend tiene cambios independientes en index.js y scripts/ que requieren su propia revisión.

## Validación de la corrección

- Lint: código 0.
- Build Vite: código 0.
- QUnit: 66 aprobadas de 66, sin omisiones. La regresión del CRUD usa dobles de servicio.
- DevTools en Vercel: 15 tarjetas, 10 recursos y DOMContentLoaded de 1.027 ms en una navegación de escritorio. La muestra registró cero errores y no presentó desbordamiento horizontal. Catálogos, productos y promociones de Render respondieron 200. La navegación directa a administración redirigió a login sin sesión. La medición corresponde a una muestra de escritorio.
- Evidencia: [catálogo en Vercel](evidencias-auditoria-integral/entrega-produccion-catalogo.png).

## Navegador local

Con la cuenta QA de Inventario se abrió Administración en Ember y se cargó Gestión de productos. El navegador recibió HTTP 200 para catálogos y productos desde el puerto 3001. Se capturaron el [formulario de creación](evidencias-auditoria-integral/entrega-crud-formulario-qa.png) y el [formulario de edición](evidencias-auditoria-integral/entrega-crud-edicion-qa.png). Esta sesión realizó solamente consultas del catálogo. La escritura y la comprobación SQL se completaron en la sesión QA posterior.

## CRUD real verificado en QA

Cuenta de Inventario QA (ID 20), Ember local y API en el puerto 3001. Producto QA 8e9eed40, ID 12 y slug `qa-aud-8e9eed40`.

| Paso                                                                                | Resultado                                                                |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Creación](evidencias-auditoria-integral/entrega-crud-01-creacion-qa.png)           | POST HTTP 201, USD 2,50                                                  |
| [Listado](evidencias-auditoria-integral/entrega-crud-02-listado-qa.png)             | GET HTTP 200 y fila visible en Ember                                     |
| [Edición](evidencias-auditoria-integral/entrega-crud-03-edicion-qa.png)             | PUT HTTP 200, USD 3,50 en el listado consultado después                  |
| [Desactivación](evidencias-auditoria-integral/entrega-crud-04-desactivacion-qa.png) | DELETE HTTP 204, detalle HTTP 404 y ausencia del listado activo          |
| PostgreSQL local                                                                    | Una fila en `brasa_urbana_erp` con ID 12, `activo=false` y precio `3.50` |

El preflight de escritura encontró el límite del lanzador QA. El navegador de pruebas respondió únicamente a los preflights de los tres escenarios autorizados. Las mutaciones conservaron la firma de QA y el JWT de Inventario y llegaron al backend real. Esta comprobación corresponde al entorno local. La publicación queda pendiente de autorización del supervisor.
