// Consulta de todas las áreas administrativas mediante React Query.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/administracion/areasServicio';

export function useAreasAdmin() {
  return useQuery({
    queryKey: claves.admin.areas(),
    queryFn: listar,
  });
}
