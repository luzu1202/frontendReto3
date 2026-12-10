# Brasa Urbana | Reto 3

Tienda y portal ERP de Brasa Urbana. Ember.js fue asignado por el docente para migrar la interfaz del Reto 2 manteniendo su API REST.

- [Frontend Ember](https://github.com/luzu1202/frontendReto3)
- [Backend Express](https://github.com/luzu1202/backendFinal)
- [Aplicación en Vercel](https://frontend-reto3.vercel.app)
- [API en Render](https://brasa-urbana-backend.onrender.com/api)
- [Manual de usuario](docs/MANUAL-USUARIO-RETO3.md)

## Arquitectura

Ember 7.4 y Vite organizan la interfaz mediante rutas, plantillas GJS, componentes Glimmer y servicios reactivos. Las rutas controlan navegación y acceso. Los componentes administran formularios y estados de interacción. Los servicios separan sesión, permisos, transporte REST y carrito. El dominio usa objetos JavaScript y utilidades de cálculo.

Express enruta solicitudes a controladores y middleware de autenticación, autorización y validación. Prisma persiste datos en PostgreSQL. Funciones, triggers y restricciones participan en la integridad y la contabilización de operaciones. El frontend consume JSON mediante Fetch.

## Desarrollo y pruebas

Usa Git, una versión de Node admitida por `package.json`, npm y Chrome para QUnit. Desde el repositorio:

```sh
npm ci
npm run start
npm run lint
npm run build
npm test
```

Ejecuta lint, build y test en ese orden. Vite genera `dist/` y QUnit ejecuta sus pruebas con Testem. El catálogo, carrito y navegación tienen pruebas con fixtures aislados. Consulta el informe de auditoría para la evidencia HTTP y PostgreSQL del entorno QA.

| Variable pública       | Uso                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_BRASA_TRANSPORT` | Modo de transporte. Usa `development` para la API local y `production` para Vercel. El modo fixtures aísla el desarrollo y los tests. |
| `VITE_BRASA_API_URL`   | URL base explícita. QA usa `http://127.0.0.1:3001/api` y producción usa `https://brasa-urbana-backend.onrender.com/api`.              |

Las variables Vite se incorporan al bundle. Guarda credenciales y claves exclusivamente fuera del frontend y del repositorio.

## API, CRUD y seguridad

El catálogo consulta `GET /api/catalogos`, `GET /api/productos` y `GET /api/promociones/vigentes`. La gestión de productos usa POST sobre la colección y PUT o DELETE sobre el ID. DELETE desactiva el registro y la lista pública filtra los productos activos disponibles en web.

Sesión valida el JWT contra `/api/auth/me`. El transporte limita orígenes, rutas y métodos. El backend aplica RBAC y ACL. Una sesión inválida produce HTTP 401. Una sesión válida con permisos insuficientes produce HTTP 403. Las contraseñas se procesan con bcrypt en el servidor. Las validaciones Express y el acceso parametrizado mediante Prisma reducen el riesgo de inyección. Las consultas SQL manuales requieren una revisión independiente. CORS controla el acceso desde el navegador según el origen permitido.

## Producción y alcance

Vercel compila con Vite y sirve `dist/`. La reescritura SPA permite abrir rutas Ember directamente. La configuración de CORS debe conservar los orígenes de Vercel y del frontend anterior. Para validar un despliegue compara su commit con el publicado, revisa catálogo y rutas directas y comprueba la consola y Network.

El catálogo mantiene una relación de aspecto en las imágenes y deja visible el producto completo. Esta es una mejora de composición visual. La medición de rendimiento se registra por separado. La auditoría HTTP cubre 255 combinaciones. Las operaciones autenticadas restantes y la paridad completa del ERP quedan fuera del cierre académico urgente.

El CRUD de productos se verificó desde Ember con Inventario QA y PostgreSQL local. Consulta los [resultados HTTP y las evidencias](docs/CIERRE-ENTREGA-RETO3.md#crud-real-verificado-en-qa).

## Verificación final del Reto 3

- Código funcional verificado: 565b555. [CI exitoso](https://github.com/luzu1202/frontendReto3/actions/runs/48454389074) y [Vercel READY](https://vercel.com/puce2/frontend-reto3/GDbeduxTcPD5mPshpFTH1TpStYde).
- Node 22 en CI; lint, compilación local y QUnit 73/73 sin fallos.
- Compra pública como invitado o cliente, seguimiento privado y selección de sabor por unidad de combo. Los formularios intervenidos usan referencias legibles y no exigen IDs manuales.
- Render: 15/15 cotizaciones individuales y dos cotizaciones adicionales de combos, todas HTTP 200 y disponible=true. Inventario simulado: 26 insumos, 26 lotes y ajustes conciliados; productos y recetas sin cambios.
- Seguridad: A01 control de acceso, A03 inyección y A07 autenticación (clasificación OWASP 2021). JWT ausente e inválido: 401; cantidad negativa: 400; CORS autorizado para ambos frontends y sin autorización para origen ajeno. Bcrypt factor 12, Helmet, Morgan y errores centralizados.
- Rendimiento: muestra anterior de escritorio con DOMContentLoaded 1027 ms. Compilación final: paquete principal 706,24 kB (207,49 kB gzip); queda advertencia de tamaño. No se afirma una mejora de latencia sin medición comparable.
- El CRUD persistente, los flujos de invitado y los roles se verificaron en QA; las cotizaciones y comprobaciones HTTP públicas se verificaron en producción. No se realizó una nueva ronda autenticada completa en Vercel ni una auditoría de penetración.
- [Informe académico](docs/INFORME-ACADEMICO-RETO3.pdf) y [registro de cierre](docs/CIERRE-ENTREGA-RETO3.md).
