// Mutación del estado lógico de tipos de incidencia e invalidación de sus catálogos.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { cambiarEstado } from '@/servicios/administracion/tiposIncidenciaServicio';
import type { SolicitudEstadoApi } from '@/tipos/catalogos';

interface VariablesEstadoTipo {
  id: number;
  areaId: number;
  solicitud: SolicitudEstadoApi;
}

export function useCambiarEstadoTipoIncidencia() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesEstadoTipo) => cambiarEstado(id, solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.tiposIncidencia() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.tiposIncidencia() }),
      ]);
    },
  });
}
