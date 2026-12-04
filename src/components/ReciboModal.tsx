import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { X, Download, Share2, Loader2 } from 'lucide-react';
import type { Cliente, Pago } from '../types';
import {
  formatBs,
  formatFechaHora,
  formatMesAnioLargo,
  formatUsd,
  labelMetodoPago,
} from '../utils/format';

interface ReciboModalProps {
  pago: Pago;
  cliente: Cliente;
  saldoRestanteMesUsd: number;
  onClose: () => void;
}

export function ReciboModal({
  pago,
  cliente,
  saldoRestanteMesUsd,
  onClose,
}: ReciboModalProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [generando, setGenerando] = useState(false);

  const renderCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!receiptRef.current) return null;
    return html2canvas(receiptRef.current, {
      scale: 2,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false,
    });
  };

  const handleDescargar = async () => {
    try {
      setGenerando(true);
      const canvas = await renderCanvas();
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `recibo-${cliente.nombre.replace(/\s+/g, '-').toLowerCase()}-${pago.mesAnio}.png`;
      a.click();
    } finally {
      setGenerando(false);
    }
  };

  const handleCompartir = async () => {
    try {
      setGenerando(true);
      const canvas = await renderCanvas();
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (!blob) return;

      const file = new File(
        [blob],
        `recibo-${cliente.nombre.replace(/\s+/g, '-').toLowerCase()}.png`,
        { type: 'image/png' }
      );

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Comprobante de Pago - Control de Piscinas',
          text: `Comprobante de pago de ${cliente.nombre} (${formatMesAnioLargo(pago.mesAnio)})`,
          files: [file],
        });
      } else {
        await handleDescargar();
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        await handleDescargar();
      }
    } finally {
      setGenerando(false);
    }
  };

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between bg-[#0369A1] text-white px-4 py-3">
          <h2 className="text-base font-extrabold">Vista Previa del Comprobante</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-white/15"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 bg-slate-100">
          {/* Pure inline hex styles so html2canvas never encounters oklch() */}
          <div
            ref={receiptRef}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '16px',
              overflow: 'hidden',
              border: '2px solid #BAE6FD',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            <div
              style={{
                backgroundColor: '#1872B3',
                color: '#FFFFFF',
                padding: '18px 18px 16px',
                textAlign: 'center',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '6px' }}>
                <svg width="46" height="46" viewBox="0 0 100 100">
                  <g transform="translate(50 50)" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="0" cy="0" r="45" strokeWidth="5" />
                    <circle cx="0" cy="0" r="37" strokeWidth="3.5" />
                    <line x1="0" y1="-37" x2="0" y2="37" strokeWidth="3.5" />
                    <line x1="0" y1="0" x2="37" y2="0" strokeWidth="3.5" />
                    <line x1="6" y1="-31" x2="17" y2="-36" strokeWidth="3" />
                    <line x1="4" y1="-20" x2="25" y2="-32" strokeWidth="3" />
                    <line x1="4" y1="-9" x2="32" y2="-25" strokeWidth="3" />
                    <line x1="8" y1="-2" x2="35" y2="-16" strokeWidth="3" />
                    <line x1="21" y1="-2" x2="36" y2="-9" strokeWidth="3" />
                    <path d="M 4 11 Q 10 5 16 11 T 29 11 T 36 9" strokeWidth="3.5" />
                    <path d="M 4 22 Q 10 16 16 22 T 29 22 T 34 20" strokeWidth="3.5" />
                    <path d="M -10 -24 C -20 -24 -24 -17 -20 -11 C -17 -7 -23 -4 -22 0 C -21 3 -16 4 -16 10 C -16 16 -22 22 -15 27 C -10 30 -6 26 -9 22 C -10 20 -13 20 -13 22" strokeWidth="3.5" />
                    <path d="M -10 -24 C -5 -22 -4 -12 -9 -4 C -12 1 -9 8 -11 15" strokeWidth="3.5" />
                    <line x1="-24" y1="-15" x2="-18" y2="-15" strokeWidth="3.2" />
                  </g>
                </svg>
              </div>
              <div style={{ fontSize: '18px', fontWeight: 900, letterSpacing: '0.06em' }}>
                FRAN GUTIERREZ
              </div>
              <div
                style={{
                  width: '160px',
                  height: '2px',
                  backgroundColor: '#FFFFFF',
                  margin: '4px auto',
                }}
              />
              <div style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.14em' }}>
                PISCINAS
              </div>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#E0F2FE',
                  marginTop: '8px',
                }}
              >
                Comprobante de Pago
              </div>
            </div>

            <div style={{ padding: '18px' }}>
              <div
                style={{
                  backgroundColor: '#F0F9FF',
                  border: '1px solid #BAE6FD',
                  borderRadius: '12px',
                  padding: '14px',
                  textAlign: 'center',
                  marginBottom: '16px',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#0369A1' }}>
                  MONTO PAGADO
                </div>
                <div
                  style={{
                    fontSize: '30px',
                    fontWeight: 900,
                    color: '#0F172A',
                    lineHeight: 1.15,
                    marginTop: '4px',
                  }}
                >
                  {formatUsd(pago.montoUsd)}
                </div>
                <div
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    color: '#0369A1',
                    marginTop: '4px',
                  }}
                >
                  {formatBs(pago.montoBs)}
                </div>
              </div>

              <div style={{ fontSize: '14px', lineHeight: 1.5 }}>
                <Row label="Cliente" value={cliente.nombre} bold />
                <Row label="Mes cubierto" value={formatMesAnioLargo(pago.mesAnio)} />
                <Row label="Fecha de pago" value={formatFechaHora(pago.fechaPago)} />
                <Row label="Método" value={labelMetodoPago(pago.metodoPago)} />
                <Row
                  label="Tasa aplicada"
                  value={`${pago.tasaAplicada.toFixed(2)} Bs/$`}
                />
                {cliente.tipoCobro === 'MENSUAL' && (
                  <Row
                    label="Saldo restante del mes"
                    value={
                      saldoRestanteMesUsd <= 0
                        ? '$0.00 (Mes Completo)'
                        : formatUsd(saldoRestanteMesUsd)
                    }
                    highlight={saldoRestanteMesUsd <= 0 ? '#059669' : '#D97706'}
                  />
                )}
                {pago.nota && <Row label="Nota" value={pago.nota} />}
              </div>

              <div
                style={{
                  marginTop: '16px',
                  paddingTop: '12px',
                  borderTop: '1px dashed #CBD5E1',
                  textAlign: 'center',
                  fontSize: '12px',
                  color: '#64748B',
                  fontWeight: 600,
                }}
              >
                ¡Gracias por su pago y confianza!
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-white border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {canShareFiles && (
            <button
              type="button"
              disabled={generando}
              onClick={handleCompartir}
              className="min-h-[52px] rounded-xl bg-[#0284C7] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md active:bg-[#0369A1] disabled:opacity-60"
            >
              {generando ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Share2 className="h-5 w-5" />
              )}
              Compartir Imagen
            </button>
          )}
          <button
            type="button"
            disabled={generando}
            onClick={handleDescargar}
            className={`min-h-[52px] rounded-xl font-extrabold text-base flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 ${
              canShareFiles
                ? 'border-2 border-[#0284C7] bg-sky-50 text-[#0369A1]'
                : 'bg-[#0284C7] text-white shadow-md'
            }`}
          >
            {generando ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Download className="h-5 w-5" />
            )}
            Descargar PNG
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold,
  highlight,
}: {
  label: string;
  value: string;
  bold?: boolean;
  highlight?: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: '12px',
        padding: '6px 0',
        borderBottom: '1px solid #F1F5F9',
      }}
    >
      <span style={{ color: '#475569', fontWeight: 600, flexShrink: 0 }}>
        {label}:
      </span>
      <span
        style={{
          color: highlight ?? '#0F172A',
          fontWeight: bold || highlight ? 800 : 600,
          textAlign: 'right',
        }}
      >
        {value}
      </span>
    </div>
  );
}
