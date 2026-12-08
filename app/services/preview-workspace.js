import Service, { service } from '@ember/service';

const accountOrders = [
  {
    pedido_id: 801,
    numero_pedido: 'DEMO-801',
    tipo_servicio: 'RETIRO',
    canal: 'WEB',
    total: '12.50',
    estado_pedido: { codigo: 'ENTREGADO', nombre: 'Entregado' },
  },
  {
    pedido_id: 802,
    numero_pedido: 'DEMO-802',
    tipo_servicio: 'DOMICILIO',
    canal: 'WEB',
    total: '19.75',
    estado_pedido: { codigo: 'CONFIRMADO', nombre: 'Confirmado' },
  },
];
const invoices = [
  {
    comprobante_id: 901,
    establecimiento: '001',
    punto_emision: '001',
    secuencial: '000000901',
    total: '12.50',
    pedido: { numero_pedido: 'DEMO-801' },
  },
];

const cashier = {
  shift: {
    turno_caja_id: 1,
    estado: 'ABIERTO',
    monto_apertura: '25.00',
    caja: { nombre: 'Caja de demostración' },
  },
  products: [
    { producto_id: 1, nombre: 'La Urbana', precio: '7.50' },
    { producto_id: 2, nombre: 'Doble Fuego', precio: '9.90' },
    { producto_id: 3, nombre: 'Papas Bravas', precio: '3.25' },
  ],
  waiting: [
    {
      pedido_id: 803,
      numero_pedido: 'DEMO-803',
      total: '10.75',
      estado_pedido: { nombre: 'Confirmado' },
    },
  ],
};

export default class PreviewWorkspaceService extends Service {
  @service session;
  @service permissions;

  get orders() {
    return this.session.demo && this.permissions.canPerform('pedidos:consultar')
      ? accountOrders
      : [];
  }

  get invoices() {
    return this.session.demo &&
      this.permissions.canPerform('facturas:consultar')
      ? invoices
      : [];
  }

  get pointOfSale() {
    return this.session.demo && this.permissions.canPerform('caja:consultar')
      ? cashier
      : null;
  }
}
