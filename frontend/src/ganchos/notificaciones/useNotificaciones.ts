import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/notificaciones/notificacionesServicio';
import type { FiltrosNotificaciones } from '@/tipos/notificaciones';

export function useNotificaciones(filtros: FiltrosNotificaciones) {
  return useQuery({
    queryKey: claves.notificaciones.lista(filtros),
    queryFn: () => listar(filtros),
    placeholderData: keepPreviousData,
  });
}
