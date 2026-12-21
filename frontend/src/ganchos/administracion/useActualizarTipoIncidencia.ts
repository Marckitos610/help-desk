// Mutación de actualización de tipos con invalidación de sus áreas anterior y nueva.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { actualizar } from '@/servicios/administracion/tiposIncidenciaServicio';
import type { SolicitudTipoIncidenciaApi } from '@/tipos/catalogos';

interface VariablesActualizarTipo {
  id: number;
  areaIdAnterior: number;
  solicitud: SolicitudTipoIncidenciaApi;
}

export function useActualizarTipoIncidencia() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesActualizarTipo) => actualizar(id, solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.tiposIncidencia() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.tiposIncidencia() }),
      ]);
    },
  });
}
