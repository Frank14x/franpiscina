import { db } from './database';
import type { Cliente } from '../types';

function getStartOfCurrentMonthISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01T00:00:00.000Z`;
}

const INITIAL_CLIENTS: Omit<Cliente, 'id' | 'fechaCreacion'>[] = [
  { nombre: 'Aquino', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 40, estado: 'ACTIVO' },
  { nombre: 'Anel Abaub', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 60, estado: 'ACTIVO' },
  { nombre: 'Roumouz Sahili', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 60, estado: 'ACTIVO' },
  { nombre: 'Claudio nunez', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 40, estado: 'ACTIVO' },
  { nombre: 'Juan Goncalves', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 0, estado: 'INACTIVO' },
  { nombre: 'Oscar Quijada', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 10, estado: 'ACTIVO' },
  { nombre: 'Tomas Brunini', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 20, estado: 'ACTIVO' },
  { nombre: 'noemi', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 20, estado: 'ACTIVO' },
  { nombre: 'ACNUR', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 25, estado: 'ACTIVO' },
  { nombre: 'la giralda', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 40, estado: 'ACTIVO' },
  { nombre: 'Freddy montano', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 25, estado: 'ACTIVO' },
  { nombre: 'nazih Sahli', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 20, estado: 'ACTIVO' },
  { nombre: 'Arivana country club', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 120, estado: 'ACTIVO' },
  { nombre: 'dcgim', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 50, estado: 'ACTIVO' },
  { nombre: 'Mezen Ichatai', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 35, estado: 'ACTIVO' },
  { nombre: 'Wense Lares', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 20, estado: 'ACTIVO' },
  { nombre: 'Los 3 (consulado libanes)', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 80, estado: 'ACTIVO' },
  { nombre: 'La cascada', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 60, estado: 'ACTIVO' },
  { nombre: 'Resd Arivana', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 35, estado: 'ACTIVO' },
  { nombre: 'Arivana plazas', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 75, estado: 'ACTIVO' },
  { nombre: 'reiner cap', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 20, estado: 'ACTIVO' },
  { nombre: 'leofling plaza', tipoCobro: 'DESTAJO', diaCobro: null, tarifaUsd: 0, estado: 'ACTIVO' },
  { nombre: 'Immobilaria', tipoCobro: 'MENSUAL', diaCobro: 30, tarifaUsd: 0, estado: 'INACTIVO' },
  { nombre: 'barbara echevegaray', tipoCobro: 'MENSUAL', diaCobro: 15, tarifaUsd: 20, estado: 'ACTIVO' },
];

let seedPromise: Promise<void> | null = null;

export function ensureInitialData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      await db.transaction('rw', db.configuracion, db.clientes, async () => {
        const config = await db.configuracion.get(1);
        if (!config) {
          await db.configuracion.put({
            id: 1,
            tasaActual: 25,
            monedaVistaKPI: 'USD',
            ultimaActualizacionTasa: new Date().toISOString(),
          });
        }

        const count = await db.clientes.count();
        if (count === 0) {
          const fechaCreacion = getStartOfCurrentMonthISO();
          const records: Cliente[] = INITIAL_CLIENTS.map((c) => ({
            ...c,
            telefono: '',
            notas: '',
            fechaCreacion,
          }));
          await db.clientes.bulkAdd(records);
        }
      });
    })();
  }
  return seedPromise;
}
