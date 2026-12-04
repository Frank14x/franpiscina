import { ChevronLeft, ChevronRight, Edit3 } from 'lucide-react';
import { formatMesAnioCorto } from '../utils/format';
import { BrandLogo } from './BrandLogo';

interface HeaderBarProps {
  mesAnio: string;
  onChangeMes: (delta: number) => void;
  tasaActual: number;
  onOpenTasaModal: () => void;
}

export function HeaderBar({
  mesAnio,
  onChangeMes,
  tasaActual,
  onOpenTasaModal,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#1872B3] text-white shadow-md">
      <div className="mx-auto max-w-lg px-3 py-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#135D94] border border-white/20 shadow-inner">
              <BrandLogo size={32} className="text-white" />
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="text-sm font-black tracking-wide uppercase truncate">
                Fran Gutierrez
              </h1>
              <p className="text-[11px] font-bold tracking-widest text-sky-100 uppercase">
                Piscinas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTasaModal}
            className="flex items-center gap-1.5 rounded-full bg-white text-[#1872B3] px-3 py-1.5 text-sm font-extrabold shadow-sm active:scale-95 transition-transform shrink-0"
            aria-label="Actualizar tasa del día"
          >
            <span>Tasa: {tasaActual.toFixed(2)} Bs/$</span>
            <Edit3 className="h-3.5 w-3.5 text-[#1872B3]" />
          </button>
        </div>

        <div className="flex items-center justify-between bg-[#135D94] rounded-xl px-2 py-1">
          <button
            type="button"
            onClick={() => onChangeMes(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20 transition-colors"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <span className="text-base font-bold tracking-wide uppercase">
            {formatMesAnioCorto(mesAnio)}
          </span>

          <button
            type="button"
            onClick={() => onChangeMes(1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20 transition-colors"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      </div>
    </header>
  );
}
