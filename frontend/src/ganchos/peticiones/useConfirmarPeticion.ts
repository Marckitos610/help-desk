// Confirma la solución y actualiza las consultas dependientes de la petición.
import { useMutation } from '@tanstack/react-query';
import { confirmar } from '@/servicios/peticiones/peticionesServicio';
import { useInvalidarPeticiones } from '@/ganchos/peticiones/useInvalidarPeticiones';

export function useConfirmarPeticion() {
  const invalidarPeticiones = useInvalidarPeticiones();

  return useMutation({
    mutationFn: ({ folio, claveIdempotencia }: { folio: string; claveIdempotencia: string }) =>
      confirmar(folio, claveIdempotencia),
    onSuccess: (_respuesta, { folio }) => invalidarPeticiones(folio),
  });
}
