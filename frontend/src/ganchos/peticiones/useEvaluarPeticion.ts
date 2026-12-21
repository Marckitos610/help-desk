// Registra una evaluación y actualiza las consultas dependientes de la petición.
import { useMutation } from '@tanstack/react-query';
import { evaluar } from '@/servicios/peticiones/peticionesServicio';
import type { SolicitudEvaluarPeticion } from '@/tipos/peticiones';
import { useInvalidarPeticiones } from '@/ganchos/peticiones/useInvalidarPeticiones';

export function useEvaluarPeticion() {
  const invalidarPeticiones = useInvalidarPeticiones();

  return useMutation({
    mutationFn: (solicitud: SolicitudEvaluarPeticion & { claveIdempotencia: string }) =>
      evaluar(solicitud.folio, solicitud, solicitud.claveIdempotencia),
    onSuccess: (_respuesta, solicitud) => invalidarPeticiones(solicitud.folio),
  });
}
