// Consulta las peticiones del usuario y conserva la página anterior al cambiar filtros.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listarMias } from '@/servicios/peticiones/peticionesServicio';
import type { FiltrosMisPeticiones } from '@/tipos/peticiones';

export function useMisPeticiones(filtros: FiltrosMisPeticiones) {
  return useQuery({
    queryKey: claves.peticiones.mias(filtros),
    queryFn: () => listarMias(filtros),
    placeholderData: keepPreviousData,
  });
}
