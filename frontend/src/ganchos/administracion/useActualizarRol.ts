// Actualiza únicamente la descripción del rol y renueva el catálogo en caché.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { actualizar } from '@/servicios/administracion/rolesServicio';

export function useActualizarRol() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, descripcion }: { id: number; descripcion: string }) =>
      actualizar(id, { descripcion }),
    onSuccess: async () => {
      await cliente.invalidateQueries({ queryKey: claves.admin.roles() });
    },
  });
}
