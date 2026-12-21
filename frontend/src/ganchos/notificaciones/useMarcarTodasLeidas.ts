import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { marcarTodasLeidas } from '@/servicios/notificaciones/notificacionesServicio';
import type { RespuestaNotificaciones } from '@/tipos/notificaciones';

interface ContextoOptimista {
  listas: Array<[QueryKey, RespuestaNotificaciones | undefined]>;
  conteo?: number;
}

export function useMarcarTodasLeidas() {
  const cliente = useQueryClient();
  return useMutation<void, Error, void, ContextoOptimista>({
    mutationFn: marcarTodasLeidas,
    onMutate: async () => {
      const listaKey = claves.notificaciones.lista();
      const conteoKey = claves.notificaciones.conteo();
      await Promise.all([
        cliente.cancelQueries({ queryKey: listaKey }),
        cliente.cancelQueries({ queryKey: conteoKey }),
      ]);

      const listas = cliente.getQueriesData<RespuestaNotificaciones>({ queryKey: listaKey });
      const conteo = cliente.getQueryData<number>(conteoKey);
      for (const [clave, respuesta] of listas) {
        if (!respuesta) {
          continue;
        }
        cliente.setQueryData<RespuestaNotificaciones>(clave, {
          ...respuesta,
          content: respuesta.content.map((notificacion) => ({ ...notificacion, leida: true })),
        });
      }
      if (conteo !== undefined) {
        cliente.setQueryData(conteoKey, 0);
      }

      return { listas, conteo };
    },
    onError: (_error, _variables, contexto) => {
      if (!contexto) {
        return;
      }
      for (const [clave, respuesta] of contexto.listas) {
        if (respuesta) {
          cliente.setQueryData(clave, respuesta);
        }
      }
      if (contexto.conteo !== undefined) {
        cliente.setQueryData(claves.notificaciones.conteo(), contexto.conteo);
      }
    },
    onSettled: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: claves.notificaciones.lista() }),
        cliente.invalidateQueries({ queryKey: claves.notificaciones.conteo() }),
      ]);
    },
  });
}
