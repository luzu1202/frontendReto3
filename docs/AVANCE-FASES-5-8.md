# Avance de fases 5 a 8

## Alcance

Frontend Ember del Reto 3 en desarrollo contra `127.0.0.1:3001`. La ampliación acepta únicamente las rutas comerciales indicadas, su método y, donde corresponde, identificadores decimales. El transporte de lectura de 3000 y los fixtures permanecen separados. Los formularios muestran el resultado del servidor y bloquean el reenvío de una escritura con resultado ambiguo. Se conservan las credenciales en su archivo temporal original.

| Fase                                    | Interfaz implementada                                                                                                                                                                                                                                                               | Resultado local real                                                                                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5 · Cliente y pedidos                   | Edición de perfil, alta y edición de dirección. Checkout con carrito, grupos de modificadores, dirección propia con zona, promoción y desglose de subtotal, descuento, IVA, envío y total. Confirma únicamente una cotización vigente para el carrito y ofrece acceso al historial. | Cliente 29: perfil PUT 200, dirección POST 201 y PUT 200, opciones y métodos GET 200. Cotizaciones 409. Creación de pedido pendiente.                                   |
| 6 · Caja y ventas                       | Formularios para cotizar, abrir y cerrar turno, crear venta, cambiar estado y registrar efectivo. El formulario verifica el método de efectivo antes del POST.                                                                                                                      | Cajero 19: turno 1 abierto con HTTP 201 y cerrado con HTTP 200. Cotizaciones 409; no se creó venta ni cobro.                                                            |
| 7 · Compras                             | Formularios para crear, editar borrador, enviar y recibir órdenes. El Reto 2 utiliza `ENVIADA` como transición desde `BORRADOR` y recibe en bodega 1. La interfaz actual captura una línea por formulario.                                                                          | Opciones HTTP 200, sin asociaciones proveedor–insumo activas en la respuesta. No se creó una orden de prueba.                                                           |
| 8 · Inventario y producción             | Formularios para ajuste, merma de insumo, producción y merma de terminado. Los IDs de lote se conservan como texto para evitar pérdida de precisión.                                                                                                                                | Consulta de terminados HTTP 200 sin productos almacenables. Los ajustes y mermas quedaron pendientes de un lote identificable de prueba; no se modificaron existencias. |
| 9–11 · Nómina, contabilidad y seguridad | Borradores locales de novedad, asiento balanceado y permiso por rol. Validan campos y no invocan el transporte.                                                                                                                                                                     | Simulación aislada. SUPER_ADMIN real permaneció intacto.                                                                                                                |

## Registros y efectos

- Cuenta de prueba 29. PUT de perfil con los valores existentes y alta de la dirección 1 con alias QA. El PUT posterior agregó una referencia al registro creado. No se cambió la dirección principal.
- Turno 1. Apertura con USD 10.00 y cierre del mismo turno con USD 10.00 declarados y USD 10.00 calculados. Sin ventas, cobros ni cambios en otros turnos.
- No se ejecutaron escrituras comerciales de pedido cuando no hubo cotización válida. No hubo pagos externos ni comprobantes fiscales.

## Rechazos observados

POST de cotización web y POS devolvieron HTTP 409 para los diez productos probados con las opciones requeridas. Ejemplos de mensajes exactos:

- `Producto sin configuración de inventario: Pie de Manzana`
- `Disponibilidad insuficiente considerando otros pedidos pendientes: Gaseosa cola 350 ml`
- `Producto sin configuración de inventario: Hamburguesa de prueba`

La primera comprobación sin selección de modificador también devolvió HTTP 400, con `Seleccione opciones de Sabor de gaseosa para Gaseosa fría`. Con el modificador requerido, pasó esa validación y apareció el rechazo de inventario HTTP 409.

## Solicitud agrupada al supervisor

1. Compartir los IDs de un producto vendible con disponibilidad efectiva considerando pedidos pendientes, un proveedor con insumo activo asociado y un producto almacenable con receta activa e ingredientes de prueba suficientes en bodega 1. Se requieren un lote de prueba para ajustes y mermas y un lote terminado recién producido para probar la merma de producto. Cuando sea posible, el lote de insumo saldrá de la recepción de prueba. Para validar domicilio y promoción con éxito, indicar una zona activa y una promoción vigente aplicables al producto de prueba.
2. Para avanzar las escrituras de Fase 9, autorizar `POST /api/admin/nomina/novedades` para ADMIN_TALENTO_HUMANO, con empleado QA y período abierto. La operación añade una novedad con código e importe, que puede incorporarse al cálculo posterior.
3. Para Fase 10, autorizar `POST /api/admin/contabilidad/asientos` para ADMIN_CONTABILIDAD, con dos cuentas que acepten movimientos y período abierto. Crea un asiento manual en borrador y sus líneas, sin aprobación ni mayorización.
4. Para Fase 11, mantener pendiente `POST /api/admin/seguridad/permisos` hasta autorizar explícitamente un entorno y rol administrativo de prueba. Requiere el guard de seguridad, módulo activo, ruta y roles de prueba; crea una regla ACL y puede cambiar el acceso de usuarios. La cuenta SUPER_ADMIN existente no se utilizó.

Los demás contratos de escritura pendientes se conservan en la matriz de ampliaciones de `AVANCE-FASE-4B.md`. Las evidencias de escritorio y móvil de esta entrega se ubican en [evidencias-fases-5-8](evidencias-fases-5-8/). Las capturas etiquetadas como simuladas usan respuestas interceptadas y usuarios sintéticos. Las dos capturas de rechazo local muestran la respuesta HTTP 409 de la cotización de Gaseosa fría en el frontend, sin credenciales. El checkout simulado validó el mismo payload en cotización y confirmación, con domicilio y modificador. En navegador intercepté 14 operaciones de caja, compras e inventario para verificar método y ruta. Los tres borradores de Fases 9–11 se validaron en la interfaz con cero escrituras de red.

## Segunda ronda con datos preparados por el supervisor

| Fase | Resultados reales y conciliación                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5    | Con el producto 1, cotización HTTP 200 por USD 7.50. POST HTTP 201 creó el pedido web ID 9, número 000009. GET de historial confirmó su presencia en la cuenta 29.                                                                                                                                                                                                                                                                                         |
| 6    | Cotización POS HTTP 200. Turno 2 abierto y pedido POS ID 10, número 000010, creado con HTTP 201 por USD 7.50. La transición a CONFIRMADO pasó con HTTP 200; EN_PREPARACION devolvió HTTP 500. El turno 2 cerró con USD 10.00. Se abrió el turno 3 para probar efectivo de forma independiente. El cobro devolvió HTTP 500. La lectura posterior confirmó cobrado USD 0.00 y saldo USD 7.50. Cerré el turno 3 con USD 10.00 declarados y calculados.        |
| 7    | Orden ID 1, número OC-7b71b92495564e12, creada con HTTP 201 para proveedor 1 e insumo 8, cantidad 2 a USD 1.00. El PUT falló con HTTP 500 y se confirmó que la cantidad original siguió en 2. El paso ENVIADA devolvió HTTP 200. La recepción devolvió HTTP 500; la orden siguió ENVIADA, con cero recepciones y Kardex sin entrada asociada.                                                                                                              |
| 8    | Merma ID 1 del insumo 8, lote de prueba 44 (`RETO3-INI-8`), HTTP 201. Tanto el lote como stock de bodega 1 pasaron de 25000 a 24999.75. Kardex ID 34 confirmó la salida de 0.25 y el saldo. Producción de dos porciones de producto 3 con receta 3 devolvió primero HTTP 400 por caducidad y luego HTTP 500 con una fecha que ya respetaba el límite. La consulta posterior confirmó cero lotes del producto 3. No se ejecutó merma de producto terminado. |

Los turnos de prueba 1, 2 y 3 quedaron cerrados. El pedido POS 10 permanece CONFIRMADO, sin pago. La orden 1 permanece ENVIADA, sin recepción. No se modificaron pedidos ni turnos preexistentes. Las secuencias pueden avanzar durante una transacción revertida; los IDs de registro consignados corresponden a escrituras confirmadas.

### Diagnóstico y dependencias locales

| Operación                              | Evidencia                                                                                                                                                                                                                    | Revisión solicitada                                                                                                                                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Edición de orden                       | El log local reportó permiso denegado en `orden_compra_detalle`. El controlador reemplaza las líneas mediante DELETE y recreación dentro de una transacción.                                                                 | Revisar cómo permitir ese reemplazo transaccional al rol local de desarrollo con el menor alcance posible. La orden 1 ya está ENVIADA; una prueba posterior de edición requiere un nuevo borrador QA.                           |
| En preparación                         | El log local reportó permiso denegado para `public.fn_descontar_inventario(bigint, integer)`.                                                                                                                                | Revisar EXECUTE de la función para el rol local, teniendo en cuenta que modifica existencias y Kardex.                                                                                                                          |
| Cobro efectivo, recepción y producción | PostgreSQL reportó «la consulta no regresó filas». Las trazas incluyen `fn_erp_asiento`, que busca cuentas imputables por código mediante SELECT INTO STRICT. GET contable confirmó que faltan cuatro cuentas de los flujos. | Verificar las cuentas imputables `2.1.06` para cobro, `2.1.05` para recepción, `1.1.07` para producción y merma de terminado, y `5.1.03` para ajustes. Las cuentas `1.1.01`, `1.1.03` y `5.1.02` existen y admiten movimientos. |

El ajuste se dejó pendiente por su dependencia contable comprobada. No se cambiaron los permisos ni el plan de cuentas. Tras resolver las dependencias, el pedido 10 y la orden 1 permiten continuar desde sus estados conciliados sin duplicar registros. El cobro de prueba debe usar un turno nuevo y cerrarse tras comparar el efectivo declarado con el saldo del sistema.

### Pruebas y evidencias

Build, lint y test terminaron con salida 0, en ese orden. Aprobaron 50 de 50 en Chrome, con las 47 anteriores y tres nuevas para métodos y rutas, identificadores largos y modificadores. La compilación conserva la advertencia de tamaño del bundle. Capturas en [evidencias-fases-5-8](evidencias-fases-5-8/), incluidas vistas móviles. Los servicios loopback 3000, 3001 y 4200 respondieron HTTP 200.

## Cierre de la ronda tras los cambios del supervisor

| Flujo              | Resultado real y conciliación                                                                                                                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POS 10             | Se comprobó `CONFIRMADO`, cobrado 0 y saldo USD 7.50. Transiciones a `EN_PREPARACION`, `LISTO` y `ENTREGADO` con HTTP 200. Pago de efectivo ficticio ID 2, HTTP 201, USD 7.50. Saldo final 0. Turno nuevo 4 cerrado con USD 17.50 del sistema y USD 17.50 declarados, incluida la apertura de USD 10.00. |
| Edición de compras | Borrador 2, OC-aea9aa7c66334323, creado con HTTP 201. PUT HTTP 200 cambió insumo 8 de 1 a 2 unidades y total de USD 1.00 a 2.00. Se conservó como borrador.                                                                                                                                              |
| Recepción          | Orden 1 recibida con HTTP 201, recepción 2. El lote 55 ingresó 2 unidades del insumo 8 en bodega 1. Kardex 41 y stock 24999.75 → 25001.75.                                                                                                                                                               |
| Ajuste             | Ajuste negativo 1 y Kardex 42, HTTP 201. El lote 55 pasó de 2 a 1.75 y stock a 25001.50 antes de producir.                                                                                                                                                                                               |
| Producción y merma | Producto 3, receta 3. Lote terminado 2 con 2 unidades, movimiento 2. Merma de 1 unidad, movimiento 3, saldo terminado 1. Producción y merma devolvieron HTTP 201. El producto 3 no se vendió.                                                                                                            |

Los consumos de producción quedaron en Kardex 43–45. El insumo 8 consumió 526.316 del lote 44 y cerró en 24475.184, que coincide con 24473.434 del lote 44 más 1.75 del lote 55. El insumo 9 quedó en 4940 y el 18 en 9940, tras consumir 60 de cada uno. En los tres casos el stock de bodega 1 coincide con el saldo del último movimiento de Kardex. Se reutilizó el pedido 10 y la orden 1 sin duplicarlos.

### Conciliación contable por SQL local

El supervisor verificó directamente en PostgreSQL local **11 asientos mayorizados (IDs 8 a 18)**. Los 11 cuadraron. Total debe **USD 14.10**, total haber **USD 14.10**, diferencia **USD 0.00**.

| Concepto conciliado |  USD |
| ------------------- | ---: |
| Consumo de insumos  | 2.14 |
| Cobro               | 7.50 |
| Recepción           | 2.00 |
| Ajuste              | 0.25 |
| Producción          | 1.47 |
| Merma de terminado  | 0.74 |

Las cuentas incorporadas `1.1.07`, `2.1.05`, `2.1.06` y `5.1.03` registraron movimientos. El reconocimiento definitivo del ingreso y la liquidación fiscal quedan sin certificar.

**Alcance de las evidencias.** SQL acredita los asientos y la partida doble. La API local acredita los estados operativos, el cobro, la recepción y los movimientos de existencias. Las consultas HTTP de asientos, libro diario y trazabilidad de ventas devolvieron 403 en la ronda registrada. Las capturas de navegador corresponden a las pruebas identificadas en cada evidencia, incluidas las simulaciones. La conciliación SQL no constituye una validación de las pantallas contables.

### Fases 9 a 11

Se extrajo y probó con fixtures la validación de cantidades de nómina, el armado de un asiento balanceado y la validación de borradores de ACL. El frontend usa estas comprobaciones sin habilitar nuevas escrituras. SUPER_ADMIN no se utilizó en el backend.

Los movimientos 35–40 registran las seis salidas de venta vinculadas al POS 10. El detalle de recepción por GET confirmó 2 unidades recibidas; esa proyección no incluye el ID de detalle contable. Los identificadores y saldos conciliados se guardaron en [conciliacion-local.json](evidencias-fases-5-8/conciliacion-local.json).

La instancia web existente en 4200 mostró «Catálogo de solo lectura». La evidencia nueva de esta ronda se obtuvo por la API local y se conservan las capturas de la ronda anterior.

Build, lint y QUnit finalizaron con código 0 en ese orden. Aprobaron 53 de 53 pruebas. En los seis insumos consumidos por el POS 10 también coincidieron stock, suma de lotes y último saldo de Kardex.

La ampliación pendiente está en [Solicitud de fases 9 a 11](SOLICITUD-FASES-9-11.md). La interfaz muestra los datos de los borradores simulados y retira la vista previa cuando cambian los campos.
