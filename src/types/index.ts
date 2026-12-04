export type MonedaVista = 'USD' | 'VES';

export type TipoCobro = 'MENSUAL' | 'DESTAJO';

export type DiaCobro = 15 | 30 | null;

export type EstadoCliente = 'ACTIVO' | 'INACTIVO' | 'DESINCORPORADO';

export type MetodoPago =
  | 'EFECTIVO_USD'
  | 'USDT'
  | 'PAGO_MOVIL_BS'
  | 'TRANSFERENCIA_BS';

export interface Configuracion {
  id: number;
  tasaActual: number;
  monedaVistaKPI: MonedaVista;
  ultimaActualizacionTasa: string;
}

export interface Cliente {
  id?: number;
  nombre: string;
  telefono?: string;
  tipoCobro: TipoCobro;
  diaCobro: DiaCobro;
  tarifaUsd: number;
  estado: EstadoCliente;
  notas?: string;
  fechaCreacion: string;
}

export interface Pago {
  id?: number;
  clienteId: number;
  mesAnio: string; // "YYYY-MM"
  fechaPago: string; // ISO date
  montoUsd: number;
  montoBs: number;
  tasaAplicada: number;
  metodoPago: MetodoPago;
  nota?: string;
}

export type SemaforoEstado =
  | 'VERDE'
  | 'AMARILLO'
  | 'ROJO'
  | 'DESTAJO_PAGADO'
  | 'DESTAJO_NEUTRAL'
  | 'INACTIVO';

export interface ClienteEstadoMes {
  cliente: Cliente;
  semaforo: SemaforoEstado;
  abonadoMesUsd: number;
  abonadoMesBs: number;
  pendienteMesUsd: number;
  vencido: boolean;
  deudaAcumuladaUsd: number;
  mesesSinPago: number;
  mesesConDeuda: number;
  candidatoDesincorporar: boolean;
  pagosMes: Pago[];
}
