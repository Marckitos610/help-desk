// Mutación del estado lógico de áreas e invalidación de los catálogos relacionados.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { cambiarEstado } from '@/servicios/administracion/areasServicio';
import type { SolicitudEstadoApi } from '@/tipos/catalogos';

interface VariablesEstadoArea {
  id: number;
  solicitud: SolicitudEstadoApi;
}

export function useCambiarEstadoArea() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesEstadoArea) => cambiarEstado(id, solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.areas() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.areas() }),
      ]);
    },
  });
}
