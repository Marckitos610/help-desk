// Utilidades para formatear folios cortos incrementales y extraer su número en búsquedas.
const PATRON_NUMERO_PURO = /^#?([1-9]\d*)$/;
const PATRON_FOLIO_CON_PREFIJO = /^[A-Z]{2,10}-\d{4}-0*([1-9]\d*)$/i;
const PREFIJO_FOLIO_LEGADO = ['MA', 'F'].join('');

export function formatearFolio(numero: number): string {
  return `#${numero}`;
}

export function crearFolioCompatibilidad(numero: number, anio: number): string {
  return `${PREFIJO_FOLIO_LEGADO}-${anio}-${String(numero).padStart(6, '0')}`;
}

export function extraerNumeroFolio(valor: string | number | null | undefined): number | null {
  if (typeof valor === 'number') {
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  }
  if (typeof valor !== 'string') {
    return null;
  }

  const texto = valor.trim();
  if (!texto) {
    return null;
  }

  const coincidenciaSimple = PATRON_NUMERO_PURO.exec(texto);
  if (coincidenciaSimple) {
    return Number(coincidenciaSimple[1]);
  }

  const coincidenciaLegada = PATRON_FOLIO_CON_PREFIJO.exec(texto);
  if (coincidenciaLegada) {
    return Number(coincidenciaLegada[1]);
  }

  return null;
}
