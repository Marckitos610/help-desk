// Reasigna una petición con el motivo requerido por el contrato.
import { useMutation } from '@tanstack/react-query';
import { reasignarResponsable } from '@/servicios/peticiones/peticionesServicio';
import { useInvalidarBandeja } from '@/ganchos/peticiones/useInvalidarBandeja';
import type { SolicitudReasignarPeticion } from '@/tipos/peticiones';

export function useReasignarPeticion() {
  const invalidar = useInvalidarBandeja();
  return useMutation({
    mutationFn: ({
      claveIdempotencia,
      ...solicitud
    }: SolicitudReasignarPeticion & { claveIdempotencia: string }) =>
      reasignarResponsable(solicitud, claveIdempotencia),
    onSuccess: (_respuesta, solicitud) => invalidar(solicitud.folio),
  });
}
