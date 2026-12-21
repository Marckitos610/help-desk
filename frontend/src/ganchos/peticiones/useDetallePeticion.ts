// Consulta el detalle de una petición y lo actualiza al volver a la ventana.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerDetalle } from '@/servicios/peticiones/peticionesServicio';

export function useDetallePeticion(folio: string) {
  return useQuery({
    queryKey: claves.peticiones.detalle(folio),
    queryFn: () => obtenerDetalle(folio),
    refetchOnWindowFocus: true,
  });
}
