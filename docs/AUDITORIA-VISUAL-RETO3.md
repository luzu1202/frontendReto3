# Auditoría visual del Reto 3

## Alcance y método

Chrome automatizado contra HTML estático del Reto 2 y compilaciones de producción de Ember con transporte fixtures. Se probaron anchos de 390, 768, 1024, 1366 y 1920 px, con alto de 900 px. Para el Reto 2 se sirvió su catálogo local de ejemplo con la forma que consume su controlador. Los datos, las imágenes remotas disponibles y el número de productos pueden diferir entre versiones. El alias indicado de Vercel redirigió a autenticación. La línea base desplegada se capturó en el alias público del mismo deployment y se reprodujo con el commit caf9b18 compilado localmente. El navegador bloqueó toda solicitud al backend.

## Cambios

- Las tarjetas reservan un marco 16:9. La imagen se posiciona dentro de él con `object-fit: cover`, de modo que su tamaño intrínseco no participa en el cálculo del grid.
- La cuadrícula conserva el ancho de columnas al filtrar. La altura de las tarjetas se adapta al contenido y el botón se mantiene alineado con el precio sin recortar el cuerpo. Los detalles y el indicador de agotado siguen disponibles.
- Se redujo el espacio vacío del área de anuncios y la separación inicial en móvil. El panel, los selectores y los botones se ajustan al ancho disponible. Las tablas extensas mantienen desplazamiento horizontal dentro de su contenedor.
- Se restauraron los accesos a historia y contacto, la dirección, el horario y el formulario de sugerencias por correo del Reto 2. La sugerencia abre la aplicación de correo local y requiere que el usuario envíe el mensaje.

## Inventario de paridad pendiente

| Área                              | Funciones del Reto 2 pendientes o parciales en Ember                                                                                                                                                                      | Referencia original                                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Tienda                            | Consentimiento de cookies para mostrar la última actualización del carrito, galería y enlaces sociales. Las promociones de Ember se muestran como sección independiente y no replican la presentación dedicada de combos. | `index.html`, `controllers/app.js`                                                                                        |
| Cliente y pedidos                 | Ruta pública dedicada de seguimiento. Se conservan carrito, checkout, historial y consulta de comprobantes en sus flujos existentes.                                                                                      | `seguimiento.html`, `controllers/seguimiento.js`, `controllers/orders.js`                                                 |
| Caja y ventas                     | Devoluciones, reportes y trazabilidad comercial dedicados. El flujo básico de pedido, pago y turno ya está integrado.                                                                                                     | `controllers/ventas-devoluciones.js`, `ventas-reportes.js`, `ventas-trazabilidad.js`                                      |
| Compras                           | Reportes dedicados y gestión financiera de compras. Se conservan órdenes, estados y recepciones del flujo integrado.                                                                                                      | `controllers/compras-reportes.js`, `compras-finanzas.js`                                                                  |
| Inventario, producción y catálogo | Interfaces dedicadas de capacidad, controles, reportes y edición del catálogo y configuración del producto. Se mantienen movimientos, Kardex y las operaciones existentes sobre terminados.                               | `controllers/capacidad.js`, `inventario-controles.js`, `inventario-reportes.js`, `catalog-crud.js`, `config-productos.js` |
| Talento humano y nómina           | Paridad de edición y gestión diaria de contratos, horarios y asistencias. Ember expone las consultas y el alcance de nómina autorizado.                                                                                   | `controllers/talento.js`, `nomina.js`                                                                                     |
| Contabilidad y finanzas           | Interfaces dedicadas para estados financieros, conciliación y gestión bancaria, además de las consultas y asientos ya integrados.                                                                                         | `controllers/contabilidad.js`, `finanzas.js`                                                                              |
| Administración y seguridad        | Gestión completa de usuarios, creación y edición ACL reales. Ember conserva el borrador ACL y la revocación acotada ya implementada.                                                                                      | `controllers/seguridad.js`, `admin.js`                                                                                    |

El inventario registra diferencias de interfaz. Las operaciones que exigen rutas adicionales o cambios de autorización quedan pendientes. La revisión visual no cambia JWT, ACL, RBAC ni la lista de destinos, rutas y métodos del transporte.

Las capturas se guardan en `docs/evidencias-auditoria-visual/` con el ancho y la versión en el nombre.

## Resultados de Chrome

| Ancho   | Foto más alta observada antes | Marco corregido |
| ------- | ----------------------------: | --------------: |
| 390 px  |                       1047 px |          196 px |
| 768 px  |                       1040 px |          195 px |
| 1024 px |                        931 px |          175 px |
| 1366 px |                        798 px |          150 px |
| 1920 px |                        798 px |          150 px |

En las cinco resoluciones se verificaron los límites de las tarjetas y sus botones, el agregado de un producto y su aparición en el carrito, el inicio de sesión ficticio y la vista de administración. El catálogo, carrito, login y administración no desbordaron el ancho visible. Las imágenes de la muestra original dependen de recursos externos.
