import { useState } from 'react';
import { X, CheckCircle2, Receipt, Banknote, Smartphone, Building2, Coins } from 'lucide-react';
import { db } from '../db/database';
import type { Cliente, MetodoPago, Pago } from '../types';
import {
  esMetodoEnDolares,
  formatBs,
  formatMesAnioLargo,
  formatUsd,
  round2,
} from '../utils/format';

interface PagoModalProps {
  cliente: Cliente;
  mesAnio: string;
  pendienteUsd: number;
  tasaActual: number;
  onClose: () => void;
  onPagoGuardadoGenerarRecibo: (pago: Pago, cliente: Cliente) => void;
}

const METODOS: { key: MetodoPago; label: string; icon: typeof Banknote }[] = [
  { key: 'EFECTIVO_USD', label: 'Efectivo ($)', icon: Banknote },
  { key: 'USDT', label: 'USDT', icon: Coins },
  { key: 'PAGO_MOVIL_BS', label: 'Pago Móvil (Bs)', icon: Smartphone },
  { key: 'TRANSFERENCIA_BS', label: 'Transferencia (Bs)', icon: Building2 },
];

export function PagoModal({
  cliente,
  mesAnio,
  pendienteUsd,
  tasaActual,
  onClose,
  onPagoGuardadoGenerarRecibo,
}: PagoModalProps) {
  const inicialUsd = pendienteUsd > 0 ? pendienteUsd : cliente.tarifaUsd > 0 ? cliente.tarifaUsd : 0;
  const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO_USD');
  const [montoUsdStr, setMontoUsdStr] = useState(
    inicialUsd > 0 ? inicialUsd.toFixed(2) : ''
  );
  const [montoBsStr, setMontoBsStr] = useState(
    inicialUsd > 0 ? round2(inicialUsd * tasaActual).toFixed(2) : ''
  );
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const [pagoGuardado, setPagoGuardado] = useState<Pago | null>(null);

  const handleUsdChange = (val: string) => {
    setMontoUsdStr(val);
    setError('');
    const num = parseFloat(val);
    if (Number.isFinite(num) && num >= 0) {
      setMontoBsStr(round2(num * tasaActual).toFixed(2));
    } else if (val === '') {
      setMontoBsStr('');
    }
  };

  const handleBsChange = (val: string) => {
    setMontoBsStr(val);
    setError('');
    const num = parseFloat(val);
    if (Number.isFinite(num) && num >= 0 && tasaActual > 0) {
      setMontoUsdStr(round2(num / tasaActual).toFixed(2));
    } else if (val === '') {
      setMontoUsdStr('');
    }
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const usd = parseFloat(montoUsdStr);
    const bs = parseFloat(montoBsStr);

    if (!Number.isFinite(usd) || usd <= 0) {
      setError('Ingrese un monto válido mayor a 0');
      return;
    }

    const finalUsd = round2(usd);
    const finalBs = Number.isFinite(bs) && bs >= 0 ? round2(bs) : round2(finalUsd * tasaActual);
    const tasaEfectiva = finalUsd > 0 ? round2(finalBs / finalUsd) : tasaActual;

    const nuevoPago: Pago = {
      clienteId: cliente.id!,
      mesAnio,
      fechaPago: new Date().toISOString(),
      montoUsd: finalUsd,
      montoBs: finalBs,
      tasaAplicada: tasaEfectiva || tasaActual,
      metodoPago: metodo,
      nota: nota.trim() || undefined,
    };

    const id = await db.pagos.add(nuevoPago);
    setPagoGuardado({ ...nuevoPago, id });
  };

  const enDolares = esMetodoEnDolares(metodo);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0369A1] text-white px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold truncate">
              {pagoGuardado ? '¡Pago Registrado!' : 'Registrar Pago'}
            </h2>
            <p className="text-sm text-sky-100 truncate">
              {cliente.nombre} • {formatMesAnioLargo(mesAnio)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-white/15 shrink-0"
            aria-label="Cerrar"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {pagoGuardado ? (
          <div className="p-6 text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">
                {formatUsd(pagoGuardado.montoUsd)}
              </p>
              <p className="text-base font-bold text-slate-600">
                {formatBs(pagoGuardado.montoBs)} (Tasa: {pagoGuardado.tasaAplicada.toFixed(2)})
              </p>
            </div>
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => onPagoGuardadoGenerarRecibo(pagoGuardado, cliente)}
                className="w-full min-h-[54px] rounded-xl bg-[#0284C7] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md active:bg-[#0369A1]"
              >
                <Receipt className="h-5 w-5" />
                Generar Nota de Pago (Imagen)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white text-slate-700 font-bold text-base active:bg-slate-100"
              >
                Listo, volver
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGuardar} className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Método de Pago
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {METODOS.map((m) => {
                  const Icon = m.icon;
                  const active = metodo === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setMetodo(m.key)}
                      className={`min-h-[52px] rounded-xl border-2 px-3 py-2 flex items-center gap-2 text-left text-sm font-bold transition-colors ${
                        active
                          ? 'border-[#0284C7] bg-sky-50 text-[#0369A1]'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span className="leading-tight">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>TASA DEL DÍA: {tasaActual.toFixed(2)} Bs/$</span>
                {pendienteUsd > 0 && (
                  <span className="text-[#0284C7]">
                    Pendiente: {formatUsd(pendienteUsd)}
                  </span>
                )}
              </div>

              {enDolares ? (
                <>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Monto en Dólares ($)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={montoUsdStr}
                      onChange={(e) => handleUsdChange(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#0284C7] bg-white px-4 py-3 text-2xl font-extrabold text-slate-900 focus:outline-none"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Equivalente en Bolívares (Bs) — editable si aplica
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={montoBsStr}
                      onChange={(e) => setMontoBsStr(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-lg font-bold text-slate-800 focus:border-[#0284C7] focus:outline-none"
                      placeholder="0.00"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Monto en Bolívares (Bs)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={montoBsStr}
                      onChange={(e) => handleBsChange(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#0284C7] bg-white px-4 py-3 text-2xl font-extrabold text-slate-900 focus:outline-none"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Equivalente en Dólares ($) — editable si pagó a otra tasa
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={montoUsdStr}
                      onChange={(e) => setMontoUsdStr(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-lg font-bold text-slate-800 focus:border-[#0284C7] focus:outline-none"
                      placeholder="0.00"
                    />
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Nota (opcional)
              </label>
              <input
                type="text"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base text-slate-900 focus:border-[#0284C7] focus:outline-none"
                placeholder="Ej. Abono 1, Limpieza extra..."
              />
            </div>

            {error && (
              <p className="text-sm font-bold text-red-600">{error}</p>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[52px] rounded-xl border-2 border-slate-300 bg-white text-slate-700 font-bold text-base active:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[52px] rounded-xl bg-[#0284C7] text-white font-extrabold text-base shadow-md active:bg-[#0369A1]"
              >
                Guardar Pago
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
