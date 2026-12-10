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

## Compra y seguimiento

1. Añade productos al carrito y abre la compra. Puedes continuar como invitado o con una cuenta.
2. Selecciona retiro o domicilio. Para domicilio elige un sector habilitado y completa la dirección. El sistema obtiene la zona correspondiente.
3. En los combos elige el sabor de cada unidad; puedes repetir sabores. Revisa la cotización antes de confirmar.
4. Como invitado completa los datos de contacto y selecciona el método de pago. Conserva el código privado de seguimiento y no lo compartas. La confirmación del pedido no equivale a una factura fiscal ni a un pago confirmado.
5. Si la cotización informa falta de disponibilidad, modifica el carrito o consulta al restaurante. No confirmes repetidamente un pedido si la respuesta es incierta.

## Perfiles y navegación ERP

Superadministración reúne los módulos autorizados. Inventario administra productos y existencias; Compras gestiona proveedores y recepciones según permisos; Ventas gestiona pedidos y caja; Talento Humano consulta y opera sus procesos autorizados; Contabilidad consulta y registra las operaciones habilitadas. Seguridad administra las funciones disponibles para su perfil. Los empleados acceden únicamente a las funciones asignadas. Los formularios intervenidos muestran nombres de referencias y seleccionan la caja o empleado cuando existe una única opción autorizada. La cobertura de funciones avanzadas no es idéntica a la del Reto 2.
