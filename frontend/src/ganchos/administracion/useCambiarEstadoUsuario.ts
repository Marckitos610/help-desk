// Mutación del estado lógico de usuarios e invalidación de las listas paginadas.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { cambiarEstado } from '@/servicios/administracion/usuariosServicio';
import type { SolicitudEstadoApi } from '@/tipos/catalogos';

interface VariablesEstadoUsuario {
  id: number;
  solicitud: SolicitudEstadoApi;
}

export function useCambiarEstadoUsuario() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesEstadoUsuario) => cambiarEstado(id, solicitud),
    onSuccess: async () => {
      await cliente.invalidateQueries({ queryKey: claves.admin.usuarios() });
    },
  });
}
