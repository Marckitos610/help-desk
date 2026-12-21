// Operaciones del catálogo de áreas con validación de respuestas y simulación exclusiva de desarrollo.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { areaAdminApiEsquema, listaAreasAdminApiEsquema } from '@/esquemas/areaEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { AreaAdmin, SolicitudAreaApi, SolicitudEstadoApi } from '@/tipos/catalogos';

// Pendiente de confirmar con backend: GET /admin/areas devuelve todos los registros, activos e inactivos.
export async function listar(): Promise<AreaAdmin[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return listaAreasAdminApiEsquema.parse(await simulacion.listarAreas());
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracion.areas);
  return listaAreasAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: POST /admin/areas recibe { nombre, descripcion }.
export async function crear(solicitud: SolicitudAreaApi): Promise<AreaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return areaAdminApiEsquema.parse(await simulacion.crearArea(solicitud));
  }

  const respuesta = await clienteHttp.post<unknown>(ENDPOINTS.administracion.areas, solicitud);
  return areaAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: PUT /admin/areas/{id} recibe { nombre, descripcion }.
export async function actualizar(id: number, solicitud: SolicitudAreaApi): Promise<AreaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return areaAdminApiEsquema.parse(await simulacion.actualizarArea(id, solicitud));
  }

  const respuesta = await clienteHttp.put<unknown>(ENDPOINTS.administracion.area(id), solicitud);
  return areaAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: PATCH /admin/areas/{id}/estado realiza un borrado lógico.
export async function cambiarEstado(id: number, solicitud: SolicitudEstadoApi): Promise<AreaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return areaAdminApiEsquema.parse(await simulacion.cambiarEstadoArea(id, solicitud));
  }

  const respuesta = await clienteHttp.patch<unknown>(
    ENDPOINTS.administracion.estadoArea(id),
    solicitud,
  );
  return areaAdminApiEsquema.parse(respuesta.data);
}
