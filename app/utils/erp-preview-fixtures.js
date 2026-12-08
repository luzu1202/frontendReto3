// Normalized display fixtures. The route documents the source contract for each view.
export const erpModules = [
  {
    id: 'compras',
    name: 'Compras y proveedores',
    role: 'ADMIN_COMPRAS',
    datasets: [
      {
        id: 'ordenes',
        name: 'Órdenes',
        path: '/admin/compras/ordenes',
        rows: [
          [
            'OC-DEMO-01',
            'Panadería de muestra',
            'Pendiente',
            'Recepción pendiente de 12 unidades.',
          ],
          [
            'OC-DEMO-02',
            'Bebidas de muestra',
            'Recibida',
            'Recepción registrada en bodega principal.',
          ],
        ],
      },
      {
        id: 'proveedores',
        name: 'Proveedores e insumos',
        path: '/admin/compras/opciones',
        rows: [
          [
            'PROV-DEMO-01',
            'Panadería de muestra',
            'Activo',
            'Insumo asociado: pan de hamburguesa.',
          ],
        ],
      },
    ],
  },
  {
    id: 'inventario',
    name: 'Inventario y producción',
    role: 'ADMIN_INVENTARIO',
    datasets: [
      {
        id: 'kardex',
        name: 'Kardex',
        path: '/admin/inventario/kardex',
        rows: [
          [
            'MOV-DEMO-01',
            'Pan de hamburguesa',
            'Entrada',
            'Recepción de compra, 12 unidades.',
          ],
          [
            'MOV-DEMO-02',
            'Pan de hamburguesa',
            'Salida',
            'Consumo de producción, 4 unidades.',
          ],
        ],
      },
      {
        id: 'terminados',
        name: 'Productos terminados',
        path: '/admin/inventario/terminados',
        rows: [
          [
            'LOTE-DEMO-01',
            'Postre de muestra',
            'Disponible',
            '6 unidades. Lote asociado a producción.',
          ],
        ],
      },
    ],
  },
  {
    id: 'talento',
    name: 'Talento humano y nómina',
    role: 'ADMIN_TALENTO_HUMANO',
    datasets: [
      {
        id: 'asistencia',
        name: 'Asistencia',
        path: '/admin/talento/asistencia',
        rows: [
          [
            'ASI-DEMO-01',
            'Empleado de muestra',
            'Registrada',
            'Jornada de demostración.',
          ],
        ],
      },
      {
        id: 'nomina',
        name: 'Períodos de nómina',
        path: '/admin/nomina/periodos',
        rows: [
          [
            'NOM-DEMO-01',
            'Período de muestra',
            'Abierto',
            'Pendiente de cálculo y aprobación.',
          ],
        ],
      },
    ],
  },
  {
    id: 'contabilidad',
    name: 'Contabilidad y finanzas',
    role: 'ADMIN_CONTABILIDAD',
    datasets: [
      {
        id: 'cuentas',
        name: 'Plan de cuentas',
        path: '/admin/contabilidad/cuentas',
        rows: [
          ['CTA-DEMO-01', 'Caja general', 'Activa', 'Cuenta de activo.'],
          ['CTA-DEMO-02', 'Ventas', 'Activa', 'Cuenta de ingresos.'],
        ],
      },
      {
        id: 'libro',
        name: 'Libro diario',
        path: '/admin/contabilidad/libros/diario',
        rows: [
          [
            'ASI-CONT-DEMO-01',
            'Venta de muestra',
            'Mayorizado',
            'Debe y haber de demostración: USD 15,00.',
          ],
        ],
      },
    ],
  },
  {
    id: 'seguridad',
    name: 'Administración y seguridad',
    role: 'SUPER_ADMIN',
    datasets: [
      {
        id: 'usuarios',
        name: 'Usuarios',
        path: '/admin/seguridad/usuarios',
        rows: [
          [
            'USR-DEMO-01',
            'Operador de muestra',
            'Activo',
            'Rol de demostración: EMPLEADO_VENTAS.',
          ],
        ],
      },
      {
        id: 'sesiones',
        name: 'Sesiones',
        path: '/admin/seguridad/sesiones',
        rows: [
          [
            'SES-DEMO-01',
            'Operador de muestra',
            'Revocada',
            'Sesión sintética sin token ni datos de conexión.',
          ],
        ],
      },
    ],
  },
];
