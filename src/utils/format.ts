import type { MetodoPago } from '../types';

const MESES_CORTOS = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function getCurrentMesAnio(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMesAnio(mesAnio: string, delta: number): string {
  const [yStr, mStr] = mesAnio.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMesAnioCorto(mesAnio: string): string {
  const [yStr, mStr] = mesAnio.split('-');
  const mIdx = Number(mStr) - 1;
  return `${MESES_CORTOS[mIdx] ?? mStr} ${yStr}`;
}

export function formatMesAnioLargo(mesAnio: string): string {
  const [yStr, mStr] = mesAnio.split('-');
  const mIdx = Number(mStr) - 1;
  return `${MESES_LARGOS[mIdx] ?? mStr} ${yStr}`;
}

export function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$${safe.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatBs(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `Bs ${safe.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatFechaCorta(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatFechaHora(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function labelMetodoPago(metodo: MetodoPago): string {
  switch (metodo) {
    case 'EFECTIVO_USD':
      return 'Efectivo ($)';
    case 'USDT':
      return 'USDT';
    case 'PAGO_MOVIL_BS':
      return 'Pago Móvil (Bs)';
    case 'TRANSFERENCIA_BS':
      return 'Transferencia (Bs)';
  }
}

export function esMetodoEnDolares(metodo: MetodoPago): boolean {
  return metodo === 'EFECTIVO_USD' || metodo === 'USDT';
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function buildWhatsAppUrl(
  telefono: string | undefined,
  nombreCliente: string,
  mesAnio: string,
  saldoUsd: number,
  tasaActual: number
): string {
  const saldoBs = round2(saldoUsd * tasaActual);
  const mesLabel = formatMesAnioLargo(mesAnio);
  const mensaje = `Hola ${nombreCliente}, espero esté muy bien. Le escribo de *Control de Piscinas* para recordarle cordialmente su saldo pendiente correspondiente a *${mesLabel}* por un monto de *${formatUsd(saldoUsd)}* (equivalente a *${formatBs(saldoBs)}* a la tasa de ${tasaActual.toFixed(2)} Bs/$). ¡Muchas gracias!`;

  const cleanPhone = (telefono ?? '').replace(/\D/g, '');
  const encoded = encodeURIComponent(mensaje);
  if (cleanPhone.length >= 7) {
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
