import { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Receipt,
  Upload,
  Trash2,
} from 'lucide-react';
import { db } from '../db/database';
import type {
  Cliente,
  ClienteEstadoMes,
  Configuracion,
  MetodoPago,
  Pago,
} from '../types';
import {
  exportarBackupJson,
  exportarEstadoCuentaCsv,
  exportarPagosCsv,
  type BackupData,
} from '../utils/export';
import {
  formatBs,
  formatFechaHora,
  formatMesAnioLargo,
  formatUsd,
  labelMetodoPago,
} from '../utils/format';

interface HistorialViewProps {
  mesAnio: string;
  configuracion: Configuracion | undefined;
  clientes: Cliente[];
  pagos: Pago[];
  estadosClientesMes: ClienteEstadoMes[];
  onVerRecibo: (pago: Pago, cliente: Cliente) => void;
}

export function HistorialView({
  mesAnio,
  configuracion,
  clientes,
  pagos,
  estadosClientesMes,
  onVerRecibo,
}: HistorialViewProps) {
  const [soloMesActual, setSoloMesActual] = useState(true);
  const [filtroMetodo, setFiltroMetodo] = useState<MetodoPago | 'TODOS'>('TODOS');
  const [filtroClienteId, setFiltroClienteId] = useState<string>('TODOS');
  const [mensajeBackup, setMensajeBackup] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clientesMap = useMemo(() => {
    const map = new Map<number, Cliente>();
    for (const c of clientes) {
      if (c.id !== undefined) map.set(c.id, c);
    }
    return map;
  }, [clientes]);

  const pagosFiltrados = useMemo(() => {
    return [...pagos]
      .filter((p) => {
        if (soloMesActual && p.mesAnio !== mesAnio) return false;
        if (filtroMetodo !== 'TODOS' && p.metodoPago !== filtroMetodo) return false;
        if (
          filtroClienteId !== 'TODOS' &&
          String(p.clienteId) !== filtroClienteId
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.fechaPago.localeCompare(a.fechaPago));
  }, [pagos, soloMesActual, mesAnio, filtroMetodo, filtroClienteId]);

  const handleEliminarPago = async (pagoId?: number) => {
    if (!pagoId) return;
    if (window.confirm('¿Seguro que desea eliminar este registro de pago?')) {
      await db.pagos.delete(pagoId);
    }
  };

  const handleRestaurarJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text) as BackupData;
      if (!Array.isArray(data.clientes) || !Array.isArray(data.pagos)) {
        setMensajeBackup('Archivo de respaldo inválido.');
        return;
      }
      await db.transaction('rw', db.configuracion, db.clientes, db.pagos, async () => {
        if (data.configuracion) {
          await db.configuracion.put({ ...data.configuracion, id: 1 });
        }
        await db.clientes.clear();
        await db.pagos.clear();
        if (data.clientes.length > 0) await db.clientes.bulkPut(data.clientes);
        if (data.pagos.length > 0) await db.pagos.bulkPut(data.pagos);
      });
      setMensajeBackup('¡Copia de seguridad restaurada con éxito!');
    } catch {
      setMensajeBackup('Error al leer el archivo JSON.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Exportación y Respaldos */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#0369A1]">
          Reportes Excel y Respaldo
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportarPagosCsv(
                pagosFiltrados,
                clientesMap,
                soloMesActual ? formatMesAnioLargo(mesAnio) : 'todos'
              )
            }
            className="min-h-[48px] rounded-xl bg-emerald-600 text-white font-bold text-sm px-3 flex items-center justify-center gap-2 shadow-sm active:bg-emerald-700"
          >
            <FileSpreadsheet className="h-5 w-5 shrink-0" />
            Exportar Pagos (CSV)
          </button>

          <button
            type="button"
            onClick={() => exportarEstadoCuentaCsv(estadosClientesMes, mesAnio)}
            className="min-h-[48px] rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-800 font-bold text-sm px-3 flex items-center justify-center gap-2 active:bg-emerald-100"
          >
            <FileSpreadsheet className="h-5 w-5 shrink-0" />
            Estado de Cuenta (CSV)
          </button>

          <button
            type="button"
            onClick={() =>
              exportarBackupJson({
                version: 1,
                fechaExportacion: new Date().toISOString(),
                configuracion,
                clientes,
                pagos,
              })
            }
            className="min-h-[48px] rounded-xl bg-[#0284C7] text-white font-bold text-sm px-3 flex items-center justify-center gap-2 shadow-sm active:bg-[#0369A1]"
          >
            <Download className="h-5 w-5 shrink-0" />
            Exportar Copia (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] rounded-xl border-2 border-[#0284C7] bg-sky-50 text-[#0369A1] font-bold text-sm px-3 flex items-center justify-center gap-2 active:bg-sky-100"
          >
            <Upload className="h-5 w-5 shrink-0" />
            Restaurar Copia (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestaurarJson}
            className="hidden"
          />
        </div>

        {mensajeBackup && (
          <p className="text-xs font-bold text-[#0369A1] bg-sky-50 rounded-lg px-3 py-2">
            {mensajeBackup}
          </p>
        )}
      </div>

      {/* Filtros de Historial */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-700">
            Pagos Recibidos ({pagosFiltrados.length})
          </h2>
          <button
            type="button"
            onClick={() => setSoloMesActual((v) => !v)}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold border ${
              soloMesActual
                ? 'bg-[#0369A1] text-white border-[#0369A1]'
                : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            {soloMesActual ? `Solo ${formatMesAnioLargo(mesAnio)}` : 'Todos los meses'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <select
            value={filtroMetodo}
            onChange={(e) =>
              setFiltroMetodo(e.target.value as MetodoPago | 'TODOS')
            }
            className="rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-bold text-slate-800"
          >
            <option value="TODOS">Todos los métodos</option>
            <option value="EFECTIVO_USD">Efectivo ($)</option>
            <option value="USDT">USDT</option>
            <option value="PAGO_MOVIL_BS">Pago Móvil (Bs)</option>
            <option value="TRANSFERENCIA_BS">Transferencia (Bs)</option>
          </select>

          <select
            value={filtroClienteId}
            onChange={(e) => setFiltroClienteId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-bold text-slate-800"
          >
            <option value="TODOS">Todos los clientes</option>
            {[...clientes]
              .sort((a, b) => a.nombre.localeCompare(b.nombre))
              .map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.nombre}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Lista de Pagos */}
      <div className="space-y-3">
        {pagosFiltrados.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-500 font-semibold">
            No hay pagos registrados con estos filtros.
          </div>
        ) : (
          pagosFiltrados.map((p) => {
            const cliente = clientesMap.get(p.clienteId);
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-base font-extrabold text-slate-900 truncate">
                      {cliente?.nombre ?? `Cliente #${p.clienteId}`}
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      {formatFechaHora(p.fechaPago)} • Mes: {formatMesAnioLargo(p.mesAnio)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-black text-emerald-700">
                      {formatUsd(p.montoUsd)}
                    </div>
                    <div className="text-xs font-bold text-slate-600">
                      {formatBs(p.montoBs)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 bg-slate-50 rounded-lg px-3 py-1.5">
                  <span>{labelMetodoPago(p.metodoPago)}</span>
                  <span>Tasa: {p.tasaAplicada.toFixed(2)} Bs/$</span>
                </div>

                {p.nota && (
                  <p className="text-xs font-medium text-slate-600 italic">
                    Nota: {p.nota}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  {cliente && (
                    <button
                      type="button"
                      onClick={() => onVerRecibo(p, cliente)}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#0284C7] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm active:bg-[#0369A1]"
                    >
                      <Receipt className="h-4 w-4" />
                      Generar Nota de Pago
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleEliminarPago(p.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 bg-red-50 text-red-600 flex items-center justify-center active:bg-red-100"
                    aria-label="Eliminar pago"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
