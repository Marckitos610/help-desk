// Consulta la bitácora cronológica de una petición.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { listarBitacora } from '@/servicios/peticiones/peticionesServicio';

export function useBitacora(folio: string, habilitado = true) {
  return useQuery({
    queryKey: claves.peticiones.bitacora(folio),
    queryFn: () => listarBitacora(folio),
    enabled: habilitado,
  });
}
