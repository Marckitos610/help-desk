// Consultas y exportaciones del módulo de reportes con validación de respuestas.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  cargaResponsablesReporteApiEsquema,
  filtrosReportesApiEsquema,
  frecuentesReporteApiEsquema,
  resumenReporteApiEsquema,
  satisfaccionReporteApiEsquema,
  serieReporteApiEsquema,
} from '@/esquemas/reportesEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type {
  AgrupacionReporte,
  FiltrosReportes,
  FormatoReporte,
  ResultadoExportacionReporte,
  SeccionReporte,
} from '@/tipos/reportes';

const indicadoresBackendEsquema = z.object({
  resumen: z.object({
    recibidas: z.number().int().nonnegative(),
    atendidas: z.number().int().nonnegative(),
    pendientes: z.number().int().nonnegative(),
    vencidas: z.number().int().nonnegative(),
    tiempoPromedioPrimeraRespuestaMinutos: z.number().nonnegative(),
    tiempoPromedioResolucionMinutos: z.number().nonnegative(),
    promedioSatisfaccion: z.number().min(0).max(5),
  }),
  porArea: z.array(
    z.object({
      area: z.string().min(1),
      total: z.number().int().nonnegative(),
      vencidas: z.number().int().nonnegative(),
    }),
  ),
  topIncidencias: z.array(
    z.object({
      tipo: z.string().min(1),
      area: z.string().min(1),
      total: z.number().int().nonnegative(),
    }),
  ),
  cargaPorResponsable: z.array(
    z.object({
      usuario: z.string().min(1),
      asignados: z.number().int().nonnegative(),
      resueltos: z.number().int().nonnegative(),
    }),
  ),
});

function validarFiltros(filtros: FiltrosReportes): FiltrosReportes {
  return filtrosReportesApiEsquema.parse(filtros);
}

function construirParamsBackend(filtros: FiltrosReportes) {
  const validados = validarFiltros(filtros);
  return {
    fechaInicio: validados.desde,
    fechaFin: validados.hasta,
    ...(validados.areaId ? { areaId: validados.areaId } : {}),
    ...(validados.tipoIncidenciaId ? { tipoIncidenciaId: validados.tipoIncidenciaId } : {}),
    ...(validados.responsableId ? { responsableId: validados.responsableId } : {}),
  };
}

async function obtenerIndicadoresBackend(filtros: FiltrosReportes) {
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.reportes.indicadores, {
    params: construirParamsBackend(filtros),
  });
  return indicadoresBackendEsquema.parse(respuesta.data);
}

function minutosAHoras(minutos: number): number {
  return Math.round((minutos / 60) * 10) / 10;
}

export async function obtenerResumen(filtros: FiltrosReportes) {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/reportesSimulados');
    return resumenReporteApiEsquema.parse(await simulacion.obtenerResumen(filtros));
  }
  const { resumen } = await obtenerIndicadoresBackend(filtros);
  const cumplimientoPorcentaje =
    resumen.recibidas > 0
      ? Math.max(0, Math.min(100, Math.round(((resumen.recibidas - resumen.vencidas) / resumen.recibidas) * 100)))
      : 100;
  return resumenReporteApiEsquema.parse({
    recibidas: resumen.recibidas,
    atendidas: resumen.atendidas,
    pendientes: resumen.pendientes,
    vencidas: resumen.vencidas,
    tiempoPrimeraRespuestaPromedioHoras: minutosAHoras(resumen.tiempoPromedioPrimeraRespuestaMinutos),
    tiempoResolucionPromedioHoras: minutosAHoras(resumen.tiempoPromedioResolucionMinutos),
    cumplimientoPorcentaje,
    satisfaccionPromedio: resumen.promedioSatisfaccion,
    totalEvaluaciones: 0,
  });
}

export async function obtenerSerie(filtros: FiltrosReportes, _agrupacion: AgrupacionReporte) {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/reportesSimulados');
    return serieReporteApiEsquema.parse(await simulacion.obtenerSerie(filtros, _agrupacion));
  }
  const { resumen } = await obtenerIndicadoresBackend(filtros);
  return serieReporteApiEsquema.parse([
    {
      periodo: `${filtros.desde} a ${filtros.hasta}`,
      recibidas: resumen.recibidas,
      atendidas: resumen.atendidas,
      vencidas: resumen.vencidas,
    },
  ]);
}

export async function obtenerFrecuentes(filtros: FiltrosReportes) {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/reportesSimulados');
    return frecuentesReporteApiEsquema.parse(await simulacion.obtenerFrecuentes(filtros));
  }
  const indicadores = await obtenerIndicadoresBackend(filtros);
  return frecuentesReporteApiEsquema.parse({
    porArea: indicadores.porArea.slice(0, 10).map((item) => ({
      nombre: item.area,
      total: item.total,
    })),
    porTipo: indicadores.topIncidencias.slice(0, 10).map((item) => ({
      nombre: item.tipo,
      areaNombre: item.area,
      total: item.total,
    })),
  });
}

export async function obtenerCargaResponsables(filtros: FiltrosReportes) {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/reportesSimulados');
    return cargaResponsablesReporteApiEsquema.parse(
      await simulacion.obtenerCargaResponsables(filtros),
    );
  }
  const indicadores = await obtenerIndicadoresBackend(filtros);
  return cargaResponsablesReporteApiEsquema.parse(
    indicadores.cargaPorResponsable.map((item) => ({
      responsableNombre: item.usuario,
      areaNombre: 'Operación',
      asignadas: item.asignados,
      enProceso: Math.max(0, item.asignados - item.resueltos),
      resueltas: item.resueltos,
      vencidas: 0,
      tiempoResolucionPromedioHoras: 0,
    })),
  );
}

export async function obtenerSatisfaccion(filtros: FiltrosReportes) {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/reportesSimulados');
    return satisfaccionReporteApiEsquema.parse(await simulacion.obtenerSatisfaccion(filtros));
  }
  const { resumen } = await obtenerIndicadoresBackend(filtros);
  return satisfaccionReporteApiEsquema.parse({
    distribucion: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 },
    promedio: resumen.promedioSatisfaccion,
    comentariosRecientes: [],
  });
}

function obtenerNombreArchivo(
  contentDisposition: string | undefined,
  seccion: SeccionReporte,
  formato: FormatoReporte,
  filtros: FiltrosReportes,
): string {
  const nombreCodificado = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (nombreCodificado) {
    try {
      return decodeURIComponent(nombreCodificado.replaceAll('"', '').trim());
    } catch {
      return nombreCodificado.replaceAll('"', '').trim();
    }
  }
  const nombreSimple = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
  return (
    nombreSimple ??
    `reporte-${seccion.toLocaleLowerCase('es-MX')}-${filtros.desde}-${filtros.hasta}.${formato.toLocaleLowerCase('es-MX')}`
  );
}

export async function exportar(
  filtros: FiltrosReportes,
  formato: FormatoReporte,
  seccion: SeccionReporte,
): Promise<ResultadoExportacionReporte> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/reportesSimulados');
    return simulacion.exportar(filtros, formato, seccion);
  }
  const respuesta = await clienteHttp.get<Blob>(ENDPOINTS.reportes.exportar, {
    params: { ...construirParamsBackend(filtros), formato },
    responseType: 'blob',
  });
  return {
    blob: respuesta.data,
    nombreArchivo: obtenerNombreArchivo(
      respuesta.headers['content-disposition'],
      seccion,
      formato,
      filtros,
    ),
  };
}

export const agrupacionReporteApiEsquema = z.enum(['DIA', 'SEMANA', 'MES']);
