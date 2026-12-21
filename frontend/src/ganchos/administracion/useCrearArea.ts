// Mutación de creación de áreas e invalidación de los catálogos relacionados.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { crear } from '@/servicios/administracion/areasServicio';
import type { SolicitudAreaApi } from '@/tipos/catalogos';

export function useCrearArea() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (solicitud: SolicitudAreaApi) => crear(solicitud),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.admin.areas() }),
        cliente.invalidateQueries({ queryKey: claves.catalogos.areas() }),
      ]);
    },
  });
}
