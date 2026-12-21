// Envía un comentario y actualiza la actividad visible de la petición.
import { useMutation } from '@tanstack/react-query';
import { crearComentario } from '@/servicios/peticiones/peticionesServicio';
import type { SolicitudCrearComentario } from '@/tipos/peticiones';
import { useInvalidarPeticiones } from '@/ganchos/peticiones/useInvalidarPeticiones';

export function useCrearComentario() {
  const invalidarPeticiones = useInvalidarPeticiones();

  return useMutation({
    mutationFn: (solicitud: SolicitudCrearComentario) =>
      crearComentario(solicitud.folio, solicitud.texto, solicitud.archivos, {
        claveIdempotencia: solicitud.claveIdempotencia,
        alProgresar: solicitud.alProgresar,
      }),
    onSuccess: (_respuesta, solicitud) => invalidarPeticiones(solicitud.folio),
  });
}
