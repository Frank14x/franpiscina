import { useMemo, useState } from 'react';
import { Plus, Search, ChevronRight, Phone } from 'lucide-react';
import type { Cliente, EstadoCliente } from '../types';
import { formatUsd } from '../utils/format';

type FiltroEstado = 'ACTIVO' | 'INACTIVO' | 'DESINCORPORADO' | 'TODOS';

interface ClientesViewProps {
  clientes: Cliente[];
  onNuevoCliente: () => void;
  onEditarCliente: (cliente: Cliente) => void;
}

export function ClientesView({
  clientes,
  onNuevoCliente,
  onEditarCliente,
}: ClientesViewProps) {
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('ACTIVO');

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return clientes
      .filter((c) => {
        if (filtroEstado !== 'TODOS' && c.estado !== filtroEstado) return false;
        if (q && !c.nombre.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [clientes, busqueda, filtroEstado]);

  const TABS: { key: FiltroEstado; label: string }[] = [
    { key: 'ACTIVO', label: 'Activos' },
    { key: 'INACTIVO', label: 'Inactivos' },
    { key: 'DESINCORPORADO', label: 'Desincorp.' },
    { key: 'TODOS', label: 'Todos' },
  ];

  const badgeEstado = (estado: EstadoCliente) => {
    switch (estado) {
      case 'ACTIVO':
        return 'bg-emerald-100 text-emerald-800';
      case 'INACTIVO':
        return 'bg-slate-200 text-slate-700';
      case 'DESINCORPORADO':
        return 'bg-red-100 text-red-800';
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onNuevoCliente}
        className="w-full min-h-[54px] rounded-2xl bg-[#0284C7] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md active:bg-[#0369A1]"
      >
        <Plus className="h-6 w-6" />
        Nuevo Cliente
      </button>

      {/* Buscador */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar cliente por nombre..."
          className="w-full rounded-2xl border-2 border-slate-200 bg-white pl-11 pr-4 py-3 text-base font-medium text-slate-900 focus:border-[#0284C7] focus:outline-none"
        />
      </div>

      {/* Filtros de Estado */}
      <div className="grid grid-cols-4 gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200">
        {TABS.map((t) => {
          const active = filtroEstado === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setFiltroEstado(t.key)}
              className={`min-h-[40px] rounded-xl text-xs font-extrabold transition-colors ${
                active
                  ? 'bg-[#0369A1] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Lista */}
      <div className="space-y-2.5">
        {filtrados.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-500 font-semibold">
            No se encontraron clientes.
          </div>
        ) : (
          filtrados.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onEditarCliente(c)}
              className="w-full text-left rounded-2xl bg-white border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-3 active:bg-sky-50 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-extrabold text-slate-900 truncate">
                    {c.nombre}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${badgeEstado(
                      c.estado
                    )}`}
                  >
                    {c.estado}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-600 flex items-center gap-3 flex-wrap">
                  <span>
                    {c.tipoCobro === 'MENSUAL'
                      ? `Mensual • Día ${c.diaCobro} • ${formatUsd(c.tarifaUsd)}`
                      : 'A destajo / Por día'}
                  </span>
                  {c.telefono && (
                    <span className="inline-flex items-center gap-1 text-[#0284C7]">
                      <Phone className="h-3 w-3" />
                      {c.telefono}
                    </span>
                  )}
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}
