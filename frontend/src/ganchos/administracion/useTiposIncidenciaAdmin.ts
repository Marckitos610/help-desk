// Consulta tipos de incidencia por área y conserva activos e inactivos para administración.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/administracion/tiposIncidenciaServicio';
import type { FiltrosTiposIncidenciaAdmin } from '@/tipos/catalogos';

export function useTiposIncidenciaAdmin(filtros: FiltrosTiposIncidenciaAdmin) {
  return useQuery({
    queryKey: claves.admin.tiposIncidencia(filtros),
    queryFn: () => listar(filtros),
    placeholderData: keepPreviousData,
  });
}
