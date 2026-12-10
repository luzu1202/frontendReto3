# Correcciones P0 de Brasa Urbana

## Disponibilidad

El catálogo público y la cotización miden cosas diferentes. El campo `stock` del catálogo sirve para productos almacenables. La cotización del Reto 2 calcula ingredientes por receta activa, rendimiento y merma en la unidad base. Expande cada combo por la cantidad de sus componentes y suma la demanda de modificadores. Compara la demanda del pedido y de pedidos Pendientes o Confirmados con los lotes elegibles de bodega 1, descontando reservas y excluyendo lotes bloqueados, futuros y vencidos. Para productos terminados compara porciones con lotes vigentes. Ember muestra la causa devuelta al cotizar y añade una consulta de disponibilidad de una unidad para productos sin selección obligatoria. Los combos configurables se verifican con los sabores elegidos al cotizar.

| Entorno                            | Observación verificada                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Render, cotizaciones sin escritura | La Urbana devolvió 409 por pan artesanal, lechuga y tomate. Papas Bravas devolvió 409 por papa pelada. Combo Clásico devolvió 409 por los cuatro. Plan de Panas añadió alita de pollo. Los resultados reproducen la incidencia mediante la API pública.                                                                                                                                    |
| Render, conciliación SQL           | La conexión de solo lectura falló por las restricciones de red. No se modificó la lista de IP permitidas. La consulta incluida permite separar inventario vencido, bloqueado o reservado de la demanda pendiente cuando exista una conexión autorizada. El rechazo de producción está confirmado. Su causa exacta a nivel de datos y cualquier discrepancia del cálculo siguen pendientes. |
| QA, conciliación previa            | Pan: 198 unidades elegibles y 8 pendientes. Lechuga: 4.960 g elegibles y 160 g pendientes. Tomate: 4.940 g elegibles y 240 g pendientes. Papa pelada: 24.448,868 g elegibles. Combo Clásico tenía cero porciones vigentes de Papas Bravas, que en QA son almacenables.                                                                                                                     |
| QA, control posterior              | Se produjeron seis porciones por el flujo normal local. Con cinco porciones demandadas por pedidos pendientes, la cotización de tres se rechazó. Se produjeron dos porciones adicionales en QA y la cotización pasó. El rechazo se explicó por inventario terminado y demanda pendiente.                                                                                                   |

Consulta para el supervisor: [SQL de solo lectura](CONSULTA-DISPONIBILIDAD-P0.sql).

## Modificadores

La configuración de cada grupo proviene de la API. Combo Clásico tiene mínimo y máximo de un sabor por unidad. Ember muestra una selección independiente por unidad. Las configuraciones iguales se agrupan y las distintas se envían en renglones independientes con `opciones` únicas, según el contrato original.

| Cantidad | Pedido QA | Sabores                 | Cotización y confirmación |
| -------- | --------- | ----------------------- | ------------------------- |
| 1        | 000015    | Una Cola                | USD 10,90 · HTTP 201      |
| 2        | 000016    | Una Cola y una Naranja  | USD 21,80 · HTTP 201      |
| 3        | 000017    | Dos Colas y una Naranja | USD 32,70 · HTTP 201      |

[Captura de selección por cada unidad](evidencias-auditoria-integral/p0-combo-tres-sabores-qa.png).

## Matriz de campos

| Área                   | Corrección                                                                                                                                                              | Validación o límite                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Cliente y checkout     | Selector de sectores activos. La zona viaja por su relación real con el sector. Las direcciones existentes se seleccionan por alias y calle.                            | Diez sectores cargados. Ember guardó una dirección QA con La Floresta, zona 1, HTTP 201.                                                        |
| Caja                   | Selectores de caja, empleado, turno, mesa, producto, método, pedido y promoción. Una caja, empleado o turno se preselecciona si su catálogo autorizado solo ofrece uno. | Cuenta de Caja QA: caja y empleado preseleccionados. Las acciones de escritura de Caja no se repitieron.                                        |
| Compras                | Proveedor, insumo y presentación dependientes. Selector de orden borrador y renglones de la orden para recepción.                                                       | Catálogo de proveedor cargado en QA. La edición y la recepción no se ejecutaron en esta ronda.                                                  |
| Inventario             | Selectores para lotes de insumos, productos almacenables y lotes terminados. Categoría e impuesto siguen seleccionándose en productos.                                  | QA cargó 24 lotes en Ajustar lote. Los formularios específicos de recetas, bodegas y unidades continúan pendientes de la migración del Reto 2.  |
| Talento Humano         | Empleado, asistencia, período y roles de pago por selector. Tipo de novedad según el catálogo de reglas del formulario.                                                 | QA cargó un período y cuatro empleados en Registrar novedad. Cargos, contratos, turnos y rubros requieren las pantallas específicas pendientes. |
| Contabilidad           | Cuentas imputables para debe y haber. Selector de asientos a partir del libro diario del año corriente.                                                                 | QA cargó 23 cuentas imputables en cada selector. El resto de libros y administración de períodos queda pendiente.                               |
| Seguridad              | Usuario por nombre y sesión activa dependiente del usuario.                                                                                                             | QA cargó 22 usuarios. No se revocaron sesiones. Edición de roles, módulos y permisos permanece pendiente.                                       |
| Identificadores nuevos | El navegador omite las llaves primarias. Al crear productos, la URL se deriva del nombre con sufijo único y el backend asigna el SKU.                                   | Identidades y secuencias de PostgreSQL conservadas. El SKU comercial sigue la regla existente del backend.                                      |

Los selectores operativos usan lecturas existentes y conservan RBAC y ACL. Algunas listas paginadas muestran la primera página del servicio. El modo de borradores simulados mantiene campos de demostración y queda fuera de la validación operativa. La separación por sabor de cada unidad quedó implementada en el checkout. Caja conserva un conjunto de modificadores por renglón.

[Captura del selector de sectores](evidencias-auditoria-integral/p0-sector-direccion-qa.png) y [conciliación SQL de los tres pedidos](evidencias-auditoria-integral/p0-combos-postgresql-qa.json).

[Captura del diagnóstico en el catálogo QA](evidencias-auditoria-integral/p0-disponibilidad-catalogo-qa.png). El botón de consulta mostró HTTP 409 para Papas Bravas cuando las ocho porciones vigentes ya se contabilizaban en pedidos pendientes.

Validación final: lint y build correctos, QUnit 73/73. Las tres consultas de la conciliación SQL se probaron en QA con transacción de solo lectura.
