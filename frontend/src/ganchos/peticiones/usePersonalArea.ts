// Consulta el personal activo y su carga de trabajo para asignaciones de la bandeja.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listarPersonalArea } from '@/servicios/peticiones/peticionesServicio';

export function usePersonalArea(areaId: number | undefined) {
  return useQuery({
    queryKey: claves.areas.personal(areaId ?? 0),
    queryFn: () => {
      if (areaId === undefined) {
        throw new Error('Selecciona un área para consultar su personal.');
      }
      return listarPersonalArea(areaId);
    },
    enabled: areaId !== undefined,
    staleTime: 60_000,
  });
}
