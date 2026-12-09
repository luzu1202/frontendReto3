# Avance de las fases 9 a 11

## Fase 9 · Talento humano y nómina

En PostgreSQL local, por la API 3001, se verificaron el período abierto 1 (diciembre de 2026) y el empleado QA 3. La primera consulta de novedades devolvió HTTP 400 sin período y respondió HTTP 200 al incorporar `periodo=1&empleado=3`.

- Comisión QA `RETO3-QA-NOMINA`, novedad 1, HTTP 201, USD 20.00.
- Borrador del rol 1, HTTP 201. Sueldo USD 600.00, aporte personal USD 56.70 y neto preliminar USD 543.30.
- Revisión y liquidación, HTTP 201 cada una sobre el mismo rol 1. Décimos en MENSUAL, fondo de reserva no aplicable, base anual QA de USD 7,220.00 e impuesto causado de USD 0.00.
- Aprobación, HTTP 200. GET posterior confirmó `APROBADO`. No se solicitaron pago ni cierre.

| Concepto                                    | Esperado para el escenario QA | API tras revisión y liquidación |
| ------------------------------------------- | ----------------------------: | ------------------------------: |
| Sueldo                                      |                        600.00 |                          600.00 |
| Comisión                                    |                         20.00 |                           20.00 |
| Décimo tercero (620 / 12)                   |                         51.67 |                           51.67 |
| Décimo cuarto según parámetro del escenario |                         40.17 |                           40.17 |
| Ingresos de nómina                          |                        711.84 |                          711.84 |
| Aporte personal (620 × 9.45 %)              |                         58.59 |                           58.59 |
| Aporte patronal (620 × 11.15 %)             |                         69.13 |                           69.13 |
| Neto                                        |                        653.25 |                          653.25 |

El asiento de nómina **19** está `MAYORIZADO`. El detalle HTTP 200 muestra USD 806.80 en debe y haber. Debe: 6.1.01 por USD 711.84 y 6.1.04 por USD 94.96. Haber: obligaciones de salario por USD 653.25, IESS por USD 127.72 y provisiones por USD 25.83. El pago continúa pendiente.

## Fase 10 · Contabilidad

Se comprobó el período abierto de diciembre y las cuentas imputables 1.1.01 y 2.1.06. El único asiento manual `RETO3-QA-CONTABILIDAD`, ID **20**, se creó con HTTP 201. Aprobación y mayorización devolvieron HTTP 200. El detalle y el diario devolvieron HTTP 200 y confirmaron `MAYORIZADO`, USD 1.00 en debe y haber y auditoría de creación, aprobación y mayorización (IDs 323, 324 y 326). Las lecturas de los asientos 8–18 y 19 también devolvieron HTTP 200. Los asientos previos se consultaron sin cambios.

## Fase 11 · Seguridad

La consulta de un asiento desde Talento Humano devolvió HTTP 403 y la consulta de roles de pago desde Contabilidad devolvió HTTP 403. Para una futura prueba de permisos se propone `GET /api/admin/compras/ordenes`: usar un usuario y rol QA que ya cumplan la guarda del módulo, observar la lectura antes y después de aplicar una regla aislada bajo autorización expresa y contrastar con otra cuenta QA. Mantener intactas las cuentas y reglas originales. La modificación de ACL y la revocación administrativa quedan excluidas.

El SUPER_ADMIN QA 30 autenticó con HTTP 200 y la identidad se confirmó mediante auth/me. Opciones, usuarios, permisos y actividad devolvieron HTTP 200. Las listas devolvieron 17 usuarios, 150 permisos y 50 eventos en la página consultada. Talento Humano y Contabilidad recibieron HTTP 403 al consultar opciones de seguridad. El cierre de sesión devolvió HTTP 204 y auth/me devolvió HTTP 401 con el JWT anterior. No se modificó ninguna regla ni se usó el SUPER_ADMIN original.

## Integración frontend

Los formularios de nómina y contabilidad usan el backend 3001 en modo desarrollo y conservan el modo simulado para fixtures. Se añadió consulta por ID de asiento y por rango de fechas del diario. Seguridad conserva el borrador ACL simulado y ofrece lecturas de módulos, usuarios, permisos y actividad. En la ronda inicial, el transporte aún excluía pago, cierre, cambios de ACL y revocación administrativa.

El frontend loopback 4200 se reinició en modo operativo con destino al puerto 3001, sin cambios al backend ni a archivos de entorno. Se verificaron login, consultas reales, rol aprobado, detalle de asiento y módulos de seguridad con Chrome en 1280 y 390 px. Las escrituras se probaron por API y no se duplicaron desde el navegador. Las seis capturas están en [evidencias-fases-9-11](evidencias-fases-9-11/). Las filas de nómina se enmascararon.

Lint, build y QUnit finalizaron con código 0, en ese orden. Aprobaron 56 de 56 pruebas. Vite mantiene la advertencia de tamaño de bundle.

## Cierre funcional autorizado · Nómina y seguridad

### Pago simulado y cierre

El GET anterior a las escrituras confirmó período QA **1** (diciembre de 2026) abierto, rol **1** aprobado y tres obligaciones pendientes. Cada POST de pago devolvió HTTP 200 y quedó conciliado por GET antes de la siguiente escritura. Los tres asientos están mayorizados y cuadran individualmente. La contrapartida es la cuenta de simulación **1.1.09**.

| Obligación  |    USD | Asiento | Cuenta al debe | Referencia de auditoría  |
| ----------- | -----: | ------: | -------------- | ------------------------ |
| Salario     | 653.25 |      21 | 2.1.04         | RETO3-QA-PAGO-salary     |
| IESS        | 127.72 |      22 | 2.1.07         | RETO3-QA-PAGO-iess       |
| Provisiones |  25.83 |      23 | 2.1.08         | RETO3-QA-PAGO-provisions |
| Total       | 806.80 |         |                |                          |

El detalle de cada asiento devolvió HTTP 200. El historial propio de esos asientos se presentó vacío. La trazabilidad de las tres operaciones está en el rol 1, que registra para cada obligación el usuario 14, fecha, referencia e ID del asiento. El rol quedó **PAGADO** y los tres conceptos tienen asiento, con USD 0.00 pendientes. El POST de cierre devolvió HTTP 200. El GET posterior confirmó período 1 **CERRADO** y el rol conserva la referencia de cierre `RETO3-QA-CIERRE-DIC-2026`. No se repitió la liquidación ni se realizó una transferencia.

### Revocación administrativa

El administrador QA 30 consultó sesiones con `usuario=29` antes y después del login nuevo. La diferencia identificó exactamente una sesión activa del cliente QA, UUID `123cfcc7-47ff-4d36-ba1a-24afc2a2b0ca`. Se revocó solo ese UUID. El POST devolvió HTTP **204**, el JWT anterior recibió **401** y la consulta filtrada devolvió motivo **REVOCACION**. El mismo JWT del administrador siguió respondiendo **200** en `auth/me`.

El listado de actividad devolvió HTTP 200 y registró el evento **342** `SESION_REVOCADA` con actor 30 y resultado `EXITO`. El detalle individual de actividad devolvió **403**. El UUID objetivo se confirmó en la comparación de sesiones, dado que la proyección del listado de actividad no lo expone como objetivo.

### Ruta candidata para ACL

**GET `/api/admin/talento/asistencia/:id/historial`** existe en el módulo Talento Humano y usa autenticación y la guarda de Talento Humano. El listado de permisos no contiene una regla de historial de asistencia. El GET local con asistencia QA 23 devolvió **403**, por lo que una prueba futura requiere habilitar solo esta lectura en el backend local y establecer una línea base antes de probar una ACL. Roles propuestos: `ADMIN_TALENTO_HUMANO` QA como habilitado y `ADMIN_CONTABILIDAD` QA como control denegado. El efecto se limita a consultar el historial de un registro de asistencia y no interviene en caja, ventas, compras ni inventario. No se editó ni creó una regla.

### Integración

Ember incorpora los formularios de pago simulado y cierre. Para revocar, exige un usuario y un UUID y comprueba previamente que el UUID corresponde a una sesión activa de ese usuario. La consulta de sesiones exige filtro por usuario. Los borradores ACL permanecen simulados en fixtures y el transporte no autoriza su escritura.

Chrome en escritorio y móvil confirmó el período cerrado, el asiento del pago salarial y la consulta filtrada de la sesión revocada. Se guardaron seis capturas nuevas; se enmascaró el listado de sesiones. El navegador solo realizó consultas y autenticación, sin repetir pagos, cierre ni revocación.

Validación final del cierre: lint, build y QUnit pasaron en ese orden. QUnit aprobó 56 de 56 pruebas.

### Línea base ACL posterior

El registro de asistencia QA 23 fue confirmado. HTTP 200 para Talento Humano y SUPER_ADMIN QA, 403 para Contabilidad y 401 anónimo. Módulo Talento Humano 2, rol 2, sin regla existente. La ruta normalizada quedó registrada en auditoría. Los cuerpos de la futura prueba y las restricciones están en [Fase 12](AVANCE-FASE-12.md).
