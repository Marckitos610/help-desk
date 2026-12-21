// Consulta el registro de actividad con filtros y paginación del servidor.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/administracion/actividadServicio';
import type { FiltrosActividad } from '@/tipos/sistema';

export function useActividad(filtros: FiltrosActividad) {
  return useQuery({
    queryKey: claves.admin.actividad(filtros),
    queryFn: () => listar(filtros),
  });
}
