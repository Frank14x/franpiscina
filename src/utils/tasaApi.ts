import { round2 } from './format';

export interface TasaExternaResult {
  tasa: number;
  fuente: string;
}

async function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

/**
 * Consulta la tasa oficial USD -> VES desde APIs públicas con CORS habilitado.
 * 1) ve.dolarapi.com (Tasa Oficial BCV)
 * 2) open.er-api.com (Respaldo internacional)
 */
export async function obtenerTasaExterna(): Promise<TasaExternaResult> {
  // Intento 1: DolarApi Venezuela (BCV Oficial)
  try {
    const res = await fetchWithTimeout('https://ve.dolarapi.com/v1/dolares/oficial');
    if (res.ok) {
      const data = (await res.json()) as { promedio?: number; nombre?: string };
      if (typeof data.promedio === 'number' && data.promedio > 0) {
        return {
          tasa: round2(data.promedio),
          fuente: 'BCV Oficial (dolarapi)',
        };
      }
    }
  } catch {
    // Continúa al respaldo
  }

  // Intento 2: ExchangeRate-API Open Access
  const res2 = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD');
  if (res2.ok) {
    const data2 = (await res2.json()) as { rates?: { VES?: number } };
    const ves = data2?.rates?.VES;
    if (typeof ves === 'number' && ves > 0) {
      return {
        tasa: round2(ves),
        fuente: 'Mercado Internacional (ER-API)',
      };
    }
  }

  throw new Error('No se pudo obtener la tasa. Verifique su conexión a internet.');
}
