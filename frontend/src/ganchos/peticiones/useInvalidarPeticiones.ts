// Invalida los datos dependientes después de modificar una petición.
import { useQueryClient } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';

export function useInvalidarPeticiones() {
  const clienteConsultas = useQueryClient();

  return async function invalidarPeticiones(folio: string): Promise<void> {
    await Promise.all([
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.detalle(folio) }),
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.comentarios(folio) }),
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.bitacora(folio) }),
      clienteConsultas.invalidateQueries({ queryKey: ['peticiones', 'mias'] }),
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.bandeja() }),
      clienteConsultas.invalidateQueries({ queryKey: claves.peticiones.conteoEstados() }),
      clienteConsultas.invalidateQueries({ queryKey: claves.notificaciones.conteo() }),
      clienteConsultas.invalidateQueries({ queryKey: claves.notificaciones.lista() }),
      clienteConsultas.invalidateQueries({ queryKey: ['tablero'] }),
    ]);
  };
}
