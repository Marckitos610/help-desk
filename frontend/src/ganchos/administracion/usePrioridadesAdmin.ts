// Consulta de todas las prioridades administrativas mediante React Query.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/administracion/prioridadesServicio';

export function usePrioridadesAdmin() {
  return useQuery({
    queryKey: claves.admin.prioridades(),
    queryFn: listar,
  });
}
