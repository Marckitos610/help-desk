import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerSatisfaccion } from '@/servicios/reportes/reportesServicio';
import type { FiltrosReportes } from '@/tipos/reportes';

export function useSatisfaccionReporte(filtros: FiltrosReportes) {
  return useQuery({
    queryKey: claves.reportes.satisfaccion(filtros),
    queryFn: () => obtenerSatisfaccion(filtros),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
