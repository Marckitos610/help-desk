// Operaciones del catálogo de usuarios con validación y cuidado explícito de contraseñas.
import axios from 'axios';
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  respuestaPaginadaUsuarioAdminApiEsquema,
  usuarioAdminApiEsquema,
} from '@/esquemas/usuarioAdminEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { RespuestaPaginada } from '@/tipos/api';
import type {
  FiltrosUsuariosApi,
  SolicitudActualizarUsuarioApi,
  SolicitudCrearUsuarioApi,
  UsuarioAdmin,
  UsuarioImportacionApi,
  RespuestaImportacionUsuariosApi,
} from '@/tipos/usuarios';
import type { SolicitudEstadoApi } from '@/tipos/catalogos';

export async function listar(
  filtros: FiltrosUsuariosApi,
): Promise<RespuestaPaginada<UsuarioAdmin>> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return respuestaPaginadaUsuarioAdminApiEsquema.parse(await simulacion.listarUsuarios(filtros));
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracion.usuarios);

  if (Array.isArray(respuesta.data)) {
    const todos = z.array(usuarioAdminApiEsquema).parse(respuesta.data);
    const termino = filtros.search?.trim().toLocaleLowerCase('es-MX') ?? '';
    const filtrados = todos.filter((usuario) => {
      if (filtros.rolId !== undefined && usuario.rol.id !== filtros.rolId) {
        return false;
      }
      if (filtros.areaId !== undefined && usuario.area?.id !== filtros.areaId) {
        return false;
      }
      if (filtros.activo !== undefined && usuario.activo !== filtros.activo) {
        return false;
      }
      if (termino) {
        const texto = `${usuario.nombreCompleto} ${usuario.correo}`.toLocaleLowerCase('es-MX');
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

  return respuestaPaginadaUsuarioAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: POST /admin/usuarios recibe password, rolId y areaId según el contrato.
export async function crear(solicitud: SolicitudCrearUsuarioApi): Promise<UsuarioAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return usuarioAdminApiEsquema.parse(await simulacion.crearUsuario(solicitud));
  }

  try {
    const respuesta = await clienteHttp.post<unknown>(ENDPOINTS.administracion.usuarios, solicitud);
    return usuarioAdminApiEsquema.parse(respuesta.data);
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.config) {
      delete error.config.data;
    }
    throw error;
  }
}

// Pendiente de confirmar con backend: PUT /admin/usuarios/{id} no recibe ni modifica password.
export async function actualizar(
  id: number,
  solicitud: SolicitudActualizarUsuarioApi,
): Promise<UsuarioAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return usuarioAdminApiEsquema.parse(await simulacion.actualizarUsuario(id, solicitud));
  }

  const respuesta = await clienteHttp.put<unknown>(ENDPOINTS.administracion.usuario(id), solicitud);
  return usuarioAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: PATCH /admin/usuarios/{id}/estado recibe { activo }.
export async function cambiarEstado(
  id: number,
  solicitud: SolicitudEstadoApi,
): Promise<UsuarioAdmin> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return usuarioAdminApiEsquema.parse(await simulacion.cambiarEstadoUsuario(id, solicitud));
  }

  const respuesta = await clienteHttp.patch<unknown>(
    ENDPOINTS.administracion.estadoUsuario(id),
    solicitud,
  );
  return usuarioAdminApiEsquema.parse(respuesta.data);
}

// Pendiente de confirmar con backend: POST /usuarios/importacion recibe usuarios sin contraseña.
export async function importar(
  usuarios: UsuarioImportacionApi[],
): Promise<RespuestaImportacionUsuariosApi> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    return simulacion.importarUsuariosSimulados(usuarios);
  }
  const respuesta = await clienteHttp.post<unknown>(
    ENDPOINTS.administracion.importarUsuarios,
    usuarios,
  );
  return z
    .object({
      creados: z.number().int().nonnegative(),
      errores: z.array(z.object({ fila: z.number().int().positive(), motivo: z.string() })),
    })
    .parse(respuesta.data) satisfies RespuestaImportacionUsuariosApi;
}
