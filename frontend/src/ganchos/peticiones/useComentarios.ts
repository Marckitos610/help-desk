// Consulta los comentarios cronológicos asociados a una petición.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listarComentarios } from '@/servicios/peticiones/peticionesServicio';

export function useComentarios(folio: string, habilitado = true) {
  return useQuery({
    queryKey: claves.peticiones.comentarios(folio),
    queryFn: () => listarComentarios(folio),
    enabled: habilitado,
  });
}
