import { useState } from 'react';
import { X, Check, DollarSign, RefreshCw, Loader2 } from 'lucide-react';
import { db } from '../db/database';
import { obtenerTasaExterna } from '../utils/tasaApi';

interface TasaModalProps {
  tasaActual: number;
  ultimaActualizacion?: string;
  onClose: () => void;
}

export function TasaModal({
  tasaActual,
  ultimaActualizacion,
  onClose,
}: TasaModalProps) {
  const [valor, setValor] = useState(tasaActual.toString());
  const [error, setError] = useState('');
  const [infoApi, setInfoApi] = useState('');
  const [sincronizando, setSincronizando] = useState(false);

  const handleSyncExterna = async () => {
    try {
      setSincronizando(true);
      setError('');
      setInfoApi('');
      const res = await obtenerTasaExterna();
      setValor(res.tasa.toFixed(2));
      await db.configuracion.update(1, {
        tasaActual: res.tasa,
        ultimaActualizacionTasa: new Date().toISOString(),
      });
      setInfoApi(`Actualizada (${res.fuente}): ${res.tasa.toFixed(2)} Bs/$`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sin conexión para consultar la tasa.'
      );
    } finally {
      setSincronizando(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(valor.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) {
      setError('Ingrese una tasa válida mayor a 0');
      return;
    }
    await db.configuracion.update(1, {
      tasaActual: num,
      ultimaActualizacionTasa: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between bg-[#1872B3] text-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <h2 className="text-lg font-bold">Tasa del Día</h2>
          </div>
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
          <button
            type="button"
            disabled={sincronizando}
            onClick={handleSyncExterna}
            className="w-full min-h-[48px] rounded-xl bg-sky-50 border-2 border-[#1872B3] text-[#1872B3] font-extrabold text-sm flex items-center justify-center gap-2 active:bg-sky-100 disabled:opacity-60"
          >
            {sincronizando ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <RefreshCw className="h-5 w-5" />
            )}
            {sincronizando
              ? 'Consultando tasa oficial...'
              : 'Sincronizar Tasa Oficial (Internet)'}
          </button>

          {infoApi && (
            <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 text-center">
              {infoApi}
            </p>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Valor de 1 Dólar ($) en Bolívares (Bs)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              value={valor}
              onChange={(e) => {
                setValor(e.target.value);
                setError('');
                setInfoApi('');
              }}
              className="w-full rounded-xl border-2 border-slate-300 px-4 py-3.5 text-2xl font-extrabold text-slate-900 text-center focus:border-[#1872B3] focus:outline-none"
              placeholder="Ej. 25.00"
            />
            {ultimaActualizacion && (
              <p className="mt-1.5 text-[11px] font-semibold text-slate-500 text-center">
                Última actualización:{' '}
                {new Date(ultimaActualizacion).toLocaleString('es-VE', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            )}
            {error && (
              <p className="mt-1.5 text-sm font-semibold text-red-600 text-center">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-xl border-2 border-slate-300 bg-white text-slate-700 font-bold text-base active:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[50px] rounded-xl bg-[#1872B3] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md active:bg-[#135D94]"
            >
              <Check className="h-5 w-5" />
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
