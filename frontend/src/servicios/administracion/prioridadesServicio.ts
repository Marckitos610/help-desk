// Operaciones del catálogo de prioridades con validación de respuestas y simulación exclusiva de desarrollo.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  listaPrioridadesAdminApiEsquema,
  prioridadAdminApiEsquema,
} from '@/esquemas/prioridadEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { PrioridadAdmin, SolicitudPrioridadApi } from '@/tipos/catalogos';

// Pendiente de confirmar con backend: GET /admin/prioridades devuelve todos los registros.
export async function listar(): Promise<PrioridadAdmin[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return listaPrioridadesAdminApiEsquema.parse(await simulacion.listarPrioridades());
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracion.prioridades);
  return listaPrioridadesAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: las prioridades solo se editan con PUT /admin/prioridades/{id}.
export async function actualizar(
  id: number,
  solicitud: SolicitudPrioridadApi,
): Promise<PrioridadAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return prioridadAdminApiEsquema.parse(await simulacion.actualizarPrioridad(id, solicitud));
  }

  const respuesta = await clienteHttp.put<unknown>(
    ENDPOINTS.administracion.prioridad(id),
    solicitud,
  );
  return prioridadAdminApiEsquema.parse(respuesta.data);
}
