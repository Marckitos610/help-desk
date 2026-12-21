// Mutación de actualización de usuarios e invalidación de las listas paginadas.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { actualizar } from '@/servicios/administracion/usuariosServicio';
import type { SolicitudActualizarUsuarioApi } from '@/tipos/usuarios';

interface VariablesActualizarUsuario {
  id: number;
  solicitud: SolicitudActualizarUsuarioApi;
}

export function useActualizarUsuario() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, solicitud }: VariablesActualizarUsuario) => actualizar(id, solicitud),
    onSuccess: async () => {
      await cliente.invalidateQueries({ queryKey: claves.admin.usuarios() });
    },
  });
}
