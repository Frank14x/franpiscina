import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  MessageCircle,
  PlusCircle,
  TrendingUp,
  UserX,
  Zap,
} from 'lucide-react';
import { db } from '../db/database';
import type { Cliente, ClienteEstadoMes, MonedaVista } from '../types';
import { calcularKPIsMes } from '../utils/finance';
import { buildWhatsAppUrl, formatBs, formatUsd } from '../utils/format';

type FiltroInicio =
  | 'TODOS'
  | 'ROJOS'
  | 'AMARILLOS'
  | 'VERDES'
  | 'DESTAJO'
  | 'DEUDA_3M';

interface InicioViewProps {
  mesAnio: string;
  tasaActual: number;
  monedaVista: MonedaVista;
  estadosClientes: ClienteEstadoMes[];
  onAbrirPago: (estado: ClienteEstadoMes) => void;
}

export function InicioView({
  mesAnio,
  tasaActual,
  monedaVista,
  estadosClientes,
  onAbrirPago,
}: InicioViewProps) {
  const [filtro, setFiltro] = useState<FiltroInicio>('TODOS');

  const activos = useMemo(
    () => estadosClientes.filter((e) => e.cliente.estado === 'ACTIVO'),
    [estadosClientes]
  );

  const pagosMes = useMemo(
    () => activos.flatMap((e) => e.pagosMes),
    [activos]
  );

  const kpis = useMemo(
    () => calcularKPIsMes(estadosClientes, pagosMes, tasaActual),
    [estadosClientes, pagosMes, tasaActual]
  );

  const toggleMoneda = async (moneda: MonedaVista) => {
    await db.configuracion.update(1, { monedaVistaKPI: moneda });
  };

  const handleDesincorporar = async (cliente: Cliente) => {
    if (!cliente.id) return;
    await db.clientes.update(cliente.id, { estado: 'DESINCORPORADO' });
  };

  const filtrados = useMemo(() => {
    return activos.filter((e) => {
      switch (filtro) {
        case 'ROJOS':
          return e.semaforo === 'ROJO';
        case 'AMARILLOS':
          return e.semaforo === 'AMARILLO';
        case 'VERDES':
          return e.semaforo === 'VERDE' || e.semaforo === 'DESTAJO_PAGADO';
        case 'DESTAJO':
          return e.cliente.tipoCobro === 'DESTAJO';
        case 'DEUDA_3M':
          return e.candidatoDesincorporar;
        default:
          return true;
      }
    });
  }, [activos, filtro]);

  const progresoPct =
    kpis.totalMensualesActivos > 0
      ? Math.round((kpis.pagaronCount / kpis.totalMensualesActivos) * 100)
      : 0;

  const isUsd = monedaVista === 'USD';

  const FILTROS: { key: FiltroInicio; label: string }[] = [
    { key: 'TODOS', label: `Todos (${activos.length})` },
    { key: 'ROJOS', label: '🔴 No Pagados' },
    { key: 'AMARILLOS', label: '🟡 Parciales' },
    { key: 'VERDES', label: '🟢 Completos' },
    { key: 'DESTAJO', label: '⚡ A Destajo' },
    { key: 'DEUDA_3M', label: '⚠️ Deuda 3m' },
  ];

  return (
    <div className="space-y-4">
      {/* Switch Moneda KPIs */}
      <div className="bg-white rounded-2xl p-1.5 border border-slate-200 shadow-sm grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => toggleMoneda('USD')}
          className={`min-h-[44px] rounded-xl text-sm font-extrabold transition-colors ${
            isUsd
              ? 'bg-[#0284C7] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          $ Dólares
        </button>
        <button
          type="button"
          onClick={() => toggleMoneda('VES')}
          className={`min-h-[44px] rounded-xl text-sm font-extrabold transition-colors ${
            !isUsd
              ? 'bg-[#0284C7] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Bs Bolívares
        </button>
      </div>

      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-2 gap-3">
        {/* 1. Recaudado */}
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#0369A1]">
            <TrendingUp className="h-4 w-4" />
            <span>Recaudado</span>
          </div>
          <div className="mt-1.5 text-xl font-black text-slate-900 leading-tight">
            {isUsd ? formatUsd(kpis.recaudadoUsd) : formatBs(kpis.recaudadoBs)}
          </div>
          <div className="text-xs font-bold text-slate-500 mt-0.5">
            {isUsd ? formatBs(kpis.recaudadoBs) : formatUsd(kpis.recaudadoUsd)}
          </div>
          <div className="mt-2 pt-1.5 border-t border-slate-100 text-[11px] font-semibold text-slate-600 leading-snug">
            <div>$/USDT: {formatUsd(kpis.recaudadoUsdMetodos)}</div>
            <div>En Bs: {formatBs(kpis.recaudadoBsMetodosEnBs)}</div>
          </div>
        </div>

        {/* 2. Por Cobrar */}
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-700">
            <DollarSign className="h-4 w-4" />
            <span>Por Cobrar</span>
          </div>
          <div className="mt-1.5 text-xl font-black text-slate-900 leading-tight">
            {isUsd ? formatUsd(kpis.porCobrarUsd) : formatBs(kpis.porCobrarBs)}
          </div>
          <div className="text-xs font-bold text-slate-500 mt-0.5">
            {isUsd ? formatBs(kpis.porCobrarBs) : formatUsd(kpis.porCobrarUsd)}
          </div>
          <div className="mt-2 pt-1.5 border-t border-slate-100 text-[11px] font-semibold text-slate-500">
            Mes + deuda (máx. 3m)
          </div>
        </div>

        {/* 3. Progreso */}
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>Cobranza</span>
          </div>
          <div className="mt-1.5 text-xl font-black text-slate-900">
            {kpis.pagaronCount} / {kpis.totalMensualesActivos}
          </div>
          <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${progresoPct}%` }}
            />
          </div>
          <div className="text-[11px] font-bold text-slate-500 mt-1">
            {progresoPct}% completado
          </div>
        </div>

        {/* 4. Morosos */}
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-red-700">
            <AlertTriangle className="h-4 w-4" />
            <span>En Riesgo</span>
          </div>
          <div className="mt-1.5 text-xl font-black text-red-600">
            {kpis.morososCount}
          </div>
          <div className="text-xs font-semibold text-slate-600 mt-1 leading-tight">
            Vencidos o con 2-3 meses de deuda
          </div>
        </div>
      </div>

      {/* Filtros Rápidos */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTROS.map((f) => {
          const active = filtro === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFiltro(f.key)}
              className={`shrink-0 min-h-[42px] rounded-full px-4 text-sm font-bold border transition-colors ${
                active
                  ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Lista de Clientes */}
      <div className="space-y-3">
        {filtrados.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-500 font-semibold">
            No hay clientes en esta categoría.
          </div>
        ) : (
          filtrados.map((item) => (
            <ClienteCobroCard
              key={item.cliente.id}
              item={item}
              mesAnio={mesAnio}
              tasaActual={tasaActual}
              onAbrirPago={() => onAbrirPago(item)}
              onDesincorporar={() => handleDesincorporar(item.cliente)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function ClienteCobroCard({
  item,
  mesAnio,
  tasaActual,
  onAbrirPago,
  onDesincorporar,
}: {
  item: ClienteEstadoMes;
  mesAnio: string;
  tasaActual: number;
  onAbrirPago: () => void;
  onDesincorporar: () => void;
}) {
  const { cliente, semaforo, abonadoMesUsd, pendienteMesUsd, deudaAcumuladaUsd, vencido, candidatoDesincorporar } = item;

  const badgeConfig = (() => {
    switch (semaforo) {
      case 'VERDE':
        return {
          bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          dot: 'bg-emerald-500',
          text: 'Completo',
        };
      case 'AMARILLO':
        return {
          bg: 'bg-amber-100 text-amber-900 border-amber-300',
          dot: 'bg-amber-500',
          text: 'Abono Parcial',
        };
      case 'ROJO':
        return {
          bg: 'bg-red-100 text-red-800 border-red-300',
          dot: 'bg-red-600',
          text: vencido ? 'Vencido' : 'No Pagado',
        };
      case 'DESTAJO_PAGADO':
        return {
          bg: 'bg-sky-100 text-[#0369A1] border-sky-300',
          dot: 'bg-[#0284C7]',
          text: 'A destajo • Pagado',
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          dot: 'bg-slate-400',
          text: 'A destajo / Por día',
        };
    }
  })();

  const deudaTotalMostrar =
    cliente.tipoCobro === 'MENSUAL' ? deudaAcumuladaUsd : 0;
  const debeDinero = cliente.tipoCobro === 'MENSUAL' && deudaTotalMostrar > 0;

  return (
    <div className="rounded-2xl bg-white border-2 border-slate-200 p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
            {cliente.nombre}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600">
            {cliente.tipoCobro === 'MENSUAL' ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
                <Clock className="h-3.5 w-3.5 text-[#0284C7]" />
                Día {cliente.diaCobro}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 text-[#0369A1] px-2 py-0.5">
                <Zap className="h-3.5 w-3.5" />
                Destajo
              </span>
            )}
            {cliente.tipoCobro === 'MENSUAL' && (
              <span>Tarifa: {formatUsd(cliente.tarifaUsd)}</span>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold ${badgeConfig.bg}`}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${badgeConfig.dot}`} />
          {badgeConfig.text}
        </span>
      </div>

      {/* Montos */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-sm">
        <div>
          <div className="text-[11px] font-bold uppercase text-slate-500">
            Abonado este mes
          </div>
          <div className="font-extrabold text-slate-900">
            {formatUsd(abonadoMesUsd)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase text-slate-500">
            {cliente.tipoCobro === 'MENSUAL' ? 'Pendiente mes' : 'Modalidad'}
          </div>
          <div
            className={`font-extrabold ${
              pendienteMesUsd > 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {cliente.tipoCobro === 'MENSUAL'
              ? formatUsd(pendienteMesUsd)
              : 'Pago libre'}
          </div>
        </div>
      </div>

      {/* Deuda acumulada si supera el mes */}
      {deudaAcumuladaUsd > pendienteMesUsd && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-900">
          Deuda acumulada (hasta 3 meses): {formatUsd(deudaAcumuladaUsd)} (
          {formatBs(deudaAcumuladaUsd * tasaActual)})
        </div>
      )}

      {/* Alerta 3 meses sin pago */}
      {candidatoDesincorporar && (
        <div className="rounded-xl bg-red-50 border-2 border-red-300 p-3 space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-red-800">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
            <span>3 meses sin pago - Candidato a desincorporar</span>
          </div>
          <button
            type="button"
            onClick={onDesincorporar}
            className="w-full min-h-[44px] rounded-xl bg-red-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:bg-red-700"
          >
            <UserX className="h-4 w-4" />
            Desincorporar Cliente
          </button>
        </div>
      )}

      {/* Acciones rápidas */}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onAbrirPago}
          className="flex-1 min-h-[48px] rounded-xl bg-[#0284C7] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:bg-[#0369A1]"
        >
          <PlusCircle className="h-5 w-5" />
          Registrar Pago
        </button>

        {debeDinero && (
          <a
            href={buildWhatsAppUrl(
              cliente.telefono,
              cliente.nombre,
              mesAnio,
              deudaTotalMostrar,
              tasaActual
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] rounded-xl bg-emerald-600 text-white font-extrabold text-sm px-4 flex items-center justify-center gap-1.5 shadow-sm active:bg-emerald-700"
          >
            <MessageCircle className="h-5 w-5" />
            Cobrar
          </a>
        )}
      </div>
    </div>
  );
}
