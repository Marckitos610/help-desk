// Consulta la lista de roles de solo lectura y la conserva en caché durante la sesión.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listar } from '@/servicios/administracion/rolesServicio';

export function useRolesAdmin() {
  return useQuery({
    queryKey: claves.admin.roles(),
    queryFn: listar,
    staleTime: Infinity,
  });
}
