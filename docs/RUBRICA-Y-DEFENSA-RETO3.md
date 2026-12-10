# Rúbrica y defensa | Brasa Urbana

| Criterio             | Evidencia                                                           |
| -------------------- | ------------------------------------------------------------------- |
| MVC frontend         | Rutas Ember, plantillas GJS, Glimmer y servicios de dominio         |
| MVC backend          | Router Express, controladores, middleware y modelos Prisma          |
| Persistencia         | Consultas y conciliaciones PostgreSQL documentadas en QA            |
| API REST             | Inventario HTTP y rutas CRUD de productos                           |
| JWT                  | Validación con auth/me y evidencias QA de revocación                |
| Roles                | Evidencias QA de 12 roles y permisos efectivos                      |
| OWASP                | Controles para autorización, inyección y autenticación en el README |
| Frontend/API         | Catálogo, formularios, estado del carrito y gestión de productos    |
| Pruebas/optimización | ESLint, Vite, QUnit y ajuste visual de imágenes                     |
| README               | Instalación, arquitectura, configuración, seguridad y enlaces       |

## Demostración

1. Abrir la aplicación desplegada y diferenciar producción del entorno QA.
2. Explicar el recorrido Ember → Fetch → Express → Prisma → PostgreSQL.
3. Iniciar sesión con la cuenta autorizada. Mostrar el acceso diferente de cliente y administrador.
4. Demostrar creación, listado, edición y desactivación de un producto QA. Mostrar método, estado HTTP y persistencia sin revelar cabeceras sensibles.
5. Mostrar los resultados de pruebas y explicar 401, 403 y validación de entradas.
6. Mostrar README, manual y repositorios. Si queda tiempo, mostrar la compra QA de 10 kg a USD 8/kg con total de USD 80.

La rúbrica está organizada en diez criterios de diez puntos. La calificación corresponde al docente.

La evidencia para persistencia, API REST y frontend está en el [CRUD real de Inventario QA](CIERRE-ENTREGA-RETO3.md#crud-real-verificado-en-qa). Muestra las capturas del producto ID 12 y el resultado PostgreSQL con activo=false.
