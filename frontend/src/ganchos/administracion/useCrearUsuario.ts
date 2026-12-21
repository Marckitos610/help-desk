// Mutación de creación de usuarios, retirando del caché sus variables sensibles al terminar.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { crear } from '@/servicios/administracion/usuariosServicio';
import type { SolicitudCrearUsuarioApi } from '@/tipos/usuarios';

export function useCrearUsuario() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (solicitud: SolicitudCrearUsuarioApi) => crear(solicitud),
    gcTime: 0,
    onSuccess: async () => {
      await cliente.invalidateQueries({ queryKey: claves.admin.usuarios() });
    },
  });
}
