import type { Cliente, ClienteEstadoMes, Pago } from '../types';
import { getCurrentMesAnio, round2, shiftMesAnio } from './format';

export interface ResumenKPIs {
  recaudadoUsd: number;
  recaudadoBs: number;
  recaudadoUsdMetodos: number;
  recaudadoBsMetodosEnUsd: number;
  recaudadoBsMetodosEnBs: number;
  porCobrarUsd: number;
  porCobrarBs: number;
  pagaronCount: number;
  totalMensualesActivos: number;
  morososCount: number;
}

export function calcularEstadoClienteMes(
  cliente: Cliente,
  mesAnio: string,
  pagosCliente: Pago[],
  today: Date = new Date()
): ClienteEstadoMes {
  const pagosMes = pagosCliente.filter((p) => p.mesAnio === mesAnio);
  const abonadoMesUsd = round2(pagosMes.reduce((acc, p) => acc + p.montoUsd, 0));
  const abonadoMesBs = round2(pagosMes.reduce((acc, p) => acc + p.montoBs, 0));

  if (cliente.estado !== 'ACTIVO') {
    return {
      cliente,
      semaforo: 'INACTIVO',
      abonadoMesUsd,
      abonadoMesBs,
      pendienteMesUsd: 0,
      vencido: false,
      deudaAcumuladaUsd: 0,
      mesesSinPago: 0,
      mesesConDeuda: 0,
      candidatoDesincorporar: false,
      pagosMes,
    };
  }

  if (cliente.tipoCobro === 'DESTAJO') {
    return {
      cliente,
      semaforo: abonadoMesUsd > 0 ? 'DESTAJO_PAGADO' : 'DESTAJO_NEUTRAL',
      abonadoMesUsd,
      abonadoMesBs,
      pendienteMesUsd: 0,
      vencido: false,
      deudaAcumuladaUsd: 0,
      mesesSinPago: 0,
      mesesConDeuda: 0,
      candidatoDesincorporar: false,
      pagosMes,
    };
  }

  // MENSUAL & ACTIVO
  const tarifa = cliente.tarifaUsd || 0;
  const pendienteMesUsd = round2(Math.max(0, tarifa - abonadoMesUsd));

  let semaforo: ClienteEstadoMes['semaforo'] = 'ROJO';
  if (abonadoMesUsd >= tarifa) {
    semaforo = 'VERDE';
  } else if (abonadoMesUsd > 0) {
    semaforo = 'AMARILLO';
  }

  // Vencido si no está completo y ya pasó su día de cobro (o el mes seleccionado es pasado)
  const currentMesAnio = getCurrentMesAnio();
  const diaCobro = cliente.diaCobro ?? 30;
  const diaActual = today.getDate();
  const mesPasado = mesAnio < currentMesAnio;
  const mismoMesVencido = mesAnio === currentMesAnio && diaActual > diaCobro;
  const vencido = semaforo !== 'VERDE' && (mesPasado || mismoMesVencido);

  // Control de deudas acumuladas (máximo 3 meses: mes seleccionado + 2 anteriores, sin contar meses < fechaCreacion)
  const creacionMesAnio = cliente.fechaCreacion.slice(0, 7);
  const ventanaMeses = [
    mesAnio,
    shiftMesAnio(mesAnio, -1),
    shiftMesAnio(mesAnio, -2),
  ].filter((m) => m >= creacionMesAnio);

  let deudaAcumuladaUsd = 0;
  let mesesSinPago = 0;
  let mesesConDeuda = 0;

  for (const m of ventanaMeses) {
    const abonadoM = round2(
      pagosCliente
        .filter((p) => p.mesAnio === m)
        .reduce((acc, p) => acc + p.montoUsd, 0)
    );
    const pendienteM = round2(Math.max(0, tarifa - abonadoM));
    if (pendienteM > 0) {
      deudaAcumuladaUsd = round2(deudaAcumuladaUsd + pendienteM);
      mesesConDeuda += 1;
    }
    if (abonadoM === 0 && tarifa > 0) {
      mesesSinPago += 1;
    }
  }

  const maxTope = round2(tarifa * 3);
  if (tarifa > 0 && deudaAcumuladaUsd > maxTope) {
    deudaAcumuladaUsd = maxTope;
  }

  const candidatoDesincorporar =
    tarifa > 0 && (mesesSinPago >= 3 || deudaAcumuladaUsd >= maxTope);

  return {
    cliente,
    semaforo,
    abonadoMesUsd,
    abonadoMesBs,
    pendienteMesUsd,
    vencido,
    deudaAcumuladaUsd,
    mesesSinPago,
    mesesConDeuda,
    candidatoDesincorporar,
    pagosMes,
  };
}

export function calcularKPIsMes(
  estadosClientes: ClienteEstadoMes[],
  pagosMes: Pago[],
  tasaActual: number
): ResumenKPIs {
  let recaudadoUsd = 0;
  let recaudadoBs = 0;
  let recaudadoUsdMetodos = 0;
  let recaudadoBsMetodosEnUsd = 0;
  let recaudadoBsMetodosEnBs = 0;

  for (const p of pagosMes) {
    recaudadoUsd = round2(recaudadoUsd + p.montoUsd);
    recaudadoBs = round2(recaudadoBs + p.montoBs);
    if (p.metodoPago === 'EFECTIVO_USD' || p.metodoPago === 'USDT') {
      recaudadoUsdMetodos = round2(recaudadoUsdMetodos + p.montoUsd);
    } else {
      recaudadoBsMetodosEnUsd = round2(recaudadoBsMetodosEnUsd + p.montoUsd);
      recaudadoBsMetodosEnBs = round2(recaudadoBsMetodosEnBs + p.montoBs);
    }
  }

  const mensualesActivos = estadosClientes.filter(
    (e) => e.cliente.estado === 'ACTIVO' && e.cliente.tipoCobro === 'MENSUAL'
  );

  const porCobrarUsd = round2(
    mensualesActivos.reduce((acc, e) => acc + e.deudaAcumuladaUsd, 0)
  );
  const porCobrarBs = round2(porCobrarUsd * tasaActual);

  const pagaronCount = mensualesActivos.filter((e) => e.semaforo === 'VERDE').length;
  const totalMensualesActivos = mensualesActivos.length;

  const morososCount = mensualesActivos.filter(
    (e) => e.vencido || e.mesesConDeuda >= 2 || e.candidatoDesincorporar
  ).length;

  return {
    recaudadoUsd,
    recaudadoBs,
    recaudadoUsdMetodos,
    recaudadoBsMetodosEnUsd,
    recaudadoBsMetodosEnBs,
    porCobrarUsd,
    porCobrarBs,
    pagaronCount,
    totalMensualesActivos,
    morososCount,
  };
}
