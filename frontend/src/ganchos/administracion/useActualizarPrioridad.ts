// Mutación de actualización de prioridades e invalidación de los catálogos relacionados.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { actualizar } from '@/servicios/administracion/prioridadesServicio';
import type { SolicitudPrioridadApi } from '@/tipos/catalogos';

interface VariablesActualizarPrioridad {
  id: number;
  solicitud: SolicitudPrioridadApi;
}

export function useActualizarPrioridad() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesActualizarPrioridad) => actualizar(id, solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.prioridades() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.prioridades() }),
      ]);
    },
  });
}
