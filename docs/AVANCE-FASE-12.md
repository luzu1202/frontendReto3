# Fase 12 · Validación integral y preparación de despliegue

## Línea base ACL

`GET /api/admin/talento/asistencia/23/historial` consultó el registro 23 del empleado QA 3. La lista de asistencia confirmó ese registro. Talento Humano 14 recibió **200**, Contabilidad 22 **403**, SUPER_ADMIN QA 30 **200** y la consulta anónima **401**. El historial devuelto a los usuarios autorizados estaba vacío.

La auditoría devolvió los eventos 370, 373 y 376 con ruta `/admin/talento/asistencia/:id/historial` y estados 200, 403 y 200. `describe(req)` quita `/api` y la consulta, decodifica y normaliza segmentos numéricos y UUID; sesiones usa esa misma ruta para construir `policyCode`. El guard de Talento sigue activo y SUPER_ADMIN está exento de evaluación ACL. El catálogo contenía 150 permisos y cero coincidencias con `ACL:GET:/admin/talento/asistencia/:id/historial`.

**Módulo `TALENTO_HUMANO` ID 2. Rol `ADMIN_TALENTO_HUMANO` ID 2.**

Cuerpo para `POST /api/admin/seguridad/permisos` cuando se autorice:

```json
{
  "modulo_id": 2,
  "metodo": "GET",
  "ruta": "/admin/talento/asistencia/:id/historial",
  "nombre": "RETO3-QA Historial de asistencia",
  "roles": []
}
```

Cuerpo para `PUT /api/admin/seguridad/permisos/{id_devuelto_por_POST}`:

```json
{
  "roles": [2]
}
```

El controlador crea un permiso activo por código único y asocia los roles de la lista. El PUT reemplaza las asignaciones de ese ID y conserva su código. Ambos registran `PERMISOS_EDITADOS`. La fase futura debe obtener el ID nuevo y verificar la secuencia TH 200 → TH 403 → SUPER_ADMIN 200 → TH 200 → Contabilidad 403, además de ambos eventos de auditoría con ese ID. Usar solo el permiso nuevo. La vista de plan y el modelo de fixtures permiten revisar los cuerpos y estados. Las escrituras ACL siguen bloqueadas por el transporte y el servidor temporal según el supervisor.

## Seguridad y rendimiento

El transporte separa fixtures, catálogo loopback 3000 y operación loopback 3001. El JWT operativo se conserva por pestaña en sessionStorage, con expiración, restauración mediante auth/me y cierre; fixtures usan otra clave. La política de origen, el bloqueo de redirecciones y el conjunto de rutas del cliente limitan el envío del bearer. La API conserva la autorización efectiva. HTTP 401 invalida la sesión cuando corresponde; HTTP 403 se presenta como denegación. Proteger la cadena de suministro y prevenir XSS sigue siendo relevante porque sessionStorage es accesible a JavaScript de la página.

El bundle principal del build de preview mide 650.27 kB minificados y 194.51 kB gzip, frente al aviso de 500 kB. Se probó una importación diferida de fixtures. Vite indicó que Embroider también incorpora el módulo por el entrypoint estático, de modo que no se obtuvo una separación del bundle. Se restauró la importación previa. Antes de dividir más, medir las vistas administrativa y de tienda por separado y validar fallos de carga diferida en navegación directa. La fragmentación manual de Ember/Vite queda pendiente de medición.

La auditoría de npm consultó el registro público, sin instalar actualizaciones. La ejecución completa reportó 49 hallazgos: 5 bajos, 43 moderados, 1 alto en `tmp`, 0 críticos. Revisar el árbol de desarrollo y actualizar únicamente dependencias compatibles con Ember después de validar con QUnit.

## Compatibilidad estática con Render

URL candidata operativa: `https://brasa-urbana-backend.onrender.com/api`. No se contactó. El frontend actual solo acepta destinos loopback para solicitudes reales. Un build con esa URL aún requiere un modo de producción explícito, con allowlist de origen y de rutas, sesión aislada y pruebas offline antes de habilitarlo. El proxy temporal 3001 limita método y ruta (44 GET, 12 POST y 24 reglas adicionales según el supervisor); el backend original monta un router más amplio. Mantener sus guards y aprobar por separado los métodos que se expongan al frontend desplegado.

| Clase                          | Revisar antes de producción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A · Configuración y estructura | Añadir explícitamente el origen HTTPS exacto de Vercel a `CORS_ORIGIN` en Render cuando se autorice, incluidos solo previews aprobados. Verificar preflight con `Authorization` y `Content-Type`, HTTPS y rutas SPA. Comprobar esquema, funciones y triggers de sesiones, RBAC/ACL, venta, stock, Kardex, compras, producción y partida doble. Revisar privilegios mínimos de las transacciones reales y sus secuencias. Confirmar versiones de Node y cliente Prisma. El backend gestiona `DATABASE_URL`, `JWT_SECRET`, `PORT` y `CORS_ORIGIN`; ninguna credencial va en variables Vite. |
| B · Datos operativos reales    | Productos, impuestos, stock/lotes vigentes, recetas, proveedores y conversiones, bodegas, cajas, medios de pago, cuentas imputables y períodos abiertos. Verificar plan contable y reglas de reconocimiento de ingreso con el responsable. Nómina requiere contratos, asistencia, horarios, beneficios documentados, parámetros vigentes, rubros y cuentas de obligaciones revisadas para el período.                                                                                                                                                                                     |
| C · Exclusivamente QA          | Cuentas de prueba, referencias RETO3-QA, permisos de ensayo, períodos/asientos simulados, stock de arranque QA, credenciales temporales, JWT, capturas y respaldos de la BD local. No trasladar estos datos ni asumir que las correcciones o el saldo local existen en Render.                                                                                                                                                                                                                                                                                                            |

## Preparación de Vercel

Usar raíz de `frontendReto3`, preset Vite, build `npm run build`, salida `dist`, npm lockfile y la misma línea de Node validada en CI. `vercel.json` prepara reescritura SPA hacia `index.html`. Ember usa History API y raíz `/`. El preview aislado puede construirse con `VITE_BRASA_TRANSPORT=fixtures`; no configures secretos Vite. El modo local operativo requiere `VITE_BRASA_TRANSPORT=development` y `VITE_BRASA_API_URL=http://127.0.0.1:3001/api`. Las variables Vite son públicas y se incorporan durante build. La URL remota queda documentada para un modo productivo pendiente de habilitación; no usarla con el modo local.

Checklist posterior a un despliegue autorizado:

1. Confirmar HTML, assets con MIME correcto, navegación directa y recarga de `/carrito`, `/cuenta` y `/administracion`.
2. Verificar el destino API aprobado y preflight desde el dominio HTTPS definitivo. Confirmar ausencia de referencias a loopback en el modo remoto.
3. Validar login, restauración, logout, una ruta permitida y otra denegada con usuarios autorizados. Revisar catálogo y consultas sin duplicar operaciones.
4. Confirmar que el build no contiene credenciales y revisar consola, errores y alertas de dependencias. Mantener fuera del repositorio archivos de entorno, llaves, archivos comprimidos y respaldos.

Referencias: [Vite en Vercel](https://vercel.com/docs/frameworks/frontend/vite) y [configuración de compilación](https://vercel.com/docs/builds/configure-a-build).

## Comprobación funcional de esta ronda

El navegador operativo en 4200 consultó la API local 3001. Chrome recorrió siete perfiles QA sin errores de página. Consultas HTTP 200 verificadas: personal y períodos de nómina; órdenes; pedidos y turnos de caja; Kardex; plan de cuentas; perfil y pedidos propios; módulos y actividad de seguridad. Para el cliente también se verificaron el catálogo, la navegación directa al carrito y la redirección a acceso denegado al intentar abrir administración. Las consultas y navegaciones no repitieron escrituras comerciales previas. Las capturas nuevas de historial ACL y plan de prueba, en escritorio y móvil, están en [evidencias-fase-12](evidencias-fase-12/), con filas administrativas enmascaradas. Los estados de error, formularios y flujos de escritura se mantienen bajo QUnit, fixtures y la evidencia local de las fases anteriores.

El escaneo de 222 rutas rastreadas o candidatas no encontró nombres de archivo sensibles ni coincidencias de formatos de llaves privadas, cadenas con contraseña, JWT o tokens GitHub. Es una comprobación por patrones, no una certificación exhaustiva. El archivo de credenciales QA permaneció fuera del repositorio. npm audit con `--omit=dev` reportó cero hallazgos; `tmp@0.2.7` aparece en el árbol de desarrollo a través de Broccoli/Ember CLI y Embroider. El proceso local usa Node 24.19 y el workflow del repositorio fija Node 22. Reproducir un build limpio con la versión exacta elegida para Vercel antes de desplegar.

**Avance estimado: 96 %.** Quedan el ciclo ACL real con auditoría, el modo operativo remoto con CORS validado, la revisión de dependencias de desarrollo y la prueba posterior a un despliegue autorizado.

**Validación final.** Lint, build de preview con fixtures y QUnit se ejecutaron en ese orden y terminaron con código 0. El build generó dist/index.html y QUnit aprobó 57 de 57 pruebas. No se probó la reescritura en Vercel.
