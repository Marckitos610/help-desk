// Consulta los conteos de estados aplicando los filtros compartidos de la bandeja.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerConteoEstadosBandeja } from '@/servicios/peticiones/peticionesServicio';
import type { FiltrosConteoEstadosBandeja } from '@/tipos/peticiones';

export function useConteoEstadosBandeja(filtros: FiltrosConteoEstadosBandeja) {
  return useQuery({
    queryKey: claves.peticiones.conteoEstados(filtros),
    queryFn: () => obtenerConteoEstadosBandeja(filtros),
    refetchOnWindowFocus: true,
  });
}
