// Invalida bandejas, conteos y actividad asociada después de una acción operativa.
import { useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';

export function useInvalidarBandeja() {
  const clienteConsultas = useQueryClient();

  return async function invalidarBandeja(folio?: string): Promise<void> {
    await Promise.all([
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.bandeja() }),
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.conteoEstados() }),
      clienteConsultas.invalidateQueries({ queryKey: ['areas', 'personal'] }),
      clienteConsultas.invalidateQueries({ queryKey: ['tablero'] }),
      clienteConsultas.invalidateQueries({ queryKey: claves.notificaciones.conteo() }),
      clienteConsultas.invalidateQueries({ queryKey: claves.notificaciones.lista() }),
      ...(folio
        ? [
            clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.detalle(folio) }),
            clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.bitacora(folio) }),
          ]
        : []),
    ]);
  };
}
