const categorias = [
  ['hamburguesas', 'Hamburguesas'],
  ['acompanamientos', 'Acompañamientos'],
  ['alitas', 'Alitas'],
  ['bebidas', 'Bebidas'],
  ['postres-malteadas', 'Postres y malteadas'],
  ['combos-promos', 'Combos y promos'],
].map(([slug, nombre], i) => ({
  categoria_id: i + 1,
  slug,
  nombre,
  activa: true,
}));

const impuesto = {
  impuesto_id: 1,
  codigo: 'IVA15',
  nombre: 'IVA',
  porcentaje: '15',
  activo: true,
};

const rows = [
  [
    1,
    'HAM-001',
    'La Urbana',
    'la-urbana',
    'Hamburguesa artesanal de res con queso, lechuga, tomate y salsa Brasa.',
    '7.50',
    'la-urbana.jpg',
  ],
  [
    1,
    'HAM-002',
    'Doble Fuego',
    'doble-fuego',
    'Doble carne, doble queso, tocino y salsa picante.',
    '9.90',
    'doble-fuego.jpg',
  ],
  [
    2,
    'ACO-001',
    'Papas Bravas',
    'papas-bravas',
    'Papas fritas con salsa picante.',
    '3.25',
    'papas-bravas.jpg',
  ],
  [
    3,
    'ALI-001',
    'Alitas 8 piezas',
    'alitas-8-piezas',
    'Ocho alitas con la salsa que elijas.',
    '6.80',
    'alitas-8-piezas.jpg',
  ],
  [
    4,
    'BEB-001',
    'Gaseosa fría',
    'gaseosa-fria',
    'Gaseosa bien fría, elige tu sabor.',
    '1.50',
    'gaseosa-fria.jpg',
  ],
  [
    5,
    'POS-002',
    'Milkshake de vainilla',
    'milkshake-vainilla',
    'Malteada cremosa de vainilla.',
    '3.50',
    'milkshake-vainilla.jpg',
  ],
  [
    6,
    'CMB-001',
    'Combo Clásico',
    'combo-clasico',
    'La Urbana + Papas Bravas + Gaseosa.',
    '10.90',
    'combo-clasico.jpg',
  ],
  [
    6,
    'CMB-002',
    'Plan de panas',
    'plan-de-panas',
    'Paquete grupal: 2 La Urbana + 2 Papas Bravas + Alitas 8 piezas.',
    '24.90',
    'plan-de-panas.jpg',
  ],
  [
    4,
    'BEB-002',
    'Agua embotellada',
    'agua-embotellada',
    'Botella individual.',
    '1.00',
    'agua.jpg',
    10,
  ],
  [
    4,
    'BEB-003',
    'Té frío',
    'te-frio',
    'Bebida fría embotellada.',
    '1.50',
    'te.jpg',
    8,
  ],
  [
    5,
    'POS-003',
    'Pie de manzana',
    'pie-de-manzana',
    'Porción individual.',
    '2.00',
    'pie.jpg',
    0,
  ],
  [
    5,
    'POS-004',
    'Galleta',
    'galleta',
    'Galleta individual.',
    '0.50',
    'galleta.jpg',
    12,
  ],
];
const productos = rows.map(
  (
    [categoria_id, sku, nombre, slug, descripcion, precio, imagen, stock],
    i,
  ) => ({
    producto_id: i + 1,
    categoria_id,
    impuesto_id: 1,
    sku,
    nombre,
    slug,
    descripcion,
    precio,
    imagen_url: '/images/' + imagen,
    tipo: categoria_id === 6 ? 'COMBO' : 'SIMPLE',
    stock: stock ?? 0,
    almacenable: stock !== undefined,
    activo: true,
    disponible_web: true,
    disponible_local: true,
    categoria: categorias[categoria_id - 1],
    impuesto,
  }),
);
const promociones = [
  {
    promocion_id: 1,
    nombre: 'Bienvenida panas',
    codigo: 'PANAS10',
    tipo: 'PORCENTAJE',
    valor: '10.00',
    producto_id: null,
    categoria_id: null,
    monto_minimo: '15.00',
  },
];

export function catalogFixture(key) {
  switch (key) {
    case 'GET /api/catalogos':
      return Response.json({ categorias, impuestos: [impuesto], zonas: [] });
    case 'GET /api/productos':
      return Response.json(productos);
    case 'GET /api/promociones/vigentes':
      return Response.json(promociones);
    default:
      return null;
  }
}
