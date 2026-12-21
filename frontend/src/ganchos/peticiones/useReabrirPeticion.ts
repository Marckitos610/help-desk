// Reabre una petición con motivo y actualiza sus consultas dependientes.
import { useMutation } from '@tanstack/react-query';
import { reabrir } from '@/servicios/peticiones/peticionesServicio';
import type { SolicitudReabrirPeticion } from '@/tipos/peticiones';
import { useInvalidarPeticiones } from '@/ganchos/peticiones/useInvalidarPeticiones';

export function useReabrirPeticion() {
  const invalidarPeticiones = useInvalidarPeticiones();

  return useMutation({
    mutationFn: (solicitud: SolicitudReabrirPeticion & { claveIdempotencia: string }) =>
      reabrir(solicitud.folio, solicitud.motivo, solicitud.claveIdempotencia),
    onSuccess: (_respuesta, solicitud) => invalidarPeticiones(solicitud.folio),
  });
}
