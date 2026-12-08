# Brasa Urbana · Cierre de Fase 4A

8 de diciembre de 2026 · AndresPC

**Estado:** integración del catálogo público y carrito con el backend local de solo lectura. Este informe reemplaza el estado de bloqueo registrado en la primera parte de la Fase 4A. El frontend queda en [http://127.0.0.1:4200](http://127.0.0.1:4200).

## 1. Estado del backend y aislamiento

Se volvió a comprobar la escucha de PostgreSQL 18 en `127.0.0.1:5432` y `[::1]:5432`, y la del backend en `127.0.0.1:3000`. El proceso backend observado al iniciar fue `41028`, iniciado a las 12:18:40, hora de AndresPC. Se conservó durante toda la verificación. La reanudación usó el backend existente y su configuración temporal bajo control del supervisor. El archivo `.env` del Reto 2 y el código backend quedaron fuera de la intervención.

El supervisor verificó la base `brasa_urbana_erp`, el rol `brasa_reto3_readonly`, `transaction_read_only=on`, SELECT sobre 98 tablas y ausencia de permisos de escritura en tablas y secuencias. En esta reanudación se verificaron los listeners y la API HTTP. No se abrieron conexiones SQL ni se consultaron credenciales.

## 2. Puerto, URL y CORS

El frontend usa `VITE_BRASA_TRANSPORT=fetch` y `VITE_BRASA_API_URL=http://127.0.0.1:3000/api` por entorno de proceso. La URL autorizada en modo fetch es ese origen de loopback con la ruta `/api`. Los cuatro GET devolvieron `Access-Control-Allow-Origin: http://127.0.0.1:4200`. El preflight `OPTIONS` para GET de catálogo devolvió HTTP 204 con el mismo origen.

El modo fixtures sigue disponible con `VITE_BRASA_TRANSPORT=fixtures`. En las pruebas automatizadas, la configuración de aislamiento tiene prioridad sobre el modo de desarrollo. En modo local el fallo de una lectura se presenta como error y habilita reintento explícito.

## 3. Control de métodos, rutas y escrituras

El cliente permite exactamente los cuatro GET autorizados en modo fetch. Rechaza otros orígenes, métodos, rutas, consultas y tokens antes del transporte. Las peticiones van con `credentials: omit` y sin seguimiento de redirecciones. La sesión de demostración se omite al iniciar en modo local. Las opciones de autenticación se retiran de la navegación y su URL directa muestra una pantalla informativa. El supervisor probó previamente 403 frente a escritura, rutas no autorizadas y presencia de Authorization. Esta reanudación se limitó a GET anónimos y a un preflight, sin repetir las pruebas de escritura.

## 4. Resultados de los cuatro GET

| Ruta                        | HTTP | Resultado observado                                                                                                                                                                       |
| --------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/health`               | 200  | Objeto con `ok` booleano.                                                                                                                                                                 |
| `/api/catalogos`            | 200  | 6 categorías activas, 2 impuestos y 3 zonas. Categorías con identificador y orden numéricos; sus descripciones pueden ser nulas. Importes de zonas e impuestos informativos como cadenas. |
| `/api/productos`            | 200  | 10 productos, precios decimales como cadenas, IDs enteros, stock numérico, 8 imágenes URL y 2 nulas. Todos los productos devueltos tenían `almacenable=false`.                            |
| `/api/promociones/vigentes` | 200  | 2 ofertas, valor y monto mínimo decimal, código e identificadores de alcance con posibilidad de nulos.                                                                                    |

Se registraron únicamente cantidades y estructuras de respuesta. Los productos preparados a pedido permanecen disponibles con stock cero. Dado que los productos locales inspeccionados eran no almacenables, el caso de un almacenable agotado se cubrió con una prueba aislada.

## 5. Adaptación de contratos y archivos

| Ámbito        | Archivos y adaptación                                                                                                                                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transporte    | `app/utils/api-config.js` y `app/services/api.js`: origen fijo de loopback y lista de cuatro rutas GET anónimas.                                                                                                                    |
| Catálogo      | `app/services/catalog.js`: orden de categorías por `orden`, con desempate por ID. `app/utils/catalog-product.js`: usa las ocho copias locales verificadas para los productos conocidos y conserva el tratamiento de imágenes nulas. |
| Carrito       | `app/services/cart.js`: claves de almacenamiento separadas para real local y fixtures. Los precios se reconstruyen en centavos a partir del catálogo vigente.                                                                       |
| Autenticación | `app/services/session.js`, `app/components/brasa-shell.gjs`, `app/components/auth-form.gjs`: omiten restauración y controles de cuenta en modo local.                                                                               |
| Pruebas       | `tests/unit/catalog-readonly-test.js`: cuatro pruebas de allowlist, aislamiento de sesión, orden, recuperación y normalización.                                                                                                     |
| Documentación | `docs/AVANCE-FASE-4A.md` y nuevas capturas bajo `docs/evidencias-fase-4A/`.                                                                                                                                                         |

Las promociones se muestran como información. Los impuestos permanecen informativos. La disponibilidad real conserva el comportamiento del contrato y el total sigue siendo provisional.

## 6. Verificación en navegador

En Chrome 158 se comprobaron 10 tarjetas, seis categorías, dos promociones, ocho fotos locales y dos imágenes sin URL. Se verificaron el filtro de hamburguesas, la búsqueda de La Urbana y su detalle. El carrito agregó, incrementó, conservó tras recargar y eliminó el producto. Se introdujo un precio ficticio en el almacenamiento del navegador aislado y se comprobó que el total se reconstruía con el precio de la API. El carrito fixture y su token de demostración permanecieron separados.

Se mantuvo una lectura en espera para comprobar la carga y se abortó otra lectura desde el navegador para simular un fallo. La vista mostró el error y el catálogo se recuperó al pulsar Reintentar. El backend siguió activo. Se verificó ausencia de desbordamiento horizontal en tienda y carrito a 390 px. La navegación directa a ingreso mostró el estado de solo lectura. El recorrido registró solo GET anónimos de catálogo, productos y promociones hacia el backend local, con respuestas 200. Cero intentos de acceso a Render y cero errores JavaScript. La fuente externa se bloqueó durante la captura.

## 7. Build, lint y pruebas

`npm run build`, `npm run lint` y `npm test` se ejecutaron secuencialmente y devolvieron código 0. Chrome 158 reportó **36 aprobadas, 0 fallidas y 0 omitidas**, incluidas las 32 previas. Los tests mantuvieron fixtures incluso con el entorno de desarrollo configurado en fetch. Vite conserva los avisos previos de recursos virtuales y tamaño de chunk.

## 8. Evidencias visuales

- [Carga del catálogo](evidencias-fase-4A/03-carga-local.png).
- [Catálogo real en escritorio](evidencias-fase-4A/04-catalogo-local.png).
- [Categoría, búsqueda y detalle](evidencias-fase-4A/05-busqueda-detalle-local.png).
- [Carrito local en escritorio](evidencias-fase-4A/06-carrito-local.png).
- [Carrito local en móvil](evidencias-fase-4A/07-carrito-movil-local.png).
- [Fallo de conexión simulado](evidencias-fase-4A/08-error-local.png).
- [Tienda móvil después del reintento](evidencias-fase-4A/09-tienda-movil-local.png).

Las capturas 01 y 02 se conservan como registro anterior con fixtures. Las nuevas capturas corresponden a consultas al backend local.

## 9. Git y pendientes

Se conserva el commit local de consolidación `1bd2659`. Los cambios de esta reanudación quedan disponibles para revisión en el árbol de trabajo. No se modificaron dependencias ni archivo lock. La diferencia entre el menú de fixtures y la base local es esperada. El carrito anterior de demostración permanece separado del carrito local. No se calcula disponibilidad autoritativa para un pedido ni se aplica la promoción al subtotal.

## 10. Propuesta de Fase 4B

1. Obtener autorización del supervisor para autenticación real y delimitar cada operación que puede escribir. Mantener el modo 4A disponible de forma independiente.
2. Crear una configuración local separada para 4B, con base expresamente aprobada para escritura, cuentas de prueba y permisos mínimos por operación. Mantener loopback, configuración de secretos fuera del repositorio y bloqueo de Render.
3. Integrar primero sesión y permisos con pruebas de acceso válido, expiración, revocación y 401/403. Verificar qué efectos de auditoría o de sesión escribe cada endpoint antes de habilitarlo.
4. Definir por separado el alcance de cotización, pedido, inventario y pago simulado. Usar registros identificables de prueba y verificar duplicados, transacciones, auditoría y reversión autorizada. Mantener deshabilitada cualquier pasarela real.
5. Conservar las pruebas aisladas con fixtures y añadir una matriz de pruebas locales expresamente aprobadas, con datos iniciales y resultados finales revisables.
