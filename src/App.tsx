import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/database';
import { ensureInitialData } from './db/seed';
import type { Cliente, ClienteEstadoMes, Pago } from './types';
import { calcularEstadoClienteMes } from './utils/finance';
import { getCurrentMesAnio, round2, shiftMesAnio } from './utils/format';
import { obtenerTasaExterna } from './utils/tasaApi';
import { HeaderBar } from './components/HeaderBar';
import { BottomNav, type TabKey } from './components/BottomNav';
import { TasaModal } from './components/TasaModal';
import { PagoModal } from './components/PagoModal';
import { ReciboModal } from './components/ReciboModal';
import { ClienteModal } from './components/ClienteModal';
import { InicioView } from './views/InicioView';
import { ClientesView } from './views/ClientesView';
import { HistorialView } from './views/HistorialView';

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('inicio');
  const [mesAnio, setMesAnio] = useState<string>(getCurrentMesAnio);

  // Modals state
  const [showTasaModal, setShowTasaModal] = useState(false);
  const [pagoTarget, setPagoTarget] = useState<ClienteEstadoMes | null>(null);
  const [clienteModalState, setClienteModalState] = useState<{
    open: boolean;
    cliente?: Cliente;
  }>({ open: false });
  const [reciboState, setReciboState] = useState<{
    pago: Pago;
    cliente: Cliente;
  } | null>(null);

  useEffect(() => {
    ensureInitialData().then(() => {
      setReady(true);
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        obtenerTasaExterna()
          .then((res) =>
            db.configuracion.update(1, {
              tasaActual: res.tasa,
              ultimaActualizacionTasa: new Date().toISOString(),
            })
          )
          .catch(() => {
            // Si falla o está offline, conserva la última tasa local
          });
      }
    });
  }, []);

  const configuracion = useLiveQuery(() => db.configuracion.get(1), []);
  const clientes = useLiveQuery(() => db.clientes.toArray(), []) ?? [];
  const pagos = useLiveQuery(() => db.pagos.toArray(), []) ?? [];

  const tasaActual = configuracion?.tasaActual ?? 25;
  const monedaVista = configuracion?.monedaVistaKPI ?? 'USD';

  const pagosPorCliente = useMemo(() => {
    const map = new Map<number, Pago[]>();
    for (const p of pagos) {
      const list = map.get(p.clienteId) ?? [];
      list.push(p);
      map.set(p.clienteId, list);
    }
    return map;
  }, [pagos]);

  const estadosClientesMes = useMemo(() => {
    return clientes.map((c) =>
      calcularEstadoClienteMes(
        c,
        mesAnio,
        c.id !== undefined ? pagosPorCliente.get(c.id) ?? [] : []
      )
    );
  }, [clientes, mesAnio, pagosPorCliente]);

  const saldoRestanteRecibo = useMemo(() => {
    if (!reciboState) return 0;
    const { pago, cliente } = reciboState;
    if (cliente.tipoCobro !== 'MENSUAL') return 0;
    const pagosDelMes = (
      cliente.id !== undefined ? pagosPorCliente.get(cliente.id) ?? [] : []
    ).filter((p) => p.mesAnio === pago.mesAnio);
    const totalAbonado = pagosDelMes.reduce((acc, p) => acc + p.montoUsd, 0);
    return round2(Math.max(0, cliente.tarifaUsd - totalAbonado));
  }, [reciboState, pagosPorCliente]);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-[#0369A1] p-6">
        <div className="h-12 w-12 rounded-full border-4 border-[#0284C7] border-t-transparent animate-spin mb-4" />
        <p className="text-lg font-extrabold">Cargando Control de Piscinas...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-24">
      <HeaderBar
        mesAnio={mesAnio}
        onChangeMes={(delta) => setMesAnio((m) => shiftMesAnio(m, delta))}
        tasaActual={tasaActual}
        onOpenTasaModal={() => setShowTasaModal(true)}
      />

      <main className="mx-auto max-w-lg px-3 py-4">
        {activeTab === 'inicio' && (
          <InicioView
            mesAnio={mesAnio}
            tasaActual={tasaActual}
            monedaVista={monedaVista}
            estadosClientes={estadosClientesMes}
            onAbrirPago={(estado) => setPagoTarget(estado)}
          />
        )}

        {activeTab === 'clientes' && (
          <ClientesView
            clientes={clientes}
            onNuevoCliente={() => setClienteModalState({ open: true })}
            onEditarCliente={(cliente) =>
              setClienteModalState({ open: true, cliente })
            }
          />
        )}

        {activeTab === 'historial' && (
          <HistorialView
            mesAnio={mesAnio}
            configuracion={configuracion}
            clientes={clientes}
            pagos={pagos}
            estadosClientesMes={estadosClientesMes}
            onVerRecibo={(pago, cliente) => setReciboState({ pago, cliente })}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {showTasaModal && (
        <TasaModal
          tasaActual={tasaActual}
          ultimaActualizacion={configuracion?.ultimaActualizacionTasa}
          onClose={() => setShowTasaModal(false)}
        />
      )}

      {pagoTarget && (
        <PagoModal
          cliente={pagoTarget.cliente}
          mesAnio={mesAnio}
          pendienteUsd={pagoTarget.pendienteMesUsd}
          tasaActual={tasaActual}
          onClose={() => setPagoTarget(null)}
          onPagoGuardadoGenerarRecibo={(pago, cliente) => {
            setPagoTarget(null);
            setReciboState({ pago, cliente });
          }}
        />
      )}

      {clienteModalState.open && (
        <ClienteModal
          cliente={clienteModalState.cliente}
          pagosCliente={
            clienteModalState.cliente?.id !== undefined
              ? pagosPorCliente.get(clienteModalState.cliente.id) ?? []
              : []
          }
          onClose={() => setClienteModalState({ open: false })}
          onVerRecibo={(pago, cliente) => {
            setClienteModalState({ open: false });
            setReciboState({ pago, cliente });
          }}
        />
      )}

      {reciboState && (
        <ReciboModal
          pago={reciboState.pago}
          cliente={reciboState.cliente}
          saldoRestanteMesUsd={saldoRestanteRecibo}
          onClose={() => setReciboState(null)}
        />
      )}
    </div>
  );
}
