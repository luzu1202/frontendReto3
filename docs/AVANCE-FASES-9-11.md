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

Los formularios de nómina y contabilidad usan el backend 3001 en modo desarrollo y conservan el modo simulado para fixtures. Se añadió consulta por ID de asiento y por rango de fechas del diario. Seguridad conserva el borrador ACL simulado y ofrece lecturas de módulos, usuarios, permisos y actividad. El transporte no permite pago o cierre de nómina ni cambios de ACL o revocación administrativa.

El frontend loopback 4200 se reinició en modo operativo con destino al puerto 3001, sin cambios al backend ni a archivos de entorno. Se verificaron login, consultas reales, rol aprobado, detalle de asiento y módulos de seguridad con Chrome en 1280 y 390 px. Las escrituras se probaron por API y no se duplicaron desde el navegador. Las seis capturas están en [evidencias-fases-9-11](evidencias-fases-9-11/). Las filas de nómina se enmascararon.

Lint, build y QUnit finalizaron con código 0, en ese orden. Aprobaron 56 de 56 pruebas. Vite mantiene la advertencia de tamaño de bundle.
