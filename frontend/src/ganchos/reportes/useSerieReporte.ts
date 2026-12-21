import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerSerie } from '@/servicios/reportes/reportesServicio';
import type { AgrupacionReporte, FiltrosReportes } from '@/tipos/reportes';

export function useSerieReporte(filtros: FiltrosReportes, agrupacion: AgrupacionReporte) {
  return useQuery({
    queryKey: claves.reportes.serie(filtros, agrupacion),
    queryFn: () => obtenerSerie(filtros, agrupacion),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
