// Operaciones del catálogo de tipos de incidencia con respuestas validadas.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  listaTiposIncidenciaAdminApiEsquema,
  respuestaPaginadaTiposIncidenciaAdminApiEsquema,
  tipoIncidenciaAdminApiEsquema,
} from '@/esquemas/tipoIncidenciaEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type {
  SolicitudEstadoApi,
  FiltrosTiposIncidenciaAdmin,
  SolicitudTipoIncidenciaApi,
  TipoIncidenciaAdmin,
  RespuestaTiposIncidenciaAdmin,
} from '@/tipos/catalogos';

export async function listar(
  filtros: FiltrosTiposIncidenciaAdmin,
): Promise<RespuestaTiposIncidenciaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return respuestaPaginadaTiposIncidenciaAdminApiEsquema.parse(
      await simulacion.listarTiposIncidencia(filtros),
    );
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracion.tiposIncidencia, {
    params: filtros.areaId !== undefined ? { areaId: filtros.areaId } : undefined,
  });

  if (Array.isArray(respuesta.data)) {
    const todos = listaTiposIncidenciaAdminApiEsquema.parse(respuesta.data);
    const termino = filtros.search?.trim().toLocaleLowerCase('es-MX') ?? '';
    const filtrados = todos.filter((tipo) => {
      if (filtros.areaId !== undefined && tipo.areaId !== filtros.areaId) {
        return false;
      }
      if (filtros.activo !== undefined && tipo.activo !== filtros.activo) {
        return false;
      }
      if (termino) {
        const texto = `${tipo.nombre} ${tipo.descripcion}`.toLocaleLowerCase('es-MX');
        if (!texto.includes(termino)) {
          return false;
        }
      }
      return true;
    });
    const totalElements = filtrados.length;
    const totalPages = Math.ceil(totalElements / filtros.size);
    const inicio = filtros.page * filtros.size;
    return {
      content: filtrados.slice(inicio, inicio + filtros.size),
      page: filtros.page,
      size: filtros.size,
      totalElements,
      totalPages,
      last: totalPages === 0 || filtros.page >= totalPages - 1,
    };
  }

  return respuestaPaginadaTiposIncidenciaAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: POST /admin/tipos-incidencia recibe { areaId, nombre, descripcion }.
export async function crear(solicitud: SolicitudTipoIncidenciaApi): Promise<TipoIncidenciaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return tipoIncidenciaAdminApiEsquema.parse(await simulacion.crearTipoIncidencia(solicitud));
  }

  const respuesta = await clienteHttp.post<unknown>(
    ENDPOINTS.administracion.tiposIncidencia,
    solicitud,
  );
  return tipoIncidenciaAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: PUT /admin/tipos-incidencia/{id} recibe { areaId, nombre, descripcion }.
export async function actualizar(
  id: number,
  solicitud: SolicitudTipoIncidenciaApi,
): Promise<TipoIncidenciaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return tipoIncidenciaAdminApiEsquema.parse(
      await simulacion.actualizarTipoIncidencia(id, solicitud),
    );
  }

  const respuesta = await clienteHttp.put<unknown>(
    ENDPOINTS.administracion.tipoIncidencia(id),
    solicitud,
  );
  return tipoIncidenciaAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: PATCH /admin/tipos-incidencia/{id}/estado recibe { activo }.
export async function cambiarEstado(
  id: number,
  solicitud: SolicitudEstadoApi,
): Promise<TipoIncidenciaAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return tipoIncidenciaAdminApiEsquema.parse(
      await simulacion.cambiarEstadoTipoIncidencia(id, solicitud),
    );
  }

  const respuesta = await clienteHttp.patch<unknown>(
    ENDPOINTS.administracion.estadoTipoIncidencia(id),
    solicitud,
  );
  return tipoIncidenciaAdminApiEsquema.parse(respuesta.data);
}
