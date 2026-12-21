// Reenvía una petición a otra área con su tipo de incidencia y motivo.
import { useMutation } from '@tanstack/react-query';
import { reenviarPeticion } from '@/servicios/peticiones/peticionesServicio';
import { useInvalidarBandeja } from '@/ganchos/peticiones/useInvalidarBandeja';
import type { SolicitudReenviarPeticion } from '@/tipos/peticiones';

export function useReenviarPeticion() {
  const invalidar = useInvalidarBandeja();
  return useMutation({
    mutationFn: ({
      claveIdempotencia,
      ...solicitud
    }: SolicitudReenviarPeticion & { claveIdempotencia: string }) =>
      reenviarPeticion(solicitud, claveIdempotencia),
    onSuccess: (_respuesta, solicitud) => invalidar(solicitud.folio),
  });
}
