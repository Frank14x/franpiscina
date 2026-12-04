import { useMemo, useState } from 'react';
import { X, Save, Receipt } from 'lucide-react';
import { db } from '../db/database';
import type {
  Cliente,
  DiaCobro,
  EstadoCliente,
  Pago,
  TipoCobro,
} from '../types';
import {
  formatBs,
  formatFechaCorta,
  formatMesAnioLargo,
  formatUsd,
  labelMetodoPago,
} from '../utils/format';

interface ClienteModalProps {
  cliente?: Cliente;
  pagosCliente: Pago[];
  onClose: () => void;
  onVerRecibo: (pago: Pago, cliente: Cliente) => void;
}

export function ClienteModal({
  cliente,
  pagosCliente,
  onClose,
  onVerRecibo,
}: ClienteModalProps) {
  const isEdit = Boolean(cliente?.id);
  const [nombre, setNombre] = useState(cliente?.nombre ?? '');
  const [telefono, setTelefono] = useState(cliente?.telefono ?? '');
  const [tipoCobro, setTipoCobro] = useState<TipoCobro>(
    cliente?.tipoCobro ?? 'MENSUAL'
  );
  const [diaCobro, setDiaCobro] = useState<DiaCobro>(
    cliente?.tipoCobro === 'DESTAJO' ? null : (cliente?.diaCobro ?? 15)
  );
  const [tarifaUsd, setTarifaUsd] = useState(
    cliente ? String(cliente.tarifaUsd) : '20'
  );
  const [estado, setEstado] = useState<EstadoCliente>(
    cliente?.estado ?? 'ACTIVO'
  );
  const [notas, setNotas] = useState(cliente?.notas ?? '');
  const [error, setError] = useState('');

  const pagosAgrupados = useMemo(() => {
    const map = new Map<string, Pago[]>();
    const sorted = [...pagosCliente].sort((a, b) =>
      b.fechaPago.localeCompare(a.fechaPago)
    );
    for (const p of sorted) {
      const list = map.get(p.mesAnio) ?? [];
      list.push(p);
      map.set(p.mesAnio, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [pagosCliente]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nombre.trim();
    if (!cleanName) {
      setError('El nombre del cliente es obligatorio');
      return;
    }
    const tarifaNum = parseFloat(tarifaUsd || '0');
    if (!Number.isFinite(tarifaNum) || tarifaNum < 0) {
      setError('La tarifa debe ser 0 o mayor');
      return;
    }

    const payload: Omit<Cliente, 'id'> = {
      nombre: cleanName,
      telefono: telefono.trim(),
      tipoCobro,
      diaCobro: tipoCobro === 'MENSUAL' ? (diaCobro ?? 15) : null,
      tarifaUsd: tarifaNum,
      estado,
      notas: notas.trim(),
      fechaCreacion: cliente?.fechaCreacion ?? new Date().toISOString(),
    };

    if (isEdit && cliente?.id) {
      await db.clientes.update(cliente.id, payload);
    } else {
      await db.clientes.add(payload);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0369A1] text-white px-5 py-4">
          <h2 className="text-lg font-extrabold">
            {isEdit ? 'Ficha del Cliente' : 'Nuevo Cliente'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-white/15"
            aria-label="Cerrar"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              Nombre / Residencia / Club *
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                setError('');
              }}
              className="w-full rounded-xl border-2 border-slate-300 px-3.5 py-3 text-base font-semibold text-slate-900 focus:border-[#0284C7] focus:outline-none"
              placeholder="Ej. Arivana country club"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              Teléfono (WhatsApp, ej. 584141234567)
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base text-slate-900 focus:border-[#0284C7] focus:outline-none"
              placeholder="Opcional"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Tipo de Cobro
              </label>
              <select
                value={tipoCobro}
                onChange={(e) => {
                  const val = e.target.value as TipoCobro;
                  setTipoCobro(val);
                  if (val === 'DESTAJO') {
                    setDiaCobro(null);
                  } else if (!diaCobro) {
                    setDiaCobro(15);
                  }
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-semibold text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="MENSUAL">Mensual</option>
                <option value="DESTAJO">A Destajo / Día</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                {tipoCobro === 'MENSUAL' ? 'Tarifa Mensual ($)' : 'Tarifa Ref. ($)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={tarifaUsd}
                onChange={(e) => setTarifaUsd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base font-bold text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {tipoCobro === 'MENSUAL' && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Día de Cobro
              </label>
              <div className="grid grid-cols-2 gap-3">
                {([15, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDiaCobro(d)}
                    className={`min-h-[48px] rounded-xl border-2 font-bold text-base ${
                      diaCobro === d
                        ? 'border-[#0284C7] bg-sky-50 text-[#0369A1]'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Día {d}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Estado del Cliente
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { k: 'ACTIVO', label: 'Activo' },
                  { k: 'INACTIVO', label: 'Inactivo' },
                  { k: 'DESINCORPORADO', label: 'Desincorp.' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.k}
                  type="button"
                  onClick={() => setEstado(opt.k)}
                  className={`min-h-[46px] rounded-xl border-2 text-sm font-bold ${
                    estado === opt.k
                      ? 'border-[#0284C7] bg-sky-50 text-[#0369A1]'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              Notas
            </label>
            <textarea
              rows={2}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-[#0284C7] focus:outline-none"
              placeholder="Dirección, detalles de la piscina..."
            />
          </div>

          {error && <p className="text-sm font-bold text-red-600">{error}</p>}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-xl border-2 border-slate-300 bg-white text-slate-700 font-bold text-base"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[50px] rounded-xl bg-[#0284C7] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md active:bg-[#0369A1]"
            >
              <Save className="h-5 w-5" />
              Guardar
            </button>
          </div>
        </form>

        {isEdit && cliente && (
          <div className="border-t-2 border-slate-100 px-5 py-4 bg-slate-50 space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-600">
              Historial de Pagos ({pagosCliente.length})
            </h3>
            {pagosAgrupados.length === 0 ? (
              <p className="text-sm text-slate-500">
                Aún no tiene pagos registrados.
              </p>
            ) : (
              <div className="space-y-3">
                {pagosAgrupados.map(([mes, lista]) => (
                  <div
                    key={mes}
                    className="rounded-xl bg-white border border-slate-200 p-3 space-y-2"
                  >
                    <div className="text-xs font-extrabold uppercase text-[#0369A1]">
                      {formatMesAnioLargo(mes)}
                    </div>
                    {lista.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 first:border-t-0 first:pt-0"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-slate-900">
                            {formatUsd(p.montoUsd)}{' '}
                            <span className="text-xs font-semibold text-slate-500">
                              ({formatBs(p.montoBs)})
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">
                            {labelMetodoPago(p.metodoPago)} • {formatFechaCorta(p.fechaPago)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onVerRecibo(p, cliente)}
                          className="shrink-0 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-xs font-bold text-[#0369A1] flex items-center gap-1"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Recibo
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
