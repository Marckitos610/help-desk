// Consulta roles de solo lectura y valida las respuestas recibidas de la API.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  listaRolesCatalogoAdminApiEsquema,
  rolCatalogoAdminApiEsquema,
  solicitudActualizarRolEsquema,
} from '@/esquemas/rolesAdminEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { RolAdmin } from '@/tipos/catalogos';

// Pendiente de confirmar con backend: GET /roles devuelve roles, descripción y área asociada.
export async function listar(): Promise<RolAdmin[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/rolesSimulados');
    return listaRolesCatalogoAdminApiEsquema.parse(simulacion.ROLES_SIMULADOS);
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracion.roles);
  return listaRolesCatalogoAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: PUT /roles/{id} recibe únicamente { descripcion }.
export async function actualizar(id: number, datos: { descripcion: string }): Promise<RolAdmin> {
  const solicitud = solicitudActualizarRolEsquema.parse(datos);
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/rolesSimulados');
    return rolCatalogoAdminApiEsquema.parse(await simulacion.actualizarRolSimulado(id, solicitud));
  }
  const respuesta = await clienteHttp.put<unknown>(ENDPOINTS.administracion.rol(id), solicitud);
  return rolCatalogoAdminApiEsquema.parse(respuesta.data);
}
