// Consulta la bandeja operativa conservando los resultados previos al cambiar filtros.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listarBandeja } from '@/servicios/peticiones/peticionesServicio';
import type { FiltrosBandeja } from '@/tipos/peticiones';

export function useBandejaArea(filtros: FiltrosBandeja) {
  return useQuery({
    queryKey: claves.peticiones.bandeja(filtros),
    queryFn: () => listarBandeja(filtros),
    placeholderData: keepPreviousData,
  });
}
