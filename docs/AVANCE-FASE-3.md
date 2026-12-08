# Brasa Urbana · Avance de la Fase 3

8 de diciembre de 2026 · AndresPC

## 1. Resumen

El menú público y el carrito del Reto 2 están disponibles en Ember. El catálogo consulta tres contratos REST por el servicio API existente. El servidor local usa fixtures y escucha exclusivamente en [127.0.0.1:4200](http://127.0.0.1:4200).

## 2. Funcionalidades migradas

- Catálogo por categorías, búsqueda insensible a mayúsculas y tildes, tarjetas con imágenes, precios USD, detalles desplegables y estado de disponibilidad.
- Promociones vigentes como sección separada, con tipo, valor, código, ámbito y mínimo cuando los devuelve la API.
- Carrito con contador, adición, ajuste de cantidades, eliminación, vaciado, subtotal y total provisional. Las líneas no disponibles se pueden quitar.
- Estados de carga, error con reintento y búsqueda o carrito sin resultados. Portada, catálogo y carrito adaptables a escritorio y móvil.
- Revalidación de sesión para un 401 en el cambio de contraseña.

## 3. Contratos utilizados

| Método y ruta                   | Parámetros de esta fase   | Forma de respuesta y evidencia                                                                                                                                                                                 |
| ------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET `/api/catalogos`            | Ninguno                   | Objeto con `categorias`, `impuestos` y `zonas`, filtrados por estado activo en `backend/controllers/productos.js`. La tienda usa las categorías.                                                               |
| GET `/api/productos`            | Ninguno                   | Arreglo de productos activos y habilitados para web, con `categoria` e `impuesto`. Se utiliza el stock vigente solo en productos almacenables. Los detalles usan la descripción que ya incluye esta respuesta. |
| GET `/api/promociones/vigentes` | Ninguno                   | Arreglo de objetos con `promocion_id,nombre,codigo,tipo,valor,producto_id,categoria_id,monto_minimo`. `backend/controllers/ventas.js` aplica la vigencia antes de devolverlo.                                  |
| POST `/api/auth/cambiar-clave`  | Bearer y `{actual,nueva}` | 204 al cambiar o 401 si se rechaza la clave actual o la sesión. El formulario muestra el resultado y requiere nuevo ingreso si se confirma el fin de sesión.                                                   |
| GET `/api/auth/me`              | Bearer                    | Perfil y `rutas_restringidas` si la sesión es válida. 401 invalida la sesión, un fallo de red mantiene el estado y muestra un error de verificación.                                                           |

El router original `backend/routes/api.js` registra las tres consultas de catálogo. Se contrastaron las pantallas, controladores, hojas de estilo, imágenes, modelos de carrito y utilidades de almacenamiento del frontend original. Ver también [auditoría](AUDITORIA-FASE-1.md), [inventario REST](inventario-api-reto2.csv) e [informe de Fase 2](AVANCE-FASE-2.md).

## 4. Archivos creados y modificados

| Ámbito                | Archivos                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Catálogo y carrito    | `app/services/catalog.js`, `app/services/cart.js`, `app/utils/catalog-product.js`, `app/utils/catalog-fixtures.js` |
| Vistas                | `app/components/{catalog-menu,product-card,promotion-card,shopping-cart}.gjs`, `app/templates/{index,carrito}.gjs` |
| Navegación y estilo   | `app/router.js`, `app/routes/{index,carrito}.js`, `app/components/brasa-shell.gjs`, `app/styles/app.css`           |
| 401 y fixtures        | `app/services/session.js`, `app/components/auth-form.gjs`, `app/utils/api-fixtures.js`                             |
| Imágenes y evidencias | Imágenes reutilizadas del catálogo en `public/images`, capturas en `docs/evidencias-fase-3`                        |
| Pruebas               | `tests/unit/catalog-cart-test.js`, `tests/unit/password-revalidation-test.js`, `tests/acceptance/shop-test.js`     |

Se conservaron la marca BU, terracota, crema y amarillo, así como las fuentes originales. Se reutilizaron los recursos del Reto 2 que ya acompañaban sus productos. El crédito original para la foto de agua es [Bottle of Water, CC0](https://commons.wikimedia.org/wiki/File:Bottle_of_Water.jpg). El té, pie y galleta corresponden a recursos proporcionados para el proyecto.

## 5. Reglas conservadas

- Productos visibles solo si están activos y disponibles en web. El stock cero excluye el agregado de productos almacenables, sin equipararlos a los preparados a pedido. Stock, reservas, modificadores y disponibilidad definitiva siguen siendo responsabilidad del backend.
- Los combos conservan su tipo y se pueden filtrar por su categoría. La personalización de variantes pertenece al flujo de pedido y queda pendiente del contrato correspondiente.
- Una línea por producto. El límite es 99 unidades y reducir de una unidad a cero retira la línea. La persistencia guarda solo IDs y cantidades. Un producto que desaparezca se mantiene identificable y removible, sin sumar a los importes provisionales.
- Los precios se obtienen del catálogo actual y se calculan en centavos. Los descuentos promocionales, impuestos adicionales si correspondieran y el total definitivo solo se aplicarán mediante cotización validada. La tienda presenta las ofertas como información.
- Los fixtures se inspiran en los productos y la promoción PANAS10 del seed. Los nuevos artículos y las existencias de demostración son sintéticos. La semilla de referencia y los ejemplos no representan precios ni inventario de producción.

## 6. Arquitectura

El servicio `catalog` reúne las tres respuestas usando `api`, normaliza datos de producto y expone estado reactivo a rutas y componentes. El servicio `cart` consulta el catálogo y reconcilia IDs y cantidades con el precio y disponibilidad del momento. Usa `localStorage` con la clave `brasa_cart_v1`. El menú usa `sessionStorage` para recordar la categoría. Las preferencias y el carrito pertenecen al origen del navegador.

En un 401 de cambio de clave, `session` hace una sola consulta a `/auth/me`. Si retorna el perfil, conserva la sesión y devuelve el error de clave actual. Si responde 401, limpia el token y la vista vuelve a ingreso. Si la verificación falla por red, explica que la sesión no pudo verificarse. La verificación no vuelve a enviar el cambio de clave.

## 7. Build, lint y test

| Comando         | Resultado                                                                     |
| --------------- | ----------------------------------------------------------------------------- |
| `npm run build` | Código 0. Build de producción con JS principal de 591,70 kB (179,58 kB gzip). |
| `npm run lint`  | Código 0 en ESLint, Stylelint, Prettier y Ember Template Lint.                |
| `npm test`      | Código 0. Chrome 158, 32 aprobadas, 0 fallidas, 0 omitidas.                   |

Los comandos corrieron en secuencia. El primer lint señaló la coincidencia de un método local llamado `save` con una regla de WarpDrive. Se renombró a `persistEntries` y se verificaron nuevamente build y lint. El servidor quedó activo en modo fixtures con puerto estricto 4200.

## 8. Cobertura

13 pruebas nuevas: ocho de catálogo/carrito, tres de revalidación del 401 y dos de navegación pública. Total 32 pruebas aprobadas.

Se mantuvieron las 19 pruebas previas. La cobertura nueva incluye contratos públicos, categorías, búsqueda, promociones, estados vacío/error, restauración y saneamiento del carrito, subtotal, cambios de existencia, privacidad de imágenes, los tres escenarios del 401 y aislamiento de las solicitudes.

## 9. Evidencias visuales

Ocho capturas en Chrome. Se verificaron las 12 tarjetas del fixture, la carga de imágenes, el filtro de una bebida, el detalle, el agregado de dos productos, el vaciado y la ausencia de desbordamiento horizontal a 390 px. El recorrido registró cero errores de página y cero intentos de solicitar Render.

- [Catálogo completo](evidencias-fase-3/01-catalogo-completo.png).
- [Categoría Bebidas y filtro de texto](evidencias-fase-3/02-categorias-filtros.png).
- [Detalle de La Urbana](evidencias-fase-3/03-detalle-producto.png).
- [Promociones vigentes](evidencias-fase-3/04-promociones.png).
- [Carrito con productos](evidencias-fase-3/05-carrito-con-productos.png).
- [Carrito vacío](evidencias-fase-3/06-carrito-vacio.png).
- [Tienda móvil a 390 px](evidencias-fase-3/07-tienda-movil.png).
- [Carrito móvil a 390 px](evidencias-fase-3/08-carrito-movil.png).

## 10. Git

La base sigue en `b59071d`. Se revisaron los 88 candidatos previos, los 113 candidatos antes del informe y las capturas nuevas, y la política de exclusiones. El escaneo de texto e imágenes del árbol de código no reportó coincidencias de credenciales ni metadatos EXIF/XMP en las imágenes reutilizadas. Los ejemplos de credenciales son sintéticos y los correos de demostración pertenecen a `.invalid`. Git aún carece de identidad válida en AndresPC. La Fase 2 y Fase 3 quedan como cambios locales, con el commit pendiente y el índice vacío. El historial y el remoto se conservaron.

## 11. Riesgos y limitaciones

- Las demostraciones usan una instantánea sintética. Los detalles presentados no cubren configuraciones de pedido ni disponibilidad autoritativa.
- El carrito se restaura en el mismo origen, y el formato nuevo guarda las cantidades como datos versionados del Reto 3. Cada compra futura debe cotizar con el backend.
- Render permanece fuera de las pruebas. CORS y destino real siguen pendientes para una integración autorizada.
- `npm audit` y la mitigación de `tmp` quedan en el alcance correspondiente. Se conservaron el manifiesto y archivo lock.
- Vite mantiene advertencias de recursos virtuales y tamaño de chunk al compilar.

## 12. Fase 4 propuesta

Confirmar el destino API de loopback y revisar, sin imprimir credenciales, que el backend local usa una base desechable o la base local autorizada. Configurar de forma explícita solo lecturas de catálogo y contrastar categorías, precio decimal, stock vigente, imágenes y promociones con los fixtures. Resolver cómo probar CORS en el ambiente aislado. Cualquier prueba que escriba datos, incluido login real, creación de pedidos o pagos, requiere una autorización separada.
