import Dexie, { type Table } from 'dexie';
import type { Cliente, Configuracion, Pago } from '../types';

export class PiscinasDB extends Dexie {
  configuracion!: Table<Configuracion, number>;
  clientes!: Table<Cliente, number>;
  pagos!: Table<Pago, number>;

  constructor() {
    super('ControlPiscinasDB');
    this.version(1).stores({
      configuracion: 'id',
      clientes: '++id, nombre, estado, tipoCobro',
      pagos: '++id, clienteId, mesAnio, fechaPago, metodoPago',
    });
  }
}

export const db = new PiscinasDB();
