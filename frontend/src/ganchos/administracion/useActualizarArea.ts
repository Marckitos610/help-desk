// Mutación de actualización de áreas e invalidación de los catálogos relacionados.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { actualizar } from '@/servicios/administracion/areasServicio';
import type { SolicitudAreaApi } from '@/tipos/catalogos';

interface VariablesActualizarArea {
  id: number;
  solicitud: SolicitudAreaApi;
}

export function useActualizarArea() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesActualizarArea) => actualizar(id, solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.areas() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.areas() }),
      ]);
    },
  });
}
