import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerResumen } from '@/servicios/reportes/reportesServicio';
import type { FiltrosReportes } from '@/tipos/reportes';

export function useResumenReporte(filtros: FiltrosReportes) {
  return useQuery({
    queryKey: claves.reportes.resumen(filtros),
    queryFn: () => obtenerResumen(filtros),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
