import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerFrecuentes } from '@/servicios/reportes/reportesServicio';
import type { FiltrosReportes } from '@/tipos/reportes';

export function useFrecuentesReporte(filtros: FiltrosReportes) {
  return useQuery({
    queryKey: claves.reportes.frecuentes(filtros),
    queryFn: () => obtenerFrecuentes(filtros),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
