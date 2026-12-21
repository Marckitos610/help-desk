// Cambia el estado de una petición con la nota o motivo correspondiente.
import { useMutation } from '@tanstack/react-query';
import { cambiarEstadoOperativo } from '@/servicios/peticiones/peticionesServicio';
import { useInvalidarBandeja } from '@/ganchos/peticiones/useInvalidarBandeja';
import type { SolicitudCambiarEstadoPeticion } from '@/tipos/peticiones';

interface SolicitudCambioConClave extends SolicitudCambiarEstadoPeticion {
  claveIdempotencia: string;
}

export function useCambiarEstadoPeticion() {
  const invalidar = useInvalidarBandeja();
  return useMutation({
    mutationFn: ({ claveIdempotencia, ...solicitud }: SolicitudCambioConClave) =>
      cambiarEstadoOperativo(solicitud, claveIdempotencia),
    onSuccess: (_respuesta, solicitud) => invalidar(solicitud.folio),
  });
}
