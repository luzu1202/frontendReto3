# Manual de usuario | Brasa Urbana

## Tienda y cuenta

1. Abre la [tienda](https://frontend-reto3.vercel.app). Usa las categorías o la búsqueda para localizar un producto.
2. Abre su detalle, revisa precio y disponibilidad, y ajusta la cantidad en el carrito.
3. Selecciona **Registro** para crear una cuenta en el entorno autorizado. Usa **Iniciar sesión** para acceder con una cuenta existente.
4. En el área de cliente consulta tu perfil, pedidos y facturas disponibles.
5. Usa **Cerrar sesión** al terminar, especialmente en equipos compartidos.

## Gestión de productos

En el entorno operativo y con un rol autorizado, abre **Administración → Gestión de productos**. Pulsa **Cargar catálogo**. Completa SKU, identificador web, nombre, precio, categoría e impuesto, y guarda. Busca el producto por nombre y selecciona **Editar** para cambiar su nombre o precio. Para retirarlo del catálogo activo, pulsa **Desactivar producto** y confirma. La desactivación conserva su registro en PostgreSQL.

La tienda es pública. El área de cliente requiere una sesión válida. Caja y los espacios de administración dependen de los roles y restricciones asignados. Si aparece **Acceso denegado**, consulta al administrador.

## Evidencia del entorno QA

![Compra de 10 kg con conversión y cálculo visibles](evidencias-auditoria-integral/compras-kg-10-vista-previa.png)

La captura corresponde a la comprobación local de compras. La demostración del CRUD debe usar un producto de prueba nuevo y registrar creación, listado, edición y desactivación.

## Catálogo desplegado

![Catálogo público en Vercel](evidencias-auditoria-integral/entrega-produccion-catalogo.png)

El flujo completo se comprobó con Inventario QA. Consulta el [registro de la prueba y las capturas](CIERRE-ENTREGA-RETO3.md#crud-real-verificado-en-qa) para ver la creación, edición y desactivación.
