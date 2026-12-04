import type { Cliente, ClienteEstadoMes, Configuracion, Pago } from '../types';
import { formatFechaCorta, formatMesAnioLargo, labelMetodoPago } from './format';

function escapeCsv(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportarPagosCsv(
  pagos: Pago[],
  clientesMap: Map<number, Cliente>,
  mesLabel: string
) {
  const headers = [
    'ID Pago',
    'Fecha',
    'Cliente',
    'Mes Cubierto',
    'Método',
    'Monto ($)',
    'Monto (Bs)',
    'Tasa Aplicada',
    'Nota',
  ];

  const rows = pagos.map((p) => {
    const cliente = clientesMap.get(p.clienteId);
    return [
      p.id ?? '',
      formatFechaCorta(p.fechaPago),
      cliente?.nombre ?? `Cliente #${p.clienteId}`,
      formatMesAnioLargo(p.mesAnio),
      labelMetodoPago(p.metodoPago),
      p.montoUsd.toFixed(2),
      p.montoBs.toFixed(2),
      p.tasaAplicada.toFixed(2),
      p.nota ?? '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, `pagos-piscinas-${mesLabel.replace(/\s+/g, '-').toLowerCase()}.csv`);
}

export function exportarEstadoCuentaCsv(
  estados: ClienteEstadoMes[],
  mesAnio: string
) {
  const headers = [
    'Cliente',
    'Estado',
    'Tipo Cobro',
    'Día Cobro',
    'Tarifa ($)',
    'Abonado Mes ($)',
    'Pendiente Mes ($)',
    'Deuda Acumulada 3m ($)',
    'Semáforo',
    'Teléfono',
  ];

  const rows = estados.map((e) =>
    [
      e.cliente.nombre,
      e.cliente.estado,
      e.cliente.tipoCobro,
      e.cliente.diaCobro ?? 'N/A',
      e.cliente.tarifaUsd.toFixed(2),
      e.abonadoMesUsd.toFixed(2),
      e.pendienteMesUsd.toFixed(2),
      e.deudaAcumuladaUsd.toFixed(2),
      e.semaforo,
      e.cliente.telefono ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, `estado-cuenta-piscinas-${mesAnio}.csv`);
}

export interface BackupData {
  version: number;
  fechaExportacion: string;
  configuracion: Configuracion | undefined;
  clientes: Cliente[];
  pagos: Pago[];
}

export function exportarBackupJson(data: BackupData) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const fecha = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `respaldo-control-piscinas-${fecha}.json`);
}
