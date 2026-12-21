// Mutación de creación de tipos de incidencia e invalidación de los catálogos asociados.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { crear } from '@/servicios/administracion/tiposIncidenciaServicio';
import type { SolicitudTipoIncidenciaApi } from '@/tipos/catalogos';

export function useCrearTipoIncidencia() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (solicitud: SolicitudTipoIncidenciaApi) => crear(solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.tiposIncidencia() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.tiposIncidencia() }),
      ]);
    },
  });
}
