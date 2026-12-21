// Consulta usuarios con filtros de servidor y mantiene la página anterior mientras se pagina.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/administracion/usuariosServicio';
import type { FiltrosUsuariosApi } from '@/tipos/usuarios';

export function useUsuariosAdmin(filtros: FiltrosUsuariosApi) {
  return useQuery({
    queryKey: claves.admin.usuarios(filtros),
    queryFn: () => listar(filtros),
    placeholderData: keepPreviousData,
  });
}
