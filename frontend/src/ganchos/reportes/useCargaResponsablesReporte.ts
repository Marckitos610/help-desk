import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerCargaResponsables } from '@/servicios/reportes/reportesServicio';
import type { FiltrosReportes } from '@/tipos/reportes';

export function useCargaResponsablesReporte(filtros: FiltrosReportes) {
  return useQuery({
    queryKey: claves.reportes.cargaResponsables(filtros),
    queryFn: () => obtenerCargaResponsables(filtros),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
