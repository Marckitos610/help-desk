// Mutación de registro que refresca las consultas compartidas del dominio de peticiones.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { crear } from '@/servicios/peticiones/peticionesServicio';
import type { PeticionResumen, SolicitudCrearPeticion } from '@/tipos/peticiones';

interface VariablesCrearPeticion {
  datos: SolicitudCrearPeticion;
  archivos: File[];
  claveIdempotencia: string;
  alProgresar?: (porcentaje: number) => void;
}

export function useCrearPeticion() {
  const cliente = useQueryClient();
  return useMutation<PeticionResumen, Error, VariablesCrearPeticion>({
    mutationFn: ({ datos, archivos, claveIdempotencia, alProgresar }) =>
      crear(datos, archivos, { claveIdempotencia, alProgresar }),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.peticiones.todas() }),
        cliente.invalidateQueries({ queryKey: claves.notificaciones.conteo() }),
        cliente.invalidateQueries({ queryKey: claves.notificaciones.lista() }),
      ]);
    },
  });
}
