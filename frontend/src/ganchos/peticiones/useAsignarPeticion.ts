// Asigna una petición y refresca las consultas operativas relacionadas.
import { useMutation } from '@tanstack/react-query';
import { asignarResponsable } from '@/servicios/peticiones/peticionesServicio';
import { useInvalidarBandeja } from '@/ganchos/peticiones/useInvalidarBandeja';

export function useAsignarPeticion() {
  const invalidar = useInvalidarBandeja();
  return useMutation({
    mutationFn: ({
      folio,
      responsableId,
      claveIdempotencia,
    }: {
      folio: string;
      responsableId: number;
      claveIdempotencia: string;
    }) => asignarResponsable(folio, responsableId, claveIdempotencia),
    onSuccess: (_respuesta, solicitud) => invalidar(solicitud.folio),
  });
}
